# 👻 Ghost Mode — Backend

> The backend powering Ghost Mode — a privacy-focused social platform built around identity, authentication, and controlled interaction.

---

## 🚀 Project Status

### Backend MVP — Authentication Foundation

```text
██████████████████████████████████████████████████  AUTH COMPLETE
```

| System | Status |
|---|:---:|
| User registration | ✅ |
| Password authentication | ✅ |
| Password hashing | ✅ |
| UPES email restriction | ✅ |
| Email verification | ✅ |
| OTP generation | ✅ |
| OTP expiration | ✅ |
| OTP attempt protection | ✅ |
| OTP resend cooldown | ✅ |
| Login | ✅ |
| Session creation | ✅ |
| 6-month sessions | ✅ |
| Forgot password | ✅ |
| Password reset OTP | ✅ |
| New password creation | ✅ |
| Session invalidation after reset | ✅ |
| Logout | ✅ |
| Database migrations | ✅ |
| TypeScript validation | ✅ |

---

# 🧠 What Is Ghost Mode?

Ghost Mode is a privacy-focused social platform designed around controlled identity and interaction.

The backend is responsible for:

- Authentication
- User identity
- Email verification
- Password security
- Sessions
- Account recovery
- User data
- Future social features

The backend is being built as a modular foundation so additional Ghost Mode features can be added without rebuilding the authentication layer.

---

# 🏗️ Current Architecture

```text
Frontend
   │
   │ HTTP / JSON
   ▼
┌─────────────────────────────┐
│        Fastify Server       │
├─────────────────────────────┤
│                             │
│        Auth Routes          │
│                             │
│  Register                   │
│  Login                      │
│  OTP Verification           │
│  Forgot Password            │
│  Password Reset             │
│  Logout                     │
│                             │
├─────────────────────────────┤
│      Authentication         │
│        Middleware           │
├─────────────────────────────┤
│                             │
│          Prisma             │
│                             │
├─────────────────────────────┤
│        PostgreSQL           │
└─────────────────────────────┘
          │
          └──────► Resend
                  Email delivery
```

---

# 📁 Project Structure

```text
ghost-mode-backend/
│
├── prisma/
│   ├── migrations/
│   └── schema.prisma
│
├── src/
│   │
│   ├── generated/
│   │   └── prisma/
│   │
│   ├── lib/
│   │   ├── email.ts
│   │   └── prisma.ts
│   │
│   ├── middleware/
│   │   └── auth.ts
│   │
│   ├── routes/
│   │   ├── auth.ts
│   │   └── user.ts
│   │
│   └── server.ts
│
├── .env
├── package.json
├── prisma.config.ts
├── tsconfig.json
└── README.md
```

---

# 🔐 Authentication

Ghost Mode uses password-based authentication.

OTP is used for:

1. Initial email verification
2. Password recovery

OTP is not required for normal login.

---

# 📝 Sign Up

### Endpoint

```http
POST /auth/register
```

### Request

```json
{
  "email": "student@stu.upes.ac.in",
  "password": "GhostMode@123"
}
```

### Password Requirements

Passwords must contain:

- At least 8 characters
- At least 1 uppercase letter
- At least 1 lowercase letter
- At least 1 number
- At least 1 special character

### Registration Flow

```text
Email + Password
       │
       ▼
Validate input
       │
       ▼
Hash password with Argon2
       │
       ▼
Create account
       │
       ▼
Generate 6-digit OTP
       │
       ▼
Hash OTP
       │
       ▼
Send OTP through Resend
       │
       ▼
User verifies OTP
       │
       ▼
Account activated
```

Passwords are never stored in plaintext.

---

# 📧 Email Verification

### Request OTP

```http
POST /auth/request-otp
```

### Verify OTP

```http
POST /auth/verify-otp
```

OTP security:

- 6 digits
- 10-minute expiration
- Maximum 5 incorrect attempts
- 60-second resend cooldown
- OTP stored as an Argon2 hash
- OTP deleted after successful verification

---

# 🔑 Login

### Endpoint

```http
POST /auth/login
```

### Request

```json
{
  "email": "student@stu.upes.ac.in",
  "password": "GhostMode@123"
}
```

### Flow

```text
Email + Password
       │
       ▼
Find user
       │
       ▼
Check email verification
       │
       ▼
Verify Argon2 password hash
       │
       ▼
Create session
       │
       ▼
Login successful
```

Successful login creates a 6-month session.

---

# 🔄 Forgot Password

Ghost Mode supports a standard password recovery flow.

### Step 1 — Request Reset

```http
POST /auth/forgot-password
```

```json
{
  "email": "student@stu.upes.ac.in"
}
```

The backend sends a password-reset OTP.

For security, the endpoint does not reveal whether an email belongs to an account.

---

### Step 2 — Verify OTP

```http
POST /auth/verify-reset-otp
```

```json
{
  "email": "student@stu.upes.ac.in",
  "otp": "123456"
}
```

If the OTP is correct, the backend returns a short-lived reset token.

---

### Step 3 — Set New Password

```http
POST /auth/reset-password
```

```json
{
  "resetToken": "RESET_TOKEN",
  "newPassword": "NewPassword@123"
}
```

The new password goes through the same password requirements as registration.

It is then hashed using Argon2.

---

# 🛡️ Password Reset Security

Password reset includes:

- 6-digit OTP
- 10-minute OTP expiration
- Maximum 5 incorrect attempts
- 60-second resend cooldown
- Hashed OTP storage
- Short-lived reset token
- Hashed reset token storage
- One-time reset token
- Argon2 password hashing
- Existing sessions invalidated after password change

```text
Forgot Password
       │
       ▼
Enter Email
       │
       ▼
OTP Sent
       │
       ▼
Verify OTP
       │
       ▼
Reset Token
       │
       ▼
Enter New Password
       │
       ▼
Password Updated
       │
       ▼
Old Sessions Destroyed
       │
       ▼
Login Again
```

---

# 🚪 Logout

Logout is an authenticated in-app action.

### Endpoint

```http
POST /auth/logout
```

The current session is deleted.

Logout is therefore part of the authenticated Ghost Mode application rather than the public landing/authentication experience.

---

# 🎫 Sessions

Successful login creates a random session token.

Current session lifetime:

```text
6 months
```

Sessions are stored in PostgreSQL.

Each session contains:

```text
id
token
userId
expiresAt
createdAt
```

Password resets invalidate all existing sessions for the affected account.

---

# 🗄️ Database

Ghost Mode currently uses:

```text
PostgreSQL
     │
     ▼
Prisma ORM
```

Current core models:

```text
User
 │
 ├── EmailVerification
 ├── PasswordReset
 └── Session
```

### User

Stores:

- User ID
- Email
- Password hash
- Email verification status
- Creation timestamp
- Update timestamp

### EmailVerification

Stores:

- OTP hash
- Expiration
- Attempt count
- User relationship

### PasswordReset

Stores:

- Password reset OTP hash
- Expiration
- Attempt count
- Verification timestamp
- Password reset token hash
- Reset token expiration
- User relationship

### Session

Stores:

- Session token
- User relationship
- Expiration
- Creation timestamp

---

# 📮 Email Delivery

Ghost Mode currently uses:

```text
Resend
```

Verified sender:

```text
noreply@ghostmode.space
```

Email functionality currently includes:

- Test email
- Signup verification OTP
- Password reset OTP

---

# 🧪 Development

Install dependencies:

```powershell
npm install
```

Generate Prisma client:

```powershell
npx prisma generate
```

Run database migrations:

```powershell
npx prisma migrate dev
```

Start development server:

```powershell
npm run dev
```

The development server currently runs on:

```text
http://localhost:3000
```

---

# ✅ TypeScript Check

Before committing changes:

```powershell
npx tsc --noEmit
```

No output means the TypeScript check passed.

---

# 🗃️ Prisma

Open Prisma Studio:

```powershell
npx prisma studio
```

Create a migration:

```powershell
npx prisma migrate dev --name migration_name
```

Generate Prisma client:

```powershell
npx prisma generate
```

> ⚠️ Avoid `prisma migrate reset` unless the database is intentionally being wiped during development.

---

# 🔒 Security Principles

## Passwords

Passwords are never stored directly.

```text
Password
   ↓
Argon2
   ↓
passwordHash
   ↓
Database
```

## OTPs

OTP codes are never stored directly.

```text
OTP
 ↓
Argon2
 ↓
otpHash
 ↓
Database
```

## Reset Tokens

Reset tokens are generated randomly and only their SHA-256 hashes are stored.

```text
Reset Token
     ↓
SHA-256
     ↓
resetTokenHash
     ↓
Database
```

## Email Privacy

Password recovery does not reveal whether an account exists.

---

# 🌐 API Overview

```text
AUTH

POST /auth/register
POST /auth/request-otp
POST /auth/verify-otp

POST /auth/login

POST /auth/forgot-password
POST /auth/verify-reset-otp
POST /auth/reset-password

POST /auth/logout
```

---

# 🛣️ Backend Roadmap

## Phase 1 — Authentication

```text
██████████████████████████████████████████████████ 100%
```

- [x] Registration
- [x] Password authentication
- [x] Email verification
- [x] OTP system
- [x] Login
- [x] Sessions
- [x] Forgot password
- [x] Password reset
- [x] Logout

---

## Phase 2 — User System

```text
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ 0%
```

Planned:

- [ ] User profiles
- [ ] User preferences
- [ ] Account settings
- [ ] Profile privacy
- [ ] Account deletion

---

## Phase 3 — Ghost Mode Core

```text
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ 0%
```

Planned:

- [ ] Core Ghost Mode functionality
- [ ] User interactions
- [ ] Privacy controls
- [ ] Application state
- [ ] Relevant API systems

---

## Phase 4 — Production Hardening

```text
░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░ 0%
```

Planned:

- [ ] Rate limiting
- [ ] Production environment configuration
- [ ] Logging
- [ ] Error monitoring
- [ ] Security review
- [ ] API documentation
- [ ] Deployment
- [ ] Production database

---

# 🧰 Tech Stack

| Technology | Purpose |
|---|---|
| TypeScript | Backend language |
| Node.js | Runtime |
| Fastify | HTTP server |
| Prisma | ORM |
| PostgreSQL | Database |
| Argon2 | Password & OTP hashing |
| Zod | Input validation |
| Resend | Email delivery |
| Crypto | Secure token generation |

---

# 🌐 Environment Variables

The backend requires environment configuration such as:

```env
DATABASE_URL=your_database_url
RESEND_API_KEY=your_resend_api_key
PORT=3000
```

Never commit `.env` files or API keys to GitHub.

---

# 👻 Ghost Mode

```text
        ██████╗ ██╗  ██╗ ██████╗ ███████╗████████╗
       ██╔════╝ ██║  ██║██╔═══██╗██╔════╝╚══██╔══╝
       ██║  ███╗███████║██║   ██║███████╗   ██║
       ██║   ██║██╔══██║██║   ██║╚════██║   ██║
       ╚██████╔╝██║  ██║╚██████╔╝███████║   ██║
        ╚═════╝ ╚═╝  ╚═╝ ╚═════╝ ╚══════╝   ╚═╝

                 BACKEND
```

### Current Milestone

> **Authentication foundation complete.**

The backend is now ready for the next layer of Ghost Mode functionality.
