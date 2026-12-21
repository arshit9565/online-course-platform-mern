# CourseMaster — Online Course Platform (MERN Stack)

> **Full-Stack Web Development Assignment**  
> **Student:** Arshit Verma · **Enrollment No:** `2501940034`  
> **Program:** MCA (AI/ML) · **University:** K.R. Mangalam University, Gurugram  
> **Repository:** [https://github.com/arshit9565/online-course-platform-mern](https://github.com/arshit9565/online-course-platform-mern)

A production-ready **MERN (MongoDB, Express, React, Node.js)** Online Course Platform featuring JWT authentication with role-based access control, live course search and pagination, student enrollment with automated progress calculation, an instructor dashboard for course/lesson management, automated Jest + Supertest integration tests, Docker Compose orchestration, GitHub Actions CI, and deployment configurations for Render and Vercel.

---

## System Architecture

![System Architecture Diagram](docs/architecture.png)

```mermaid
flowchart LR
    Client["React + Vite Client\n(Vercel / Nginx :8080)"]
    API["Node.js + Express REST API\n(Render / Docker :5000)"]
    Auth["JWT + bcrypt + RBAC\nMiddleware"]
    DB[("MongoDB / Mongoose\nUsers · Courses · Lessons · Enrollments")]
    Storage["Object Storage / CDN\n(S3 / Cloudinary Pre-signed URLs)"]

    Client -- "HTTPS JSON + Bearer JWT" --> API
    API <--> Auth
    API <--> DB
    API -- "Pre-signed PUT URL" --> Storage
    Client -. "Direct Upload / Video Stream" .-> Storage
```

---

## Repository Structure

```text
online-course-platform-mern/
├── .github/workflows/ci.yml        # GitHub Actions CI pipeline
├── backend/
│   ├── config/                     # MongoDB connector & S3/Cloudinary storage abstraction
│   ├── controllers/                # Auth, Course, Lesson, Enrollment controllers
│   ├── middleware/                 # JWT auth, RBAC, error handler
│   ├── models/                     # Mongoose schemas: User, Course, Lesson, Enrollment
│   ├── routes/                     # Express REST routers
│   ├── tests/                      # Jest + Supertest integration tests (in-memory MongoDB)
│   ├── app.js                      # Express app factory
│   ├── server.js                   # Production entrypoint & graceful shutdown
│   ├── seed.js                     # Sample users, courses, lessons & enrollment
│   ├── Dockerfile                  # Non-root slim Node.js container
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── api/client.js           # Fetch API wrapper with Bearer token injection
│   │   ├── context/AuthContext.jsx # Auth state & session hydration
│   │   ├── components/             # Navbar, CourseCard, Pagination, ProtectedRoute, Footer
│   │   └── pages/                  # Catalog, CourseDetail, Login, Register, MyEnrollments, InstructorDashboard
│   ├── Dockerfile                  # Multi-stage Vite build + non-root Nginx runner
│   ├── nginx.conf                  # Reverse proxy for /api & SPA fallback
│   └── .env.example
├── docs/
│   ├── architecture.svg            # Vector architecture diagram
│   ├── architecture.png            # High-res PNG architecture diagram
│   ├── demo-script.md              # 2–3 minute walkthrough video script
│   ├── FullStack_Assignment_ArshitVerma_2501940034.md
│   └── FullStack_Assignment_ArshitVerma_2501940034.docx
├── docker-compose.yml              # Full-stack local orchestration (mongo + backend + frontend)
├── render.yaml                     # Render backend Blueprint config
├── vercel.json                     # Vercel frontend deployment config
└── .env.example
```

---

## Local Setup Instructions

### Prerequisites
- Node.js `>= 18` (20 LTS recommended)
- MongoDB running locally (or MongoDB Atlas URI) — or use Docker Compose below

### 1. Backend Setup
```bash
cd backend
cp .env.example .env
npm install
npm run seed          # Populates demo instructor, student, 8 courses & 32 lessons
npm run dev           # Starts API at http://localhost:5000
```

### 2. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev           # Starts Vite UI at http://localhost:5173
```

### Demo Accounts (after `npm run seed`)
| Role | Email | Password |
| :--- | :--- | :--- |
| **Instructor** | `instructor@coursemaster.edu` | `Instructor@123` |
| **Student** | `student@coursemaster.edu` | `Student@123` |

---

## Environment Variables

### Backend (`backend/.env`)
| Variable | Description | Example |
| :--- | :--- | :--- |
| `PORT` | HTTP server port | `5000` |
| `NODE_ENV` | Runtime environment | `development` / `production` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/online_course_platform` |
| `JWT_SECRET` | Signing secret for JWT access tokens | `<strong-random-string>` |
| `JWT_EXPIRES_IN` | Token expiration window | `7d` |
| `BCRYPT_SALT_ROUNDS` | bcrypt hashing cost factor | `10` |
| `CORS_ORIGIN` | Allowed frontend origin(s), comma-separated | `http://localhost:5173` |
| `STORAGE_PROVIDER` | Object storage backend | `s3` or `cloudinary` |
| `STORAGE_BUCKET` | Bucket / cloud name | `ocp-media-bucket` |
| `STORAGE_REGION` | Storage region | `ap-south-1` |
| `STORAGE_PUBLIC_BASE_URL` | Optional CDN base URL | `https://cdn.example.com` |
| `STORAGE_SIGNED_URL_TTL` | Pre-signed URL expiry (seconds) | `900` |

### Frontend (`frontend/.env`)
| Variable | Description | Example |
| :--- | :--- | :--- |
| `VITE_API_URL` | Base URL for backend REST API | `http://localhost:5000/api` |

---

## API Endpoints Reference

| Method | Endpoint | Auth / Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service healthcheck endpoint |
| `POST` | `/api/auth/register` | Public | Create student or instructor account (bcrypt + JWT) |
| `POST` | `/api/auth/login` | Public | Authenticate user & issue JWT access token |
| `GET` | `/api/auth/me` | JWT | Return current authenticated user profile |
| `GET` | `/api/courses` | Public | Paginated course list (`search`, `category`, `page`, `limit`) |
| `GET` | `/api/courses/:id` | Optional JWT | Course details, ordered lessons, and caller's enrollment |
| `GET` | `/api/enrollments/my` | JWT | List authenticated student's enrolled courses & progress |
| `POST` | `/api/enrollments/:courseId` | JWT | Enroll in a published course (409 on duplicate) |
| `PATCH` | `/api/enrollments/:courseId/lessons/:lessonId/complete` | JWT | Toggle lesson completion & recalculate `progressPercent` |
| `GET` | `/api/instructor/courses` | JWT (`instructor`) | List own courses with lesson & enrollment counts |
| `POST` | `/api/instructor/courses` | JWT (`instructor`) | Create a new course |
| `PUT` | `/api/instructor/courses/:id` | JWT (`instructor`) | Edit own course (403 for non-owners) |
| `DELETE` | `/api/instructor/courses/:id` | JWT (`instructor`) | Delete own course and cascade lessons/enrollments |
| `POST` | `/api/instructor/courses/:courseId/lessons` | JWT (`instructor`) | Add a video, article, or quiz lesson to own course |
| `DELETE` | `/api/instructor/courses/:courseId/lessons/:lessonId` | JWT (`instructor`) | Delete a lesson & recalculate student progress |
| `POST` | `/api/instructor/media/presign` | JWT (`instructor`) | Generate pre-signed direct-upload URL metadata |

---

## Testing & Verification Commands

```bash
# Run backend Jest + Supertest integration suite (uses mongodb-memory-server)
cd backend && npm test

# Build frontend production bundle
cd frontend && npm run build
```

---

## Docker Compose (Full Stack)

```bash
# Start MongoDB, Express API (:5000), and React/Nginx UI (:8080)
docker compose up --build

# Seed the containerized MongoDB instance (in a second terminal)
docker compose exec backend node seed.js

# Stop services
docker compose down
```

---

## Documentation & Submission Artifacts

- **System Architecture Diagram:** [`docs/architecture.png`](docs/architecture.png) / [`docs/architecture.svg`](docs/architecture.svg)
- **Demo Video Script (2–3 min):** [`docs/demo-script.md`](docs/demo-script.md)
- **Full Assignment Report (Markdown):** [`docs/FullStack_Assignment_ArshitVerma_2501940034.md`](docs/FullStack_Assignment_ArshitVerma_2501940034.md)
- **Full Assignment Report (Word `.docx`):** [`docs/FullStack_Assignment_ArshitVerma_2501940034.docx`](docs/FullStack_Assignment_ArshitVerma_2501940034.docx)
