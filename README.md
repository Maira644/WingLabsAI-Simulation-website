# ✈️ WingLabs AI Simulation

*Built by Team Maqsad · Don't Just Learn It. Experience It.*

**An AI-powered learning platform with an aviation theme, where students don't just read lessons: they practise, investigate, debate and teach.**

This repository contains the **web app** (React). It connects to the WingLabs FastAPI backend. WingLabs also has a Flutter mobile app.

🔗 Live demo: https://winglabsai-simulation-website.onrender.com/

## The problem

Online courses are mostly passive. Learners read or watch, take a quiz and forget. Getting personal help, realistic practice and a reason to come back every day is hard.

## Our solution

WingLabs AI puts an AI tutor, hands-on projects and game-based practice around each course, so learners use what they study.

## Features

### 📚 Learn
- **Courses and lessons** with enrolment and reading progress
- **Highlight-to-ask AI helper**: get an analogy, an example or a quick quiz from any passage
- **Quizzes** with a choice of length and attempt history
- **AI Study Lab** with ten modes:

| Mode | What it does |
|---|---|
| AI Tutor | Answers questions about the course |
| Case study | Walks you through a real-world scenario |
| Debate | Challenges your argument |
| Teach back | Gives feedback on your explanation |
| Reverse teacher | The AI asks, you teach |
| Study roadmap | Step-by-step study plan |
| My weak spots | Revision advice from your past quiz mistakes |
| Notes review | Checks the notes you paste |
| Flashcards | Flip cards generated from the course |
| Concept map | Shows how the main ideas connect |

### 🎮 Practise
- **Unity 3D simulation**: WingLabs AI Simulation, playable inside Project Lab ([open on itch.io](https://darkgryffin.itch.io/winglabs-ai-simulation))
- **Project Lab**: submit what you built and get an AI review
- **Daily Puzzle**: guess the key term of the day and assemble a 3D rocket as you find letters
- **Time Travel**: step back to an aviation accident, study the evidence and explain how to prevent it, by typing or speaking
- **Detective Mode**: solve an AI-written mystery built from a course or your own notes

### 🏆 Stay motivated
- Points, levels, daily streaks and badges
- Leaderboard with a podium for the top three
- Downloadable PDF certificates with a public verification page (`/verify/CODE`)

### 👤 Accounts
- Email sign-up and login, optional Google sign-in
- Forgot, reset and change password
- English and Roman Urdu options for AI features

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18, React Router 6, Vite 5 |
| UI | Custom CSS with 3D effects, Lucide icons |
| Content | react-markdown, remark-gfm |
| Simulation | Unity 3D, embedded from itch.io |
| Mobile | Flutter |
| Backend | Python, FastAPI (REST, `/api/v1`) |
| Database | PostgreSQL, Supabase |
| AI | Google Gemini (called by the backend) |
| Hosting config | Cloudflare (`wrangler.jsonc`) |

## Architecture

```mermaid
flowchart LR
    U[Learner] --> W[React web app]
    W -->|REST and streaming| A[FastAPI backend]
    U --> M[Flutter mobile app]
    M --> A
    A --> D[(PostgreSQL / Supabase)]
    W --> S[Unity 3D simulation]
    A --> G[Google Gemini]
```

## Getting started

### Requirements
- Node.js 18 or newer
- The WingLabs backend running (default `http://localhost:8000`)

### Run locally
```bash
npm install
cp .env.example .env      # Windows PowerShell: copy .env.example .env
npm run dev
```
Open **http://localhost:5173**. Use `localhost`, not `127.0.0.1`, and make sure this address is listed in the backend's `CORS_ORIGINS`.

### Environment variables

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | For production builds | Backend base URL, no trailing slash. Development default: `http://localhost:8000/api/v1` |
| `VITE_GOOGLE_CLIENT_ID` | No | Enables the Google sign-in button |

The AI features also need `GEMINI_API_KEY` set on the **backend**.

## Deployment

```bash
npm run build      # output goes to dist/
npm run preview    # test the build locally
```

Set `VITE_API_URL` **before** building. To deploy on Cloudflare:

```bash
npx wrangler deploy
```

`wrangler.jsonc` already handles single-page app routing. Add the deployed address to the backend's `CORS_ORIGINS`.

## Project structure

```
src/
├── api/          API client and endpoint functions
├── components/   Layout, icons, 3D and UI pieces
├── context/      Login state
├── pages/        One file per screen
├── App.jsx       Routes
└── config.js     Settings and constants
```

## Team

| Name | Role |
|---|---|
| Maira Asghar | Backend (FastAPI + PostgreSQL) and website |
| Daniyal Akhtar | Unity Simulation and mobile app |
