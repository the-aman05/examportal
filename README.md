# ExamPortal: Online Examination System (MERN)

Teachers create timed exams from a question bank. Students attempt them once, under a countdown, and the server grades the answers. Teachers see class analytics, and admins manage users.

**Stack:** Express, Mongoose, dotenv, bcrypt and jsonwebtoken on the backend. React, react-router-dom, the Fetch API and the Context API on the frontend (Vite).

## Features vs. spec

| Spec | Where |
|---|---|
| Roles: teacher, student, admin | `User.role`; `middleware/auth.js` (`protect`, `authorize`) on every route |
| Question bank and exam creation with duration and marks | `questionController`, `examController`; total marks are computed from the questions; pass marks; optional open/close window; draft/publish |
| Timed attempt, answers submitted once and evaluated on the server | `attemptController`: the server sets `expiresAt`, the client never receives `correctIndex`, a unique `{exam, student}` index blocks a second attempt, a second submit gets a 409, a submission more than 30 s after time-up is graded as blank, and the client auto-submits at 0:00 |
| Randomised question order per student | Fisher–Yates `shuffle()` saved to `Attempt.questionOrder` when the attempt starts (a refresh resumes the same order and deadline) |
| Result page and attempt history | `/result/:id` (score, pass/fail, answer review), `/student/history` |
| Class performance via aggregation | `analyticsController`: `$group` (average, highest, lowest, pass %), `$bucket` score distribution, `$unwind` + `$lookup` per-question accuracy, leaderboard |

**Collections:** User, Question, Exam, Attempt

## Run it

You need Node 18+ and MongoDB, either local or a free Atlas cluster.

```bash
# 1. API
cd backend
cp .env.example .env        # set MONGO_URI and JWT_SECRET
npm install
npm run seed                # demo users, 10 questions and a published exam
npm run dev                 # http://localhost:5000

# 2. Client (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173  (proxies /api → :5000)
```

**Demo logins (after seeding):**
- `admin@exam.com` / `admin123`
- `teacher@exam.com` / `teacher123`
- `student@exam.com` / `student123`

## API

| Method | Route | Role |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public (register allows student/teacher only) |
| GET | `/api/auth/me` | any |
| GET/POST | `/api/questions` · GET `/api/questions/subjects` | teacher, admin |
| PUT/DELETE | `/api/questions/:id` | teacher (own), admin |
| GET | `/api/exams` | any (students get published exams plus their attempt status) |
| POST · GET/PUT/DELETE | `/api/exams` · `/api/exams/:id` | teacher (own), admin |
| POST | `/api/attempts/start/:examId` | student |
| POST | `/api/attempts/:id/submit` `{ answers: { [questionId]: optionIndex } }` | student |
| GET | `/api/attempts/mine` | student |
| GET | `/api/attempts/:id` | owner student, exam's teacher, admin |
| GET | `/api/analytics/exam/:examId` | teacher (own), admin |
| GET · GET/POST · PATCH/DELETE | `/api/admin/stats` · `/api/admin/users` · `/api/admin/users/:id` | admin |

## Structure

```
backend/
  config/db.js
  models/        User, Question, Exam, Attempt
  middleware/    auth.js (JWT + roles), error.js
  controllers/   auth, question, exam, attempt, analytics, admin
  routes/
  utils/         asyncHandler, httpError, shuffle
  seed.js, server.js
frontend/src/
  context/AuthContext.jsx   global auth state (Context API)
  api.js                    Fetch wrapper that attaches the JWT
  components/               Navbar, ProtectedRoute, Timer, Alert
  pages/                    Login, Register, Result
    student/                StudentDashboard, TakeExam, History
    teacher/                TeacherDashboard, QuestionBank, ExamForm, ExamAnalytics
    admin/                  AdminDashboard
```

## Design notes (useful for viva)

- **Why grade on the server?** If the client had the answer key, anyone could read it in DevTools. Students only ever get `text`, `options` and `marks`.
- **Timer trust:** the deadline lives in the DB. The client timer is only for display, and it corrects for clock skew using `serverTime`.
- **Exam integrity:** once anyone has attempted an exam, its questions and duration are locked so results stay comparable.
- **Answers survive a refresh:** they're cached in `localStorage` until the single submit.
- `cors` is included so the API can run on a separate domain when deployed. In dev the Vite proxy handles it.
