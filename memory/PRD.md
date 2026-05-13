# AI Career Advisor - PRD

## Original Problem Statement
Full-stack AI Career Advisor: users upload Resume PDF + Job Description PDF; AI extracts skills, identifies gaps, generates a 3-step learning roadmap (Beginner → Intermediate → Advanced), runs a 10-question adaptive MCQ exam (3 easy, 6 medium, 1 hard; pass = 8/10), awards verified-skill badges, and outputs an AI-generated ATS-friendly resume PDF.

## Architecture
- **Backend**: FastAPI (Python), Claude Sonnet 4.5 via `emergentintegrations` + `EMERGENT_LLM_KEY`, MongoDB (motor), pypdf, reportlab, JWT auth (SHA-256 password hash), all routes under `/api`.
- **Frontend**: React (CRA), TailwindCSS, Framer Motion, sonner toasts, react-router-dom v7, glassmorphism dark theme with amber accents (#F59E0B), Outfit + Manrope fonts.

## User Personas
- Job seekers wanting to align resume with target roles
- Career switchers needing a structured learning path
- Students preparing for entry-level interviews

## Core Requirements (static)
1. JWT auth (signup, login) with SHA-256 password hashing
2. PDF upload (resume + JD) parsed via pypdf
3. AI skill gap analysis (matched / missing / score)
4. Personalized 3-stage roadmap with resources
5. Adaptive 10-MCQ exam with timer, auto-evaluation, ≥8 to pass
6. Verified-skill badges added to profile
7. AI resume generator with downloadable PDF

## What's been implemented (2026-02)
- Backend endpoints: `/api/auth/signup`, `/api/auth/login`, `/api/profile`, `/api/upload/resume`, `/api/upload/jd`, `/api/analyze-gap`, `/api/generate-roadmap`, `/api/generate-exam`, `/api/submit-exam`, `/api/generate-resume`, `/api/resume/download`
- Frontend pages: Landing, Login, Signup, Dashboard (progress tracker), Upload (drag-drop), Analysis, Roadmap, Exam (timer + MCQ), Resume (preview + PDF download), Profile (history + badges)
- Glassmorphism dark UI, theme toggle, framer-motion animations, sonner toasts
- ReportLab PDF resume with AI-CERTIFIED MASTERY badge

## Backlog
- P1: Email password reset
- P1: Multiple JD comparison
- P2: Save multiple resume versions
- P2: Share verified-skills badge as public link (could be a viral growth lever)
- P2: Stripe paid tier (advanced roadmap depth, unlimited exams)

## Next Tasks
- User testing pass + bug-fix iteration
