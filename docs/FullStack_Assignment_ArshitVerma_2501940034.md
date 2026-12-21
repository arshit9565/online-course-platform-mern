# Full-Stack Web Development Assignment Report
## Online Course Platform (MERN Stack — CourseMaster)

| Field | Details |
| :--- | :--- |
| **Student Name** | Arshit Verma |
| **Enrollment Number** | `2501940034` |
| **Program** | MCA (AI/ML) |
| **University** | K.R. Mangalam University, Gurugram |
| **Total Marks** | 20 Marks (CO1, CO2, CO3, CO4) |
| **GitHub Repository** | [https://github.com/arshit9565/online-course-platform-mern](https://github.com/arshit9565/online-course-platform-mern) |
| **Demo Video Script** | [`docs/demo-script.md`](demo-script.md) |

---

## Section 1: System Architecture & Diagram (4 Marks · CO1)

CourseMaster implements a decoupled three-tier **MERN (MongoDB, Express, React, Node.js)** architecture with dedicated stateless authentication middleware and a cloud object-storage abstraction.

![CourseMaster MERN Architecture Diagram](architecture.png)

```mermaid
flowchart LR
    Client["1. Client Layer\nReact 18 + Vite SPA\n(Vercel / Nginx :8080)"]
    API["2. API Layer\nNode.js 20 + Express 4 REST API\n(Render / Docker :5000)"]
    Auth["4. Auth & RBAC Layer\nbcrypt + JWT Bearer +\nRole Middleware"]
    DB[("3. Database Layer\nMongoDB 7 + Mongoose 8\nUsers · Courses · Lessons · Enrollments")]
    Storage["5. Object Storage & CDN\nS3 / Cloudinary Abstraction\n(Pre-signed URLs)"]

    Client -- "HTTPS JSON + Bearer JWT" --> API
    API <--> Auth
    API <--> DB
    API -- "Pre-signed PUT Metadata" --> Storage
    Client -. "Direct Upload & Video Stream" .-> Storage
```

### 1.1 Architectural Flow Explanation

1. **Client Request/Response Flow:**  
   The React 18 + Vite single-page application (SPA) issues JSON requests via `frontend/src/api/client.js`. In development, Vite proxies `/api` to `http://localhost:5000`; in Docker Compose, Nginx proxies `/api` to the `backend` container; in cloud production, Vercel serves the static SPA and calls the Render API URL specified by `VITE_API_URL`.

2. **Authentication & Protected Route Verification:**  
   - **Registration (`POST /api/auth/register`):** Validates email uniqueness, hashes the plaintext password with `bcryptjs` using a salted cost factor (`BCRYPT_SALT_ROUNDS`), stores only `passwordHash`, and returns a signed JWT (`sub`, `email`, `role`, `name`).
   - **Login (`POST /api/auth/login`):** Explicitly selects `+passwordHash` (hidden by default via `select: false`), verifies credentials with `bcrypt.compare()`, and issues a stateless JWT access token.
   - **Protected Route Enforcement:** Middleware `authenticate()` extracts the `Authorization: Bearer <token>` header, verifies signature & expiry via `jsonwebtoken`, hydrates `req.user`, and rejects invalid requests with `401 Unauthorized`. Instructor routes stack `authorizeRoles('instructor')` to enforce `403 Forbidden` for student tokens, and controllers additionally assert document ownership (`course.instructorId === req.user._id`).

3. **Media Handling (Object Storage Abstraction):**  
   Binary files (videos, thumbnails) are **never** stored in MongoDB or streamed through the Express event loop. Instead, `backend/config/storage.js` exposes `createPresignedUploadUrl()` (via `POST /api/instructor/media/presign`), returning an S3/Cloudinary-compatible upload URL and public CDN URL. The browser uploads media directly to object storage, persists only the external URL reference (`thumbnailUrl`, `mediaUrl`) in MongoDB, and streams video directly from the CDN edge.

---

## Section 2: MongoDB (Mongoose) Schemas & Justification (4 Marks · CO1, CO2)

All four schemas are implemented in `/backend/models/` with validation, timestamps, `toJSON` sanitization (stripping `__v` and `passwordHash`), and purposeful indexes.

### 2.1 Implemented Schemas Summary

| Model File | Key Fields | Indexes & Constraints |
| :--- | :--- | :--- |
| `backend/models/User.js` | `name`, `email`, `passwordHash` (`select: false`), `role` (`student` \| `instructor`), `timestamps` | Unique index on `email`; lowercase/trim normalization |
| `backend/models/Course.js` | `title`, `description`, `category`, `price`, `thumbnailUrl`, `tags[]` (max 10), `instructorId` (ref `User`), `isPublished`, `timestamps` | Text index on `{ title, description, category }`; compound index `{ isPublished, category, createdAt: -1 }` |
| `backend/models/Lesson.js` | `courseId` (ref `Course`), `title`, `contentType` (`video` \| `article` \| `quiz`), `mediaUrl`, `body`, `quizOptions[]` (max 6 embedded sub-docs), `duration`, `order`, `timestamps` | Compound index `{ courseId: 1, order: 1 }` |
| `backend/models/Enrollment.js` | `studentId` (ref `User`), `courseId` (ref `Course`), `enrolledAt`, `completedLessonIds[]` (ref `Lesson`), `progressPercent`, `timestamps` | **Unique compound index** `{ studentId: 1, courseId: 1 }` |

### 2.2 Embedding vs. Referencing Justification

| Relationship / Data | Strategy | Technical Justification |
| :--- | :--- | :--- |
| `Course -> User` (`instructorId`) | **Reference** (`ObjectId`) | One instructor teaches many courses. Referencing avoids duplicating mutable instructor profile fields (name/email) across every course document and prevents write anomalies on updates. |
| `Lesson -> Course` (`courseId`) | **Reference** (`ObjectId`) | Courses can grow to dozens or hundreds of lessons containing articles and quiz content. Keeping lessons in their own collection prevents hitting MongoDB's 16 MB document limit, avoids transferring heavy lesson payloads in catalog list queries, and enables targeted progress updates. |
| `Enrollment -> User` (`studentId`) | **Reference** (`ObjectId`) | Students enroll in many courses over time (unbounded). A separate join collection keeps `User` documents small and lets queries index cleanly on `studentId`. |
| `Enrollment -> Course` (`courseId`) | **Reference** (`ObjectId`) | Popular courses accumulate thousands to millions of enrollments (unbounded 1:N). Embedding enrollments inside `Course` would blow past the 16 MB cap and create severe write contention; referencing + compound unique index `{ studentId, courseId }` guarantees atomically unique enrollments. |
| `Enrollment.completedLessonIds` | **Reference Array** (`ObjectId[]`) | Bounded by the number of lessons in a single course (typically 5–100 tiny 12-byte IDs). Storing IDs directly enables single-read progress rendering and fast atomic completion recalculation. |
| `Lesson.quizOptions` & `Course.tags` | **Embedded Sub-documents / Array** | Strictly bounded (`<= 6` quiz options, `<= 10` tags), always read alongside the parent document, and never queried independently—embedding delivers single-query reads with zero `$lookup` overhead. |

---

## Section 3: Core Features, API Reference, GitHub & Demo (6 Marks · CO2, CO3)

### 3.1 Core Full-Stack Features

- **Authentication & RBAC:** Sign-up & login pages, bcrypt password hashing, JWT Bearer auth, persistent session hydration (`AuthContext`), protected routes for `/my-courses` and `/instructor`, rate limiting on `/api/auth`.
- **Course Catalog:** Live debounced search across `title`, `description`, and `category`; category filter pills; server-side pagination returning `{ page, limit, totalCount, totalPages, hasNextPage, hasPrevPage }`.
- **Enrollment & Progress Player:** One-click enrollment with duplicate prevention (`409 Conflict`), HTML5 video player, article reader, interactive quiz checker, lesson completion toggles, and server-side `progressPercent` recalculation.
- **Instructor Dashboard:** Summary KPIs, create/delete courses, add lessons (`video`, `article`, `quiz`), and live enrollment/lesson counts computed via MongoDB aggregation pipelines.
- **Automated Seeding:** `backend/seed.js` seeds 2 instructors, 1 student, 8 published courses, 32 lessons, and 1 sample enrollment.
- **Automated Testing:** Jest + Supertest integration tests in `backend/tests/` using `mongodb-memory-server` covering Auth (`auth.test.js`), Search/Pagination (`courses.test.js`), Enrollments/Progress (`enrollment.test.js`), and Instructor RBAC/CRUD (`instructor.test.js`).

### 3.2 REST API Endpoints

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Container healthcheck & uptime probe |
| `POST` | `/api/auth/register` | Public | Register user (`student` or `instructor`), return JWT |
| `POST` | `/api/auth/login` | Public | Verify credentials via bcrypt, return JWT |
| `GET` | `/api/auth/me` | JWT | Return authenticated user profile |
| `GET` | `/api/courses` | Public | List published courses with `search`, `category`, `page`, `limit` |
| `GET` | `/api/courses/:id` | Optional JWT | Course metadata, ordered lessons, caller enrollment |
| `GET` | `/api/enrollments/my` | JWT | Student's enrolled courses & progress percentages |
| `POST` | `/api/enrollments/:courseId` | JWT | Enroll logged-in user (prevents duplicates) |
| `PATCH` | `/api/enrollments/:courseId/lessons/:lessonId/complete` | JWT | Toggle lesson completion & auto-calculate progress |
| `GET` | `/api/instructor/courses` | Instructor JWT | Own courses + lesson & enrollment counts |
| `POST` | `/api/instructor/courses` | Instructor JWT | Create new course |
| `PUT` | `/api/instructor/courses/:id` | Instructor JWT | Update own course (403 otherwise) |
| `DELETE` | `/api/instructor/courses/:id` | Instructor JWT | Delete own course + cascade lessons & enrollments |
| `POST` | `/api/instructor/courses/:courseId/lessons` | Instructor JWT | Add lesson to own course |
| `DELETE` | `/api/instructor/courses/:courseId/lessons/:lessonId` | Instructor JWT | Delete lesson & recalculate student progress |
| `POST` | `/api/instructor/media/presign` | Instructor JWT | Generate pre-signed object storage upload metadata |

### 3.3 Repository & Demo Walkthrough
- **GitHub Repository:** `https://github.com/arshit9565/online-course-platform-mern`
- **2–3 Minute Demo Script:** Detailed timestamped script available at [`docs/demo-script.md`](demo-script.md).

---

## Section 4: Docker, CI/CD, Deployment & Scalability Evaluation (6 Marks · CO3, CO4)

### 4.1 Containerization (`Dockerfile` & `docker-compose.yml`)
- **`backend/Dockerfile`:** Uses `node:20-slim`, copies `package*.json` first for layer caching, installs production dependencies via `npm ci --omit=dev`, runs as non-root `node` user, and defines a native `HEALTHCHECK` against `/api/health`.
- **`frontend/Dockerfile`:** Multi-stage build compiling React + Vite in `node:20-slim`, then serving static assets from non-root `nginx:1.27-alpine` on port `8080` with SPA history fallback and `/api/` reverse proxying (`frontend/nginx.conf`).
- **`.dockerignore`:** Excludes `node_modules`, `.env`, `dist`, logs, and tests from Docker build contexts to keep images fast and secure.
- **`docker-compose.yml`:** Starts `mongo` (with persistent `mongo_data` volume & healthcheck), `backend` (`depends_on: mongo healthy`), and `frontend` (`:8080`) on a shared bridge network.

### 4.2 GitHub Actions CI Pipeline (`.github/workflows/ci.yml`)
Triggered on `push` and `pull_request` to `main`:
1. **`backend-tests`:** Sets up Node.js 20, caches npm, runs `npm ci`, and executes `npm test` (Jest + Supertest + in-memory MongoDB).
2. **`frontend-build`:** Installs dependencies and runs `npm run build` to guarantee clean Vite bundling.
3. **`docker-build`:** Runs after tests and build pass, verifying both `./backend` and `./frontend` Docker images compile cleanly via Buildx.

### 4.3 Cloud Deployment Configuration
- **Render (`render.yaml`):** Blueprint defining the Node.js web service (`rootDir: backend`), `npm ci --omit=dev`, `node server.js`, `/api/health` check, auto-generated `JWT_SECRET`, and required env vars (`MONGO_URI`, `CORS_ORIGIN`, `STORAGE_BUCKET`, `STORAGE_PUBLIC_BASE_URL`).
- **Vercel (`vercel.json`):** Static Vite SPA config (`rootDirectory: frontend`, `outputDirectory: dist`), SPA rewrite rule (`/(.*) -> /index.html`), immutable caching on `/assets/*`, requiring `VITE_API_URL`.

### 4.4 Scalability Bottlenecks & Architectural Fixes

| # | Scalability Bottleneck | Symptom Under Load | Concrete Architectural Fix |
| :--- | :--- | :--- | :--- |
| 1 | **Single-Instance API & Stateful Sessions** | Memory/CPU saturation, lost sessions during restarts or rolling deploys, inability to scale past 1 container. | Keep authentication **stateless with JWTs** (already implemented) and run multiple stateless API replicas behind a **load balancer** (AWS ALB / Nginx / Kubernetes HPA) with short-lived access tokens + refresh token rotation. |
| 2 | **Unindexed Queries & Offset (`skip`) Pagination** | Regex scans (`.*term.*`) and large `.skip(n)` offsets trigger full collection scans and linear latency growth on large catalogs. | Use MongoDB **compound & text indexes** (configured on `Course`, `Lesson`, and `Enrollment`), migrate regex search to **MongoDB Atlas Search / Elasticsearch**, and switch deep pagination to **cursor-based pagination** (`_id` / `createdAt` keyset). |
| 3 | **Repeated Read Traffic on Hot Course Catalogs** | Public `GET /api/courses` and `GET /api/courses/:id` hit MongoDB on every page view, starving write capacity during launches/promotions. | Place a **Redis cache-aside layer** in front of catalog endpoints (e.g., 60–300 s TTL keyed by query hash) with explicit cache invalidation when instructors update courses/lessons, plus MongoDB **read replicas** for analytics aggregations. |
| 4 | **Direct Media / Video Streaming Through Node API** | Large MP4 streams exhaust Node.js network bandwidth, RAM buffers, and event-loop latency for lightweight JSON endpoints. | Offload uploads and playback to **cloud object storage (S3 / Cloudinary)** using **pre-signed PUT URLs** (abstracted in `config/storage.js`) and distribute video via a **CDN (CloudFront / Cloudflare)** with **HLS adaptive bitrate streaming**. |
| 5 | **Synchronous Progress Recalculation & Count Aggregations** | Adding/deleting a lesson in a course with 50,000 enrollments blocks the HTTP request while rewriting all enrollment documents. | Decouple bulk recalculation onto an **async message queue** (BullMQ / Redis or SQS) processed by background workers, and maintain denormalized `enrollmentCount` / `lessonCount` counters updated atomically via `$inc`. |
