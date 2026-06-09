# Primetrade.ai - Full-Stack Task Management Portal

A premium, secure, and highly scalable REST API backend coupled with a modern Web3-inspired React dashboard. Designed and developed as a Backend Developer (Intern) project assignment for Primetrade.ai.

🔗 **Live Demo (Frontend)**: [https://task-manger-pearl-seven.vercel.app/](https://task-manger-pearl-seven.vercel.app/)

---

## 🚀 Key Features

### 🔒 Secure Backend (Express.js REST API)
- **Authentication & JWT**: User registration and login utilizing dynamic salt-rounds password hashing via `bcryptjs` and session tokens via `jsonwebtoken`.
- **Role-Based Access Control (RBAC)**: Enforced authorization middleware separating `user` and `admin` scopes.
  - `user`: Can perform CRUD operations strictly on tasks they own.
  - `admin`: Full administrative oversight; can fetch, view, update, and delete tasks owned by any user in the system.
- **Advanced Query Support**: Built-in support for real-time text searching (title/description), status filtering (`pending`, `in_progress`, `completed`), priority filtering (`low`, `medium`, `high`), and sorting options.
- **API Versioning**: Scalable route isolation under `/api/v1/...`.
- **Robust Security**:
  - Input Validation & Sanitization via `express-validator` to prevent SQL injection and invalid payloads.
  - Security Headers using `helmet` to mitigate cross-site scripting (XSS) and Clickjacking.
  - Rate Limiting via `express-rate-limit` to prevent brute force login attempts and DoS.
- **Interactive Swagger UI**: Interactive API documentation generated dynamically using OpenAPI 3.0 specification.
- **Database & ORM**: Configured via `Sequelize ORM` defaulting to a local serverless SQLite instance, but instantly compatible with PostgreSQL/MySQL via the `DATABASE_URL` environment variable.

### 🎨 Basic Frontend (React.js + Vite)
- **Premium Design System**: Stunning dark mode layout with custom glassmorphism borders, neon accents, and smooth hover micro-animations matching trading platforms.
- **Dynamic State Routing**: Unified view states (`login`, `register`, `dashboard`) supporting persistent JWT sessions.
- **Interactive Forms**: User registration with an optional role selector (`User` / `Admin`) for easy reviewer testing, and user login forms.
- **Protected Console Dashboard**:
  - Live filter options for status, priority, and sorting.
  - Real-time search input.
  - **Admin Overseer Mode Toggle**: Renders user creator tags and allows admins to manage cross-user tasks seamlessly.
  - Add/Edit task modals and immediate task delete actions.
  - Dynamic Toast notifications conveying success or error messages.

---

## 🛠️ Tech Stack
- **Backend**: Node.js, Express.js, Sequelize ORM, SQLite (default) / PostgreSQL / MySQL, JWT, BcryptJS, Swagger UI, Morgan, Winston, Helmet.
- **Frontend**: React.js (Vite), Vanilla CSS, Lucide React (Icons), HTML5.

---

## 🏁 Quick Start Guide

### 1. Prerequisite
Ensure [Node.js](https://nodejs.org/) (v18+) is installed on your machine.

---

### 2. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Copy environment configuration:
   ```bash
   copy .env.example .env
   ```
4. Run the automated 10-step Integration Test Suite (verifies user registration, login, task CRUD, and RBAC isolation):
   ```bash
   node test-api.js
   ```
5. Start the backend dev server:
   ```bash
   npm run dev
   ```
   *The server starts on port `5000` by default. Access API Docs at:* **`http://localhost:5000/api-docs`**

---

### 3. Frontend Setup
1. Open a new terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The client will load at:* **`http://localhost:5173`**

---

## 🧪 Integration Testing Log
Our backend features an automated integration test script (`test-api.js`) which runs through the full lifecycle of standard users and administrators:
```text
🚀 Starting API Integration Tests...

--- Test 1: Register Standard User ---
Status: 201 (Success)

--- Test 2: Register Admin User ---
Status: 201 (Success)

--- Test 3: Login Standard User ---
Status: 200 (Success) -> Token acquired.

--- Test 4: Get Profile Details (/auth/me) ---
Status: 200 (Success) -> Profile User Role: user

--- Test 5: Create a Task (User) ---
Status: 201 (Success)

--- Test 6: Read Tasks (User scope) ---
Status: 200 (Success) -> Number of user tasks: 1

--- Test 7: Read Tasks (Admin scope) ---
Status: 200 (Success) -> Number of tasks visible to Admin: 1

--- Test 8: Update Task (User) ---
Status: 200 (Success)

--- Test 9: Update User Task (Admin authority) ---
Status: 200 (Success) -> Admin successfully overrides and updates task description.

--- Test 10: Delete Task ---
Status: 200 (Success)

✅ ALL INTEGRATION TESTS PASSED SUCCESSFULLY! ✅
```

---

## 📈 Scalability & Deployment Readiness Note

To transition this application from a local prototype to a production environment handling millions of requests, the following optimizations should be made:

### 1. Application Layer & Microservices
- **Stateless Express Servers**: Keep the Express server completely stateless by storing sessions inside JWT or Redis. This allows the backend to be scaled horizontally across multiple servers or Kubernetes pods.
- **Service Decomposition (Microservices)**: Separate the monolithic API into distinct microservices:
  - **Auth Service**: Manages accounts, JWT signing/rotation, and OAuth.
  - **Task Service**: Manages CRUD logic for task resources.
- **Load Balancing**: Place an Nginx reverse proxy or an AWS Application Load Balancer (ALB) in front of the servers to distribute incoming traffic using a Round Robin or Least Connections algorithm.

### 2. Caching Strategy
- **Distributed Caching (Redis)**: Integrate Redis to cache:
  - **User Sessions / JWT Blacklists**: Quick authentication lookups without hitting the primary database.
  - **Frequent Queries**: Highly-accessed task lists or static admin data. Implement a cache-invalidation policy (Cache-Aside Pattern) with sensible TTLs (e.g., 5-10 minutes).

### 3. Database Layer Scalability
- **Relational Databases (PostgreSQL)**: Transition from SQLite to a highly available PostgreSQL cluster (e.g., AWS RDS with Multi-AZ).
- **Read/Write Split**: Implement replication. Route all write operations (`POST`, `PUT`, `DELETE`) to a primary writer node, and distribute read operations (`GET`) across multiple read-replicas.
- **Indexing**: Add composite indexes on frequently searched and filtered columns (e.g., `userId`, `status`, `priority`, and `dueDate`).
- **Database Pooling**: Utilize a connection pooler (like `PgBouncer`) to handle concurrent database connections efficiently without exhausting server resources.

### 4. Security & DDoS Protection
- **CORS Policies**: Explicitly define the frontend domain rather than using wildcard `*`.
- **API Gateway Rate Limiting**: Deploy an API gateway (e.g., Kong, AWS API Gateway) to manage rate limiting, API keys, and IP blacklisting at the edge, relieving the backend Express servers from CPU overhead.
- **Content Delivery Network (CDN)**: Serve the Vite frontend bundle through Cloudflare or AWS CloudFront to edge cache assets globally and leverage DDoS mitigation (Cloudflare Under Attack mode).

### 5. Dockerization & CI/CD
- **Containerization**: Define lightweight multi-stage Dockerfiles for both backend and frontend to ensure uniform execution environments across local, staging, and production environments.
- **Continuous Integration**: Configure GitHub Actions to run ESLint, build tests, and trigger container security scanning on every pull request.
