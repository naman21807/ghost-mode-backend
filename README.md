<div align="center">

# 👻 GHOST MODE

### *Communicate. Connect. Disappear.*

**Privacy-first peer-to-peer communication.**

<br>

![Status](https://img.shields.io/badge/status-in%20development-8b5cf6?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-7.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-5.x-000000?style=for-the-badge&logo=fastify&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-7.x-2D3748?style=for-the-badge&logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)

<br>

> **A communication platform designed around privacy, minimal data retention, and ephemeral interaction.**

</div>

---

## 🌑 The Idea

Most communication platforms are designed to **remember everything**.

Ghost Mode takes the opposite approach.

<div align="center">

### 🕵️ Less Data
**Collect only what is necessary.**

### 🧹 Less Storage
**Don't keep what doesn't need to exist.**

### 🔐 More Privacy
**Protect what must be stored.**

### 👻 More Ephemeral
**Communication shouldn't automatically become a permanent record.**

</div>

---

# 🏗️ Architecture

```text
                         👻 GHOST MODE
                              │
                              ▼
                    ┌──────────────────┐
                    │    FRONTEND      │
                    │   Web / App UI   │
                    └────────┬─────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │   FASTIFY API    │
                    │    REST / HTTP   │
                    └────────┬─────────┘
                             │
             ┌───────────────┼───────────────┐
             │               │               │
             ▼               ▼               ▼
       ┌──────────┐    ┌──────────┐    ┌──────────┐
       │   AUTH   │    │ REALTIME │    │  EMAIL   │
       │          │    │          │    │   OTP    │
       └────┬─────┘    └────┬─────┘    └──────────┘
            │               │
            └───────────────┼───────────────┐
                            ▼               │
                    ┌──────────────────┐    │
                    │    POSTGRESQL    │    │
                    │      PRISMA      │    │
                    └──────────────────┘    │
                                            │
                              ┌─────────────┘
                              ▼
                       🔒 Protected Data
```

---

# ⚡ Tech Stack

<div align="center">

| Technology | Role |
|:---:|:---|
| 🟦 **TypeScript** | Backend language |
| ⚡ **Fastify** | High-performance API server |
| 🐘 **PostgreSQL** | Persistent database |
| ◇ **Prisma** | Database ORM |
| 🛡️ **Zod** | Schema validation |
| 🔑 **JWT** | Authentication |
| 🔐 **Argon2** | Password hashing |
| 📧 **Email Provider** | OTP verification |

</div>

---

# 📁 Project Structure

```text
ghost-mode-backend/
│
├── 📂 prisma/
│   ├── 📂 migrations/
│   └── 📄 schema.prisma
│
├── 📂 src/
│   ├── 📂 config/
│   ├── 📂 controllers/
│   ├── 📂 middleware/
│   ├── 📂 routes/
│   ├── 📂 services/
│   ├── 📂 signaling/
│   ├── 📂 sockets/
│   ├── 📂 utils/
│   └── 📄 server.ts
│
├── 📂 tests/
│
├── 🔒 .env
├── 📄 .env.example
├── 📄 package.json
├── 📄 package-lock.json
├── 📄 prisma.config.ts
├── 📄 tsconfig.json
└── 📄 README.md
```

---

# 📊 Development Progress

### Overall

```text
████████████████████░░░░░░░░░░░░░░░░░░░░  ~20%
```

### Backend Foundation

```text
████████████████████████████████████░░░░  ~85%
```

### Database

```text
████████████████████████████████████████  100%
```

### Authentication

```text
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░    0%
```

### Real-Time Communication

```text
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░    0%
```

---

# 🔐 Authentication

The authentication system is designed around secure password storage and email verification.

```text
┌───────────────┐
│    REGISTER   │
└───────┬───────┘
        │
        ▼
┌───────────────────┐
│ Validate Input    │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Argon2 Hash       │
│ Password          │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Create User       │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Generate 6-digit  │
│ OTP               │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Hash + Store OTP  │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Send Email        │
└────────┬──────────┘
         │
         ▼
┌───────────────────┐
│ Verify OTP        │
└────────┬──────────┘
         │
         ▼
      🔓 VERIFIED
```

---

# 🗄️ Database

Current database models:

```text
                     ┌──────────────┐
                     │     USER     │
                     ├──────────────┤
                     │ id           │
                     │ email        │
                     │ passwordHash │
                     │ emailVerified│
                     │ createdAt    │
                     │ updatedAt    │
                     └──────┬───────┘
                            │
                  ┌─────────┴─────────┐
                  │                   │
                  ▼                   ▼
          ┌──────────────┐    ┌──────────────────┐
          │   SESSION    │    │ EMAIL VERIFICATION│
          ├──────────────┤    ├──────────────────┤
          │ id           │    │ id               │
          │ token        │    │ userId           │
          │ userId       │    │ otpHash          │
          │ expiresAt    │    │ expiresAt        │
          │ createdAt    │    │ createdAt        │
          └──────────────┘    └──────────────────┘
```

> 🔒 **Passwords and OTPs are never stored in plaintext.**

---

# 🚀 Getting Started

## 1. Clone

```bash
git clone <YOUR_GITHUB_REPO_URL>
cd ghost-mode-backend
```

## 2. Install

```bash
npm install
```

## 3. Configure Environment

Create `.env`:

```env
DATABASE_URL="your_database_url"
JWT_SECRET="your_jwt_secret"
PORT=3000
```

> ⚠️ **Never commit `.env` to GitHub.**

## 4. Run

```bash
npm run dev
```

Server:

```text
http://localhost:3000
```

Health check:

```text
GET /health
```

Expected:

```json
{
  "status": "ok",
  "message": "Ghost Mode backend is running"
}
```

---

# 🧬 Database Commands

### Check migration status

```bash
npx prisma migrate status
```

### Create migration

```bash
npx prisma migrate dev --name <migration-name>
```

### Generate Prisma Client

```bash
npx prisma generate
```

---

# 🛣️ Roadmap

<div align="center">

| Phase | Feature | Status |
|:---:|:---|:---:|
| **01** | 🏗️ Backend Foundation | 🟢 **85%** |
| **02** | 🔐 Authentication | ⚪ **0%** |
| **03** | 👻 Ghost Mode Core | ⚪ **0%** |
| **04** | ⚡ Real-Time System | ⚪ **0%** |
| **05** | 🎨 Frontend Integration | ⚪ **0%** |
| **06** | 🛡️ Security & Testing | ⚪ **0%** |
| **07** | 🚀 Deployment | ⚪ **0%** |

</div>

---

# 🎯 MVP Goal

```text
       👤 USER
          │
          ▼
     🔐 AUTHENTICATE
          │
          ▼
       ✉️ VERIFY
          │
          ▼
      👻 ENTER GHOST
          │
          ▼
    🤝 CONNECT PEERS
          │
          ▼
     💬 COMMUNICATE
          │
          ▼
       🧹 DISAPPEAR
```

---

# 🔒 Privacy Principles

<div align="center">

### 01 · COLLECT LESS
Only collect information required for the feature.

### 02 · STORE LESS
Temporary information should remain temporary.

### 03 · PROTECT WHAT EXISTS
Sensitive information should be appropriately hashed or protected.

### 04 · DEFINE DATA LIFETIMES
Every stored piece of information should have a reason to exist.

### 05 · PRIVACY BY DESIGN
Privacy is part of the architecture — not an afterthought.

</div>

---

# 🤝 Development

This project is currently under active development.

```text
Idea
 │
 ▼
Design
 │
 ▼
Implementation
 │
 ▼
Testing
 │
 ▼
Security
 │
 ▼
Deployment
 │
 ▼
       👻
   GHOST MODE
```

---

<div align="center">

## 👻 GHOST MODE

### *Communicate. Connect. Disappear.*

<br>

**Built with privacy in mind.**

</div>
