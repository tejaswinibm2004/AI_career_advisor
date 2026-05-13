from fastapi import FastAPI, APIRouter, HTTPException, Depends, UploadFile, File, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import json
import hashlib
import logging
import uuid
import re
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta

import jwt
from pypdf import PdfReader
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.lib import colors
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.enums import TA_LEFT, TA_CENTER

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
EMERGENT_LLM_KEY = os.environ["EMERGENT_LLM_KEY"]
JWT_SECRET = os.environ["JWT_SECRET"]
JWT_ALGO = "HS256"
JWT_EXP_HOURS = 24 * 7

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="AI Career Advisor API")
api_router = APIRouter(prefix="/api")
bearer = HTTPBearer(auto_error=False)


# ------------ Models ------------
class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    token: str
    user: Dict[str, Any]


class ExamSubmitRequest(BaseModel):
    skill: str
    questions: List[Dict[str, Any]]
    answers: List[int]


# ------------ Helpers ------------
def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def create_token(user_id: str, email: str) -> str:
    payload = {
        "user_id": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(hours=JWT_EXP_HOURS),
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGO)


async def get_current_user(creds: Optional[HTTPAuthorizationCredentials] = Depends(bearer)) -> Dict[str, Any]:
    if not creds:
        raise HTTPException(status_code=401, detail="Missing authentication")
    try:
        payload = jwt.decode(creds.credentials, JWT_SECRET, algorithms=[JWT_ALGO])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")
    user = await db.users.find_one({"id": payload["user_id"]}, {"_id": 0, "password": 0})
    if not user:
        raise HTTPException(status_code=401, detail="User not found")
    return user


def extract_pdf_text(content: bytes) -> str:
    reader = PdfReader(io.BytesIO(content))
    parts = []
    for page in reader.pages:
        parts.append(page.extract_text() or "")
    text = "\n".join(parts).strip()
    return text


def parse_json_block(text: str) -> Any:
    """Extract JSON from an LLM response that may include markdown fences or extra text."""
    text = text.strip()
    # Try direct
    try:
        return json.loads(text)
    except Exception:
        pass
    # Try fenced
    fence = re.search(r"```(?:json)?\s*([\s\S]+?)```", text)
    if fence:
        try:
            return json.loads(fence.group(1))
        except Exception:
            pass
    # Try first { ... }
    m = re.search(r"\{[\s\S]+\}", text)
    if m:
        try:
            return json.loads(m.group(0))
        except Exception:
            pass
    raise HTTPException(status_code=502, detail="AI returned invalid JSON")


async def llm_chat(system: str, user_text: str, session_id: str) -> str:
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")
    response = await chat.send_message(UserMessage(text=user_text))
    return response


# ------------ Auth Routes ------------
@api_router.post("/auth/signup", response_model=TokenResponse)
async def signup(req: SignupRequest):
    existing = await db.users.find_one({"email": req.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = str(uuid.uuid4())
    user_doc = {
        "id": user_id,
        "name": req.name,
        "email": req.email.lower(),
        "password": hash_password(req.password),
        "resume_text": "",
        "jd_text": "",
        "skill_gap": None,
        "roadmap": None,
        "verified_skills": [],
        "exam_history": [],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)
    token = create_token(user_id, req.email.lower())
    user_doc.pop("password", None)
    user_doc.pop("_id", None)
    return {"token": token, "user": user_doc}


@api_router.post("/auth/login", response_model=TokenResponse)
async def login(req: LoginRequest):
    user = await db.users.find_one({"email": req.email.lower()}, {"_id": 0})
    if not user or user["password"] != hash_password(req.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_token(user["id"], user["email"])
    user.pop("password", None)
    return {"token": token, "user": user}


@api_router.get("/profile")
async def get_profile(current_user: Dict[str, Any] = Depends(get_current_user)):
    return current_user


# ------------ Upload Routes ------------
@api_router.post("/upload/resume")
async def upload_resume(
    file: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="File must be a PDF")
    content = await file.read()
    try:
        text = extract_pdf_text(content)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse PDF: {e}")
    if len(text) < 30:
        raise HTTPException(status_code=400, detail="PDF appears empty or unreadable")
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"resume_text": text}})
    return {"success": True, "chars": len(text), "preview": text[:400]}


@api_router.post("/upload/jd")
async def upload_jd(
    file: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="File must be a PDF")
    content = await file.read()
    try:
        text = extract_pdf_text(content)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Could not parse PDF: {e}")
    if len(text) < 30:
        raise HTTPException(status_code=400, detail="PDF appears empty or unreadable")
    await db.users.update_one({"id": current_user["id"]}, {"$set": {"jd_text": text}})
    return {"success": True, "chars": len(text), "preview": text[:400]}


# ------------ AI Routes ------------
SKILL_GAP_SYSTEM = (
    "You are an expert career advisor and ATS analyst. You analyze resumes against job "
    "descriptions and produce concise, structured JSON output only. Never include prose "
    "outside the JSON. Be specific and practical."
)


@api_router.post("/analyze-gap")
async def analyze_gap(current_user: Dict[str, Any] = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    if not user.get("resume_text") or not user.get("jd_text"):
        raise HTTPException(status_code=400, detail="Upload both resume and job description first")

    prompt = f"""Analyze this resume against the target job description.

RESUME:
{user['resume_text'][:6000]}

JOB DESCRIPTION:
{user['jd_text'][:4000]}

Return ONLY this JSON shape (no markdown, no commentary):
{{
  "resume_skills": ["string"],
  "jd_skills": ["string"],
  "matched_skills": ["string"],
  "missing_skills": ["string"],
  "match_score": 0-100 integer,
  "summary": "2-3 sentence overview of the gap",
  "strengths": ["string", "string", "string"],
  "focus_areas": ["string", "string", "string"]
}}
Keep each skill 1-3 words. Limit each list to max 12 items."""

    raw = await llm_chat(SKILL_GAP_SYSTEM, prompt, f"gap-{user['id']}")
    data = parse_json_block(raw)
    await db.users.update_one({"id": user["id"]}, {"$set": {"skill_gap": data}})
    return data


ROADMAP_SYSTEM = (
    "You are a senior learning architect. You design personalized 3-stage learning roadmaps "
    "(Beginner -> Intermediate -> Advanced). Output strict JSON only."
)


@api_router.post("/generate-roadmap")
async def generate_roadmap(current_user: Dict[str, Any] = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    gap = user.get("skill_gap")
    if not gap:
        raise HTTPException(status_code=400, detail="Run skill gap analysis first")
    missing = gap.get("missing_skills", [])
    if not missing:
        missing = gap.get("focus_areas", [])

    prompt = f"""Build a personalized 3-stage learning roadmap focused on these missing skills:
{json.dumps(missing)}

Return ONLY this JSON shape:
{{
  "stages": [
    {{
      "level": "Beginner",
      "duration": "2-3 weeks",
      "goals": ["string"],
      "skills": ["string"],
      "resources": [
        {{"title": "string", "type": "course|book|video|article|project", "provider": "string", "url": "string"}}
      ],
      "milestone": "string"
    }},
    {{ "level": "Intermediate", "duration": "...", "goals": [], "skills": [], "resources": [], "milestone": "" }},
    {{ "level": "Advanced", "duration": "...", "goals": [], "skills": [], "resources": [], "milestone": "" }}
  ]
}}
Provide 3-5 real, well-known resources per stage. Keep URLs realistic (e.g., coursera.org/learn/...)."""

    raw = await llm_chat(ROADMAP_SYSTEM, prompt, f"roadmap-{user['id']}")
    data = parse_json_block(raw)
    await db.users.update_one({"id": user["id"]}, {"$set": {"roadmap": data}})
    return data


EXAM_SYSTEM = (
    "You are an exam author. Create rigorous multiple-choice technical questions. "
    "Output strict JSON only. Each question has 4 options, exactly one correct."
)


@api_router.post("/generate-exam")
async def generate_exam(
    payload: Dict[str, Any],
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    skill = (payload.get("skill") or "").strip()
    if not skill:
        raise HTTPException(status_code=400, detail="skill is required")

    prompt = f"""Generate 10 multiple-choice questions to verify mastery of: {skill}

Difficulty distribution:
- Questions 1-3: Easy (fundamentals, definitions)
- Questions 4-9: Medium (application, common scenarios)
- Question 10: Hard (advanced, tricky edge case)

Return ONLY this JSON shape:
{{
  "skill": "{skill}",
  "questions": [
    {{
      "id": 1,
      "difficulty": "easy",
      "question": "string",
      "options": ["A", "B", "C", "D"],
      "correct_index": 0,
      "explanation": "string"
    }}
  ]
}}
Exactly 10 questions, sequential ids 1..10."""

    raw = await llm_chat(EXAM_SYSTEM, prompt, f"exam-{current_user['id']}-{skill}")
    data = parse_json_block(raw)
    return data


@api_router.post("/submit-exam")
async def submit_exam(req: ExamSubmitRequest, current_user: Dict[str, Any] = Depends(get_current_user)):
    if len(req.questions) != len(req.answers):
        raise HTTPException(status_code=400, detail="answers length mismatch")
    correct = 0
    details = []
    for q, a in zip(req.questions, req.answers):
        is_correct = int(q.get("correct_index", -1)) == int(a)
        if is_correct:
            correct += 1
        details.append({
            "question": q.get("question"),
            "your_answer": q.get("options", [None]*4)[a] if 0 <= a < len(q.get("options", [])) else None,
            "correct_answer": q.get("options", [None]*4)[q.get("correct_index", 0)] if q.get("options") else None,
            "is_correct": is_correct,
            "explanation": q.get("explanation"),
        })
    score = correct
    passed = score >= 8
    weak_areas = [d["question"][:80] for d in details if not d["is_correct"]]

    result = {
        "skill": req.skill,
        "score": score,
        "total": len(req.questions),
        "passed": passed,
        "status": "VERIFIED_MASTERY" if passed else "NEEDS_PRACTICE",
        "weak_areas": weak_areas,
        "details": details,
        "taken_at": datetime.now(timezone.utc).isoformat(),
    }

    update = {"$push": {"exam_history": result}}
    if passed:
        update["$addToSet"] = {"verified_skills": req.skill}
    await db.users.update_one({"id": current_user["id"]}, update)
    return result


# ------------ Resume Generation ------------
RESUME_SYSTEM = (
    "You are a professional resume writer. Rewrite the candidate's resume into a polished, "
    "ATS-friendly format integrating the verified skills. Output strict JSON only."
)


@api_router.post("/generate-resume")
async def generate_resume(current_user: Dict[str, Any] = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    if not user.get("resume_text"):
        raise HTTPException(status_code=400, detail="Upload your resume first")

    verified = user.get("verified_skills", [])
    prompt = f"""Rewrite this resume into a clean, modern, ATS-friendly version.
Integrate these AI-VERIFIED skills (these are confirmed via exam):
{json.dumps(verified)}

Original resume text:
{user['resume_text'][:7000]}

Return ONLY this JSON shape:
{{
  "name": "string",
  "title": "string",
  "contact": {{"email": "", "phone": "", "location": "", "linkedin": ""}},
  "summary": "string (3-4 sentences)",
  "verified_skills": {json.dumps(verified)},
  "skills": ["string"],
  "experience": [
    {{"role": "", "company": "", "duration": "", "bullets": ["string"]}}
  ],
  "education": [
    {{"degree": "", "institution": "", "year": ""}}
  ],
  "projects": [
    {{"name": "", "description": "", "tech": ["string"]}}
  ]
}}
Use the candidate's actual info from the resume; do not invent jobs."""

    raw = await llm_chat(RESUME_SYSTEM, prompt, f"resume-{user['id']}")
    data = parse_json_block(raw)
    data["verified_skills"] = verified
    await db.users.update_one({"id": user["id"]}, {"$set": {"generated_resume": data}})
    return data


def build_resume_pdf(data: Dict[str, Any]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=LETTER, leftMargin=0.6*inch, rightMargin=0.6*inch, topMargin=0.6*inch, bottomMargin=0.6*inch)
    styles = getSampleStyleSheet()
    amber = colors.HexColor("#B45309")
    dark = colors.HexColor("#0F172A")
    muted = colors.HexColor("#475569")

    name_style = ParagraphStyle("Name", parent=styles["Title"], fontSize=22, leading=26, textColor=dark, spaceAfter=2)
    title_style = ParagraphStyle("Title2", parent=styles["Normal"], fontSize=12, textColor=amber, spaceAfter=4)
    contact_style = ParagraphStyle("Contact", parent=styles["Normal"], fontSize=9, textColor=muted, spaceAfter=10)
    h_style = ParagraphStyle("H", parent=styles["Heading2"], fontSize=12, textColor=amber, spaceBefore=10, spaceAfter=4)
    body_style = ParagraphStyle("Body", parent=styles["Normal"], fontSize=10, textColor=dark, leading=14)
    bullet_style = ParagraphStyle("Bullet", parent=body_style, leftIndent=12, bulletIndent=0)
    badge_style = ParagraphStyle("Badge", parent=styles["Normal"], fontSize=9, textColor=colors.white, alignment=TA_CENTER)

    story = []
    story.append(Paragraph(data.get("name", "Candidate"), name_style))
    if data.get("title"):
        story.append(Paragraph(data["title"], title_style))
    c = data.get("contact", {}) or {}
    contact_line = " | ".join([v for v in [c.get("email"), c.get("phone"), c.get("location"), c.get("linkedin")] if v])
    if contact_line:
        story.append(Paragraph(contact_line, contact_style))

    # AI-certified badge
    verified = data.get("verified_skills", []) or []
    if verified:
        badge_table = Table(
            [[Paragraph("&#10003; AI-CERTIFIED MASTERY", badge_style)]],
            colWidths=[2.4*inch],
        )
        badge_table.setStyle(TableStyle([
            ("BACKGROUND", (0,0), (-1,-1), amber),
            ("ROUNDEDCORNERS", [6,6,6,6]),
            ("TOPPADDING", (0,0), (-1,-1), 4),
            ("BOTTOMPADDING", (0,0), (-1,-1), 4),
        ]))
        story.append(badge_table)
        story.append(Spacer(1, 6))
        story.append(Paragraph("<b>Verified Skills:</b> " + ", ".join(verified), body_style))

    if data.get("summary"):
        story.append(Paragraph("SUMMARY", h_style))
        story.append(Paragraph(data["summary"], body_style))

    skills = data.get("skills") or []
    if skills:
        story.append(Paragraph("SKILLS", h_style))
        story.append(Paragraph(" &bull; ".join(skills), body_style))

    exp = data.get("experience") or []
    if exp:
        story.append(Paragraph("EXPERIENCE", h_style))
        for e in exp:
            head = f"<b>{e.get('role','')}</b> &mdash; {e.get('company','')} <i>({e.get('duration','')})</i>"
            story.append(Paragraph(head, body_style))
            for b in (e.get("bullets") or []):
                story.append(Paragraph(f"&bull; {b}", bullet_style))
            story.append(Spacer(1, 4))

    projects = data.get("projects") or []
    if projects:
        story.append(Paragraph("PROJECTS", h_style))
        for p in projects:
            tech = ", ".join(p.get("tech", []) or [])
            story.append(Paragraph(f"<b>{p.get('name','')}</b> &mdash; {p.get('description','')}", body_style))
            if tech:
                story.append(Paragraph(f"<i>Tech:</i> {tech}", body_style))
            story.append(Spacer(1, 4))

    edu = data.get("education") or []
    if edu:
        story.append(Paragraph("EDUCATION", h_style))
        for ed in edu:
            story.append(Paragraph(f"<b>{ed.get('degree','')}</b> &mdash; {ed.get('institution','')} <i>({ed.get('year','')})</i>", body_style))

    doc.build(story)
    pdf_bytes = buf.getvalue()
    buf.close()
    return pdf_bytes


@api_router.get("/resume/download")
async def download_resume(current_user: Dict[str, Any] = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user["id"]}, {"_id": 0})
    data = user.get("generated_resume")
    if not data:
        raise HTTPException(status_code=400, detail="Generate your AI resume first")
    pdf_bytes = build_resume_pdf(data)
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="ai-career-resume.pdf"'},
    )


@api_router.get("/")
async def root():
    return {"service": "AI Career Advisor API", "status": "ok"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
