# Enterprise SaaS Usage & Billing System

A production-ready, multi-tenant SaaS backend with usage tracking, quota enforcement, team management, and a React dashboard.

**Stack:** PostgreSQL · Express.js (TypeScript) · React + Vite (TypeScript) · Node.js · Redis (Optional) · Docker

---

## 🚀 How to Run the Project

### Option 1: Using Docker (Recommended)
If you have Docker and Docker Compose installed, this is the easiest way to start all services (Database, Redis, Backend, Frontend).

1.  **Start all services:**
    ```bash
    docker-compose up --build
    ```
2.  **Access the applications:**
    - **Frontend:** [http://localhost:3000](http://localhost:3000)
    - **Backend API:** [http://localhost:5001](http://localhost:5001)

---

### Option 2: Running Locally (Without Docker)
If you don't have Docker or Redis, follow these steps. The project now includes an **in-memory fallback** so it works even without a Redis installation.

#### 1. Prerequisites
- **Node.js** (v18 or higher)
- **PostgreSQL** (Running locally on port 5432)

#### 2. Backend Setup
1.  Navigate to the backend directory:
    ```bash
    cd backend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Configure environment variables in `.env`:
    ```env
    DB_HOST=localhost
    DB_PORT=5432
    DB_NAME=ent_saas_ptest
    DB_USER=postgres
    DB_PASSWORD=1234
    
    # Disable Redis to use the built-in in-memory fallback
    REDIS_ENABLED=false
    ```
4.  Run database migrations:
    ```bash
    npm run migrate
    ```
5.  Start the development server:
    ```bash
    npm run dev
    ```

#### 3. Frontend Setup
1.  Navigate to the frontend directory:
    ```bash
    cd ../frontend
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
4.  Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🛠 Features & Architecture

### TypeScript Conversion
The entire project has been converted to TypeScript for better type safety and developer experience.

### Redis Fallback
Don't have Redis? No problem. We've implemented a custom **in-memory cache fallback**. 
- If `REDIS_ENABLED=false` or if the Redis connection fails, the system automatically switches to using a local `Map` for caching.
- This ensures features like session management and quota tracking still work seamlessly without extra infrastructure.

### Multi-Tenancy & Auth
- **JWT Authentication**: Secure login with Access and Refresh tokens.
- **Organization Management**: Users can create and manage their own organizations.
- **Team Invites**: Invite members with different roles (`ADMIN` or `MEMBER`).

### Usage Tracking
- **API Key System**: Each organization gets a unique API key for tracking usage.
- **Quota Enforcement**: Automatic 429 (Too Many Requests) when monthly limits are hit.
- **Atomic Increments**: Uses PostgreSQL row-level locking for accurate counting.

---

## 📁 Project Structure
- **backend/src/models**: Sequelize models with full TypeScript interfaces.
- **backend/src/services**: Core business logic (Auth, Org, Usage).
- **backend/src/types**: Centralized type definitions.
- **frontend/src/context**: React Context for global auth state.
- **frontend/src/pages**: Dashboard, Login, and Registration pages.

---

## 📄 API Reference
The API endpoints follow a standard RESTful structure under `/api/v1/`.
- `POST /api/v1/auth/register` - Register a new user/org
- `POST /api/v1/auth/login` - Authenticate and get tokens
- `POST /api/v1/track` - Increment usage (requires `x-api-key` header)
- `GET /api/v1/orgs/:orgId/usage` - Get organization usage statistics
