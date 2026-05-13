"""End-to-end backend tests for AI Career Advisor API."""
import io
import os
import time
import uuid
import pytest
import requests
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import LETTER

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://skill-gap-matcher-1.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"
TIMEOUT_LLM = 120


def make_pdf(text_lines):
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=LETTER)
    y = 750
    for line in text_lines:
        c.drawString(50, y, line)
        y -= 18
        if y < 60:
            c.showPage()
            y = 750
    c.save()
    return buf.getvalue()


@pytest.fixture(scope="session")
def resume_pdf():
    return make_pdf([
        "John Doe - Senior Software Engineer",
        "Email: john@example.com  Phone: 555-1234",
        "Skills: Python, JavaScript, React, SQL, Git, REST APIs, FastAPI, MongoDB",
        "Experience: 5 years building web applications.",
        "Built scalable React frontends and Python backends.",
        "Worked with SQL and NoSQL databases including PostgreSQL and MongoDB.",
        "Education: BS Computer Science, State University, 2018",
    ])


@pytest.fixture(scope="session")
def jd_pdf():
    return make_pdf([
        "Senior Cloud Engineer - Job Description",
        "We seek an engineer skilled in Kubernetes, Docker, AWS, Terraform, GraphQL.",
        "Requirements: Python, GraphQL, Kubernetes orchestration, CI/CD pipelines.",
        "Experience with AWS services like EC2, S3, Lambda, and EKS required.",
        "Familiarity with Docker, Terraform, and microservices architecture.",
    ])


@pytest.fixture(scope="session")
def auth():
    email = f"test_{uuid.uuid4().hex[:8]}@example.com"
    r = requests.post(f"{API}/auth/signup", json={"name": "Test User", "email": email, "password": "password123"}, timeout=30)
    assert r.status_code == 200, r.text
    data = r.json()
    return {"token": data["token"], "email": email, "user": data["user"]}


@pytest.fixture
def headers(auth):
    return {"Authorization": f"Bearer {auth['token']}"}


# --- AUTH ---
class TestAuth:
    def test_signup_duplicate(self, auth):
        r = requests.post(f"{API}/auth/signup", json={"name": "X", "email": auth["email"], "password": "password123"}, timeout=30)
        assert r.status_code == 400

    def test_login_success(self, auth):
        r = requests.post(f"{API}/auth/login", json={"email": auth["email"], "password": "password123"}, timeout=30)
        assert r.status_code == 200
        assert "token" in r.json() and r.json()["user"]["email"] == auth["email"]

    def test_login_invalid(self, auth):
        r = requests.post(f"{API}/auth/login", json={"email": auth["email"], "password": "wrong"}, timeout=30)
        assert r.status_code == 401

    def test_profile_no_token(self):
        r = requests.get(f"{API}/profile", timeout=30)
        assert r.status_code in (401, 403)

    def test_profile_invalid_token(self):
        r = requests.get(f"{API}/profile", headers={"Authorization": "Bearer invalid.token.here"}, timeout=30)
        assert r.status_code == 401

    def test_profile_valid(self, headers, auth):
        r = requests.get(f"{API}/profile", headers=headers, timeout=30)
        assert r.status_code == 200
        assert r.json()["email"] == auth["email"]


# --- UPLOADS ---
class TestUploads:
    def test_resume_upload(self, headers, resume_pdf):
        files = {"file": ("resume.pdf", resume_pdf, "application/pdf")}
        r = requests.post(f"{API}/upload/resume", headers=headers, files=files, timeout=60)
        assert r.status_code == 200, r.text
        body = r.json()
        assert body["success"] and body["chars"] > 30

    def test_jd_upload(self, headers, jd_pdf):
        files = {"file": ("jd.pdf", jd_pdf, "application/pdf")}
        r = requests.post(f"{API}/upload/jd", headers=headers, files=files, timeout=60)
        assert r.status_code == 200, r.text
        assert r.json()["success"]

    def test_resume_rejects_non_pdf(self, headers):
        files = {"file": ("a.txt", b"hello", "text/plain")}
        r = requests.post(f"{API}/upload/resume", headers=headers, files=files, timeout=30)
        assert r.status_code == 400

    def test_upload_requires_auth(self, resume_pdf):
        files = {"file": ("resume.pdf", resume_pdf, "application/pdf")}
        r = requests.post(f"{API}/upload/resume", files=files, timeout=30)
        assert r.status_code in (401, 403)


# --- AI flows: order matters; use the same auth fixture so uploads persist ---
class TestAIFlow:
    def test_01_analyze_gap(self, headers, resume_pdf, jd_pdf):
        # ensure uploads exist
        requests.post(f"{API}/upload/resume", headers=headers, files={"file": ("r.pdf", resume_pdf, "application/pdf")}, timeout=60)
        requests.post(f"{API}/upload/jd", headers=headers, files={"file": ("j.pdf", jd_pdf, "application/pdf")}, timeout=60)
        r = requests.post(f"{API}/analyze-gap", headers=headers, timeout=TIMEOUT_LLM)
        assert r.status_code == 200, r.text
        d = r.json()
        for k in ("matched_skills", "missing_skills", "match_score", "summary", "strengths", "focus_areas"):
            assert k in d, f"missing {k}"
        assert isinstance(d["match_score"], int)

    def test_02_generate_roadmap(self, headers):
        r = requests.post(f"{API}/generate-roadmap", headers=headers, timeout=TIMEOUT_LLM)
        assert r.status_code == 200, r.text
        stages = r.json().get("stages", [])
        assert len(stages) == 3
        levels = [s.get("level") for s in stages]
        assert "Beginner" in levels and "Advanced" in levels

    def test_03_generate_exam(self, headers):
        r = requests.post(f"{API}/generate-exam", headers=headers, json={"skill": "Python"}, timeout=TIMEOUT_LLM)
        assert r.status_code == 200, r.text
        qs = r.json().get("questions", [])
        assert len(qs) == 10
        q0 = qs[0]
        assert len(q0["options"]) == 4
        assert 0 <= q0["correct_index"] <= 3
        # save for submit
        pytest.exam_qs = qs

    def test_04_submit_exam_pass(self, headers):
        qs = pytest.exam_qs
        # answer all correctly to pass
        answers = [q["correct_index"] for q in qs]
        r = requests.post(f"{API}/submit-exam", headers=headers, json={"skill": "Python", "questions": qs, "answers": answers}, timeout=30)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d["score"] == 10 and d["passed"] is True
        assert d["status"] == "VERIFIED_MASTERY"

    def test_05_verified_skill_in_profile(self, headers):
        r = requests.get(f"{API}/profile", headers=headers, timeout=30)
        assert "Python" in r.json().get("verified_skills", [])

    def test_06_submit_exam_fail(self, headers):
        qs = pytest.exam_qs
        # all wrong
        answers = [(q["correct_index"] + 1) % 4 for q in qs]
        r = requests.post(f"{API}/submit-exam", headers=headers, json={"skill": "Python", "questions": qs, "answers": answers}, timeout=30)
        assert r.status_code == 200
        assert r.json()["passed"] is False

    def test_07_generate_resume(self, headers):
        r = requests.post(f"{API}/generate-resume", headers=headers, timeout=TIMEOUT_LLM)
        assert r.status_code == 200, r.text
        d = r.json()
        for k in ("name", "summary", "skills", "verified_skills"):
            assert k in d
        assert "Python" in d["verified_skills"]

    def test_08_download_resume_pdf(self, headers):
        r = requests.get(f"{API}/resume/download", headers=headers, timeout=60)
        assert r.status_code == 200
        assert r.headers.get("content-type", "").startswith("application/pdf")
        assert r.content[:4] == b"%PDF"


class TestErrors:
    def test_analyze_without_uploads(self):
        email = f"err_{uuid.uuid4().hex[:8]}@example.com"
        r = requests.post(f"{API}/auth/signup", json={"name": "E", "email": email, "password": "pw12345"}, timeout=30).json()
        h = {"Authorization": f"Bearer {r['token']}"}
        resp = requests.post(f"{API}/analyze-gap", headers=h, timeout=30)
        assert resp.status_code == 400

    def test_exam_requires_skill(self, headers):
        r = requests.post(f"{API}/generate-exam", headers=headers, json={}, timeout=30)
        assert r.status_code == 400
