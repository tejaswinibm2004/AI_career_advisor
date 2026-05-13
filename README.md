# AI Career Advisor

AI Career Advisor is an AI-powered web application that helps users improve their resumes and prepare for job opportunities intelligently.

The platform compares a user's Resume PDF with a Job Description PDF, identifies missing skills using AI, generates a personalized learning roadmap, conducts adaptive assessments, and creates an AI-certified updated resume.

---

## Features

- Resume PDF Upload
- Job Description PDF Upload
- AI Skill Gap Analysis
- Personalized Learning Roadmap
- Adaptive Online Exam
- AI-Certified Skill Verification
- Updated Resume PDF Generator
- Responsive Modern UI
- Secure Authentication System

---

## Tech Stack

### Frontend
- Next.js
- React
- TypeScript
- Tailwind CSS
- Framer Motion

### Backend
- FastAPI
- Python 3.11

### AI / LLM
- Llama 3.3 70B
- Groq API

### Libraries
- pypdf
- reportlab
- hashlib
- python-dotenv

---

## How It Works

1. User uploads Resume PDF and Job Description PDF
2. AI extracts and compares skills
3. Missing skills are identified
4. Personalized roadmap is generated
5. User takes adaptive AI-generated exam
6. Verified skills are added to resume
7. Updated AI-certified resume is generated

---

## Project Structure

```bash
frontend/
backend/
README.md
requirements.txt
package.json
memory.json
```

---

## Installation

### Frontend

```bash
npm install
npm run dev
```

### Backend

```bash
pip install -r requirements.txt
uvicorn main:app --reload
```

---

## Environment Variables

Create a `.env` file:

```env
GROQ_API_KEY=your_api_key
JWT_SECRET=your_secret_key
```

---

## Future Improvements

- Interview Preparation Module
- ATS Resume Score
- AI Chat Assistant
- Leaderboard System
- Multi-user Dashboard

---

## Screenshots

Add your project screenshots here.

---

## Author

Developed by [Your Name]

---

## License

This project is for educational and learning purposes.# Here are your Instructions
