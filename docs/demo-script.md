# Demo Video Script — CourseMaster (MERN Online Course Platform)

- **Target Duration:** 2 minutes 45 seconds
- **Presenter:** Arshit Verma (`2501940034`, MCA AI/ML, K.R. Mangalam University)
- **Repo:** `https://github.com/arshit9565/online-course-platform-mern`

---

### [0:00 – 0:25] Intro & Architecture Overview
**Screen:** Show `README.md` on GitHub and scroll to `docs/architecture.png`.  
**Voiceover:**  
> "Hi everyone, I'm Arshit Verma, enrollment number 2501940034, MCA AI/ML at K.R. Mangalam University. This is **CourseMaster**, my full-stack MERN Online Course Platform. Here's the high-level architecture: a React and Vite frontend talking over HTTPS to a Node.js and Express REST API, backed by MongoDB via Mongoose. Authentication uses bcrypt password hashing and stateless JWT tokens with role-based middleware, while course media uses a pre-signed object storage abstraction for S3 or Cloudinary so videos never bottleneck the API server."

---

### [0:25 – 0:55] Course Catalog: Live Search, Category Filter & Pagination
**Screen:** Open `http://localhost:5173` (or `:8080` via Docker).  
**Actions:**
1. Point out the 6 courses on Page 1 with category tags, lesson count, duration, and enrollment count.
2. Click **Page 2** to demonstrate server-side pagination (`page`, `limit`, `totalCount`, `totalPages`).
3. Type `"MongoDB"` into the search bar to show live debounced search matching title & description.
4. Clear search and click the **AI & ML** category pill.

**Voiceover:**  
> "On the public catalog page, courses are fetched from `/api/courses` with server-side pagination. Clicking page two queries the API for the next slice while returning total counts and page flags. Typing 'MongoDB' runs a live debounced search across titles and descriptions, and category pills filter courses instantly."

---

### [0:55 – 1:25] Student Auth, Enrollment & Progress Tracking
**Screen:** Click **Login** → click **Fill Student** → **Sign In**.  
**Actions:**
1. Click a course card (`Applied Machine Learning with Python`).
2. Click **Enroll Now** → show the toast confirmation and updated progress bar (`0%`).
3. Click the **Module Knowledge Check Quiz** or **Video** lesson, play/interact, and click **Mark Complete**.
4. Show the progress bar automatically update (e.g., `25%`), then navigate to **My Learning** to show it persisted in MongoDB.

**Voiceover:**  
> "Now I'll sign in with the seeded student account. Authentication validates the bcrypt password hash and issues a JWT Bearer token. Opening a course shows ordered video, article, and quiz lessons. Clicking Enroll creates a unique Enrollment document—duplicate enrollments are rejected with HTTP 409 by a compound unique index on `{ studentId, courseId }`. Marking a lesson complete updates `completedLessonIds` and recalculates `progressPercent` server-side."

---

### [1:25 – 2:05] Instructor Dashboard & Role-Based Access
**Screen:** Click **Logout** → **Login** → **Fill Instructor** → **Sign In** (lands on `/instructor`).  
**Actions:**
1. Show the summary stats cards (`Total Courses`, `Published`, `Total Lessons`, `Total Enrollments`).
2. Create a new course (e.g., *FastAPI Microservices*, Category: *Web Development*, Price: `999`).
3. Add a lesson to that course using the **Add Lesson** form.
4. Scroll to the courses table and point out the live enrollment count per course.

**Voiceover:**  
> "Switching to the instructor role unlocks the protected `/instructor` dashboard guarded by `authorizeRoles('instructor')` middleware—students receive a 403 Forbidden response on these endpoints. Instructors can create, edit, or delete their own courses, add video, article, or quiz lessons, and monitor live enrollment counts per course."

---

### [2:05 – 2:45] Tests, Docker, CI/CD & Wrap-Up
**Screen:** Switch to terminal / VS Code showing `npm test`, `docker-compose.yml`, and `.github/workflows/ci.yml`.  
**Actions:**
1. Briefly highlight the passing Jest + Supertest output (`auth`, `courses`, `enrollment`, `instructor`).
2. Show `docker-compose.yml` (mongo + backend + frontend), `render.yaml`, and `vercel.json`.
3. Show `.github/workflows/ci.yml` running tests, frontend build, and Docker image builds on every push.

**Voiceover:**  
> "Under the hood, I built an automated Jest and Supertest suite backed by an in-memory MongoDB server covering authentication, search and pagination, enrollments, and instructor RBAC. The entire stack is containerized with slim non-root Dockerfiles and `docker-compose.yml`, automated with a GitHub Actions CI pipeline, and configured for one-click deployment on Render and Vercel. Thank you for watching!"
