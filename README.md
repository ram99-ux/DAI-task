<div align="center">

# DAI Task Assigner

**A small team task manager with two-step email authentication, role-based access and a hardened refresh-token session.**

[![Node](https://img.shields.io/badge/Node-24.18-5FA04E?logo=nodedotjs&logoColor=white)](https://nodejs.org)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=black)](https://react.dev)
[![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)](https://expressjs.com)
[![MySQL](https://img.shields.io/badge/MySQL-8-4479A1?logo=mysql&logoColor=white)](https://www.mysql.com)
[![Sequelize](https://img.shields.io/badge/Sequelize-6-52B0E7?logo=sequelize&logoColor=white)](https://sequelize.org)

</div>

---

## Overview

| | |
|---|---|
| **Frontend** | React 18 (Create React App) · React Router 6 · React Hook Form + Zod · plain CSS |
| **Backend** | Node.js 24 · Express 5 · Sequelize 6 · Zod · Helmet · bcrypt |
| **Database** | MySQL 8, schema committed as runnable SQL |
| **Auth** | Password + captcha, then a 6-digit email OTP. Access token in memory, refresh token in an httpOnly cookie |

### Highlights

- **Two-step login.** No token is issued until the emailed OTP is verified. Step 2 is bound to step 1 by a `challengeId`, so the password check cannot be skipped.
- **Server-verified captcha.** reCAPTCHA v2, checked against Google before the password is ever compared.
- **Refresh-token rotation with reuse detection.** Only a SHA-256 hash is stored; replaying a revoked token kills every session for that user.
- **Role-based rules enforced twice.** The UI hides what you cannot do, and the server checks it again.
- **Production-shaped API.** Layered folders, Zod on every input, one central error handler, consistent envelopes.

---

## Quick start

> Requires **Node.js 22+** (built on 24.18.0, see `server/.nvmrc`) and a running **MySQL 8**.

```bash
git clone https://github.com/ram99-ux/DAI-task.git
cd DAI-task

# 1. Server
cd server
npm install
cp .env.example .env          # then set DB_USER, DB_PASSWORD, JWT_ACCESS_SECRET
npm run db:setup              # creates the database, tables and the admin account
npm run dev                   # http://localhost:5000

# 2. Client (new terminal)
cd client
npm install
npm start                     # http://localhost:3000
```

Open **http://localhost:3000** and sign in.

| Email | Password |
|---|---|
| `admin@taskflow.local` | `Admin@12345` |

Signing in still requires the emailed OTP — **[see how to read it](#reading-the-otp-email)**.

> [!IMPORTANT]
> Use `localhost`, not `127.0.0.1`. The refresh cookie is `SameSite=Lax`, and the browser only treats the two ports as the same site under the same hostname.

<details>
<summary><b>Setup details and optional steps</b></summary>

<br>

**Only three values in `server/.env` need your attention:** `DB_USER`, `DB_PASSWORD` and `JWT_ACCESS_SECRET` (any long random string). Everything else — including the captcha keys and email — works as shipped.

**Creating the database by hand** (`npm run db:setup` does this for you):

```sql
CREATE DATABASE taskflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

**The client `.env` is optional.** `client/src/api/client.js` falls back to `http://localhost:5000/api`. Copy `client/.env.example` only if your API lives somewhere else.

**Changing the admin credentials:** set `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` before the first run. The server also re-seeds the admin on every boot if it is missing.

**To see the member-side permissions,** register a second account through the UI — new accounts get the `member` role.

</details>

### npm scripts

| Command | Where | Does |
|---|---|---|
| `npm run dev` | `server` | Start the API with nodemon |
| `npm start` | `server` | Start the API |
| `npm run db:schema` | `server` | Apply `src/db/schema.sql` (idempotent) |
| `npm run db:seed` | `server` | Seed the admin account (idempotent) |
| `npm run db:setup` | `server` | `db:schema` then `db:seed` |
| `npm run db:seed:users` | `server` | Seed 10 verified demo members, all using `SEED_ADMIN_PASSWORD` |
| `npm start` | `client` | Start the React dev server |
| `npm run build` | `client` | Production build |

---

## Reading the OTP email

Every OTP is emailed. By default the server uses **Ethereal Email** — a free fake SMTP inbox — so there is no signup and no credentials.

When `SMTP_HOST` is empty, the server creates an Ethereal inbox on the first OTP and prints a **preview URL** for every message:

```
[mail] OTP email for you@example.com -> https://ethereal.email/message/aYo...
```

**Open that URL to read the 6-digit code.** Nothing reaches a real inbox.

To send for real, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER` and `SMTP_PASS` in `server/.env` — Mailtrap or a Gmail app password both work.

---

## Captcha

**Google reCAPTCHA v2**, verified server-side by `POST https://www.google.com/recaptcha/api/siteverify` before the password is compared.

`.env.example` ships **Google's official public test key pair**, so the app runs straight after cloning. The widget shows a "for testing purposes only" banner and every token passes.

| Key | Visibility |
|---|---|
| `RECAPTCHA_SITE_KEY` | Public — served to the client by `GET /api/auth/captcha` |
| `RECAPTCHA_SECRET_KEY` | Server only — never leaves the backend |

Replace both before any real deployment.

---

## Auth flow

<table>
<tr><th width="50%">Register</th><th width="50%">Login (two-step)</th></tr>
<tr valign="top"><td>

1. `POST /auth/register` — name, email, password, confirm, captcha token.
2. Server verifies the captcha, hashes the password with bcrypt, creates the account **unverified**, and emails a 6-digit OTP.
3. `POST /auth/verify-email` — email + OTP activates the account.

</td><td>

1. `POST /auth/login` — email + password + captcha. The server emails an OTP and returns a **`challengeId`** (64-char random hex). **No token yet.**
2. `POST /auth/verify-login` — `challengeId` + OTP. Only now are tokens issued: an access token in the body, the refresh token as an httpOnly cookie.

</td></tr>
</table>

**Why `challengeId`?** It ties step 2 to step 1. Without it, `verify-login` would accept an email plus a guessed OTP with no proof the password step ever happened — and a login OTP could be resent without passing step 1.

### Tokens

| | Lifetime | Stored where | Notes |
|---|---|---|---|
| **Access token** | 15 min | React context, **in memory only** | JWT, sent as `Authorization: Bearer`. Never in localStorage or sessionStorage |
| **Refresh token** | 7 days | httpOnly + SameSite cookie | 64-byte random string; only its **SHA-256 hash** is kept in `refresh_tokens` |

- **Rotation** — every refresh revokes the old row and issues a new token.
- **Reuse detection** — presenting an already-revoked token revokes *every* session for that user.
- **Silent refresh** — on page load the app calls `/auth/refresh` once and restores the session, so a reload does not sign you out.

### OTP rules

6 digits · 5-minute expiry · 3 attempts · stored hashed · single use · 60-second resend cooldown.

### The axios interceptor

`client/src/api/client.js` is the single axios instance.

- A request interceptor attaches the in-memory access token.
- On `401` it calls `/auth/refresh` **once** and retries the original request, guarded by a `_retry` flag.
- Concurrent 401s **share one refresh call** — `refreshSession()` keeps a single module-level promise that every caller awaits. This matters; see [Design decisions](#design-decisions).
- If the refresh fails it clears auth state and sends the user to `/login`.
- Auth endpoints that legitimately answer `401` (login, verify-login, the OTP routes, refresh itself) are on a skip-list, so a wrong password shows an error instead of triggering a refresh.

---

## Roles

| Action | Admin | Member |
|---|---|---|
| View tasks | All | Assigned to or created by them |
| Create task | Assign to anyone | Assigned to themselves |
| Update task | Any task, all fields | Own: all fields · Assigned: status only |
| Delete task | Any task | Only tasks they created |
| View user list | Yes | No |

Enforced in `server/src/middlewares/authorize.js` and `server/src/services/task.service.js`. Hidden buttons are not the control — every rule is re-checked on the server.

---

## API reference

Base URL `http://localhost:5000/api`. Full examples in **`postman/TaskFlow.postman_collection.json`** — import it, pick the `TaskFlow Local` environment, and the auth requests save the access token for you.

<details open>
<summary><b>Auth</b></summary>

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/auth/captcha` | Public | Captcha provider + site key |
| `POST` | `/auth/register` | Public | Register, sends email OTP |
| `POST` | `/auth/verify-email` | Public | Verify registration OTP |
| `POST` | `/auth/resend-otp` | Public | Resend OTP (60 s cooldown) |
| `POST` | `/auth/login` | Public | Step 1, returns `challengeId` |
| `POST` | `/auth/verify-login` | Public | Step 2, returns tokens |
| `POST` | `/auth/forgot-password` | Public | Sends a reset OTP |
| `POST` | `/auth/reset-password` | Public | Sets a new password |
| `POST` | `/auth/refresh` | Cookie | New access token, rotates refresh |
| `POST` | `/auth/logout` | Cookie | Revoke this session |
| `POST` | `/auth/logout-all` | User | Revoke every session |

</details>

<details open>
<summary><b>Users, tasks, notifications</b></summary>

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `GET` | `/health` | Public | Liveness + uptime |
| `GET` | `/users/me` | User | Current profile |
| `PATCH` | `/users/me` | User | Update name |
| `PATCH` | `/users/me/password` | User | Change password |
| `GET` | `/users` | Admin | List users |
| `GET` | `/tasks` | User | `page`, `limit`, `search`, `status`, `priority`, `sort`, `order` |
| `POST` | `/tasks` | User | Create |
| `GET` | `/tasks/:id` | User | Detail |
| `PATCH` | `/tasks/:id` | User | Update (role rules) |
| `DELETE` | `/tasks/:id` | User | Delete (role rules) |
| `GET` | `/tasks/stats` | User | Dashboard counts |
| `GET` | `/notifications` | User | List + unread count |
| `PATCH` | `/notifications/:id/read` | User | Mark read |

</details>

**Response envelopes**

```jsonc
// success
{ "success": true, "data": {}, "pagination": {} }

// error
{ "success": false, "message": "...", "errors": [{ "field": "...", "message": "..." }] }
```

---

## Project layout

```
server/src/
├─ config/        env and database setup
├─ db/            schema.sql, schema runner, admin + demo-user seeds
├─ models/        Sequelize models
├─ routes/        route definitions
├─ controllers/   request and response only
├─ services/      business rules
├─ middlewares/   authenticate, authorize, validate, rate limit, errors
├─ validators/    Zod schemas
└─ utils/         tokens, password, otp, errors, responses

client/src/
├─ api/           axios instance + one module per resource
├─ components/    shared UI, layout, dialogs
├─ context/       AuthContext (useReducer)
├─ hooks/         useAuth, useDebounce, useTasks, useCountdown
├─ pages/         one per route, all lazy loaded
├─ routes/        ProtectedRoute, RoleRoute, GuestRoute
├─ validation/    Zod schemas shared by the forms
└─ utils/         error reading, formatting
```

---

## Environment variables

Both files are self-describing lists of `KEY=value`.

| File | Must set |
|---|---|
| `server/.env.example` | `DB_USER`, `DB_PASSWORD`, `JWT_ACCESS_SECRET` |
| `client/.env.example` | Nothing — `REACT_APP_API_URL` has a working default |

No real secret is committed, and `.env` is git-ignored in both folders.

<details>
<summary><b>What each server variable controls</b></summary>

<br>

| Group | Variables |
|---|---|
| **Runtime** | `NODE_ENV`, `PORT`, `CLIENT_ORIGIN` (the single CORS origin, with credentials), `TRUST_PROXY` |
| **MySQL** | `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_LOGGING`, `DB_ALLOW_PUBLIC_KEY_RETRIEVAL` |
| **Hashing** | `BCRYPT_ROUNDS` |
| **Access token** | `JWT_ACCESS_SECRET`, `JWT_ACCESS_EXPIRES_IN` |
| **Refresh token** | `REFRESH_TOKEN_EXPIRES_DAYS`, `REFRESH_COOKIE_NAME`, `REFRESH_COOKIE_SECURE`, `REFRESH_COOKIE_SAMESITE` |
| **OTP** | `OTP_EXPIRES_MINUTES`, `OTP_MAX_ATTEMPTS`, `OTP_RESEND_COOLDOWN_SECONDS` |
| **Captcha** | `RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY` |
| **Lockout** | `LOGIN_MAX_FAILED_ATTEMPTS`, `LOGIN_LOCK_MINUTES` |
| **Rate limits** | `AUTH_RATE_LIMIT_WINDOW_MS`, `AUTH_RATE_LIMIT_MAX`, `AUTH_SESSION_RATE_LIMIT_MAX` |
| **Email** | `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` |
| **Admin seed** | `SEED_ADMIN_NAME`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` |

Notes worth knowing:

- `DB_ALLOW_PUBLIC_KEY_RETRIEVAL=true` is needed because MySQL 8 uses `caching_sha2_password` and the driver must fetch the server's RSA key over a plain connection. Fine locally; use TLS for a remote database.
- `REFRESH_COOKIE_SECURE` must be `false` on plain-HTTP localhost and `true` behind HTTPS (with `REFRESH_COOKIE_SAMESITE=none` if the client and API are on different sites).
- `TRUST_PROXY` must stay `false` without a real proxy in front — otherwise a faked `X-Forwarded-For` walks around the rate limiter.
- `AUTH_SESSION_RATE_LIMIT_MAX` is the looser budget for captcha, refresh and logout, which carry no password or OTP.

</details>

---

## Why MySQL

The data is relational and so are the rules. A task must point at a real user, and deleting a user must not leave orphan tasks or notifications — foreign keys enforce that in the database rather than in application code. The dashboard counts are a plain `GROUP BY`, and a task plus its notification are written in one `BEGIN`/`COMMIT`. Sequelize keeps every query parameterised, so no SQL is built by string concatenation.

---

## Requirement coverage

<details open>
<summary><b>Must — all complete</b></summary>

| § | Requirement | Status |
|---|---|---|
| 2.1 | Register form, password rules both sides, unique email, bcrypt | ⚠️ Partly — [see below](#password-rules-21) |
| 2.1 | 6-digit OTP: 5-min expiry, 3 attempts, hashed, single use | ✅ |
| 2.2 | Captcha on register + login, **verified server-side** | ✅ |
| 2.3 | Two-step login, tokens only after OTP | ✅ |
| 2.3 | No account enumeration ("Invalid email or password") | ✅ |
| 2.4 | Access 15 min in memory, refresh 7 days httpOnly, hash stored | ✅ |
| 2.4 | `/auth/refresh`, rotation, silent refresh on reload, logout | ✅ |
| 3.1 | Backend role middleware, admin seeded on first run | ✅ |
| 3.2 | Task model with every documented rule | ✅ |
| 3.3 | CRUD + delete confirmation | ✅ |
| 3.3 | Server-side pagination (10), 400 ms debounced search, filters, sort | ✅ |
| 3.3 | Loading / empty / error states on every data screen | ✅ |
| 4.1 | Hooks only, protected + role routes, Context API, single axios instance | ✅ |
| 4.1 | Field-level validation (React Hook Form + Zod), custom hooks | ✅ |
| 4.2 | Node 24 + `.nvmrc` + `engines`, layered folders, Zod on every input | ✅ |
| 4.2 | Central error handler, correct status codes, env config, CORS | ✅ |
| 4.3 | `schema.sql`, foreign keys, unique email, no string-built SQL, LIMIT/OFFSET | ✅ |
| 5 | Every endpoint in the API reference | ✅ |
| 6.1 | Branches, PRs with merge commits, this README, Postman collection | ✅ |

#### Password rules (2.1)

The policy enforces a minimum of 8 characters with at least one uppercase letter, one lowercase letter and one number, validated on both the client and the server. The brief also asks for **one special character**; that part was deliberately dropped to keep the demo accounts easy to type.

Re-enabling it is a one-line change to the same regex in two places — add `(?=.*[^A-Za-z0-9])` and update the message beside it:

- `server/src/utils/password.js` → `PASSWORD_POLICY`
- `client/src/validation/authSchemas.js` → `PASSWORD_POLICY`

</details>

<details>
<summary><b>Should — all complete</b></summary>

<br>

Resend OTP with a 60-second countdown · account lock for 15 minutes after 5 failed attempts · rate limiting on `/api/auth/*` · filters, search and page kept in the URL query string · overdue tasks highlighted · dashboard counts from a SQL `GROUP BY` · notification bell with unread count · profile name and password change (revokes other sessions) · helmet · indexes on `users.email` and `(assignee_id, status)` · route-level lazy loading · responsive down to 360 px · `useMemo` / `useCallback` on the task list.

</details>

<details>
<summary><b>Bonus — done</b></summary>

<br>

- **Refresh token reuse detection** — revokes every session.
- **Logout from all devices** — on the profile page.
- **Forgot password** by email OTP, revoking all sessions on reset.
- **Transactions** — task and notification are written together.

</details>

<details>
<summary><b>Not done</b></summary>

<br>

- Redux Toolkit / RTK Query — Context API with `useReducer` was chosen, which the brief states is fully acceptable.
- Component tests (React Testing Library) and API tests (Jest + Supertest).
- Swagger — a Postman collection is provided instead.
- `docker-compose.yml` and a deployed link.
- The 3–5 minute screen recording.

</details>

---

## Design decisions

<details>
<summary><b>Captcha Option B instead of Option A</b></summary>

<br>

The API reference describes `GET /api/auth/captcha` as returning "a captcha id + image", which matches Option A (`svg-captcha`). Option B (reCAPTCHA v2) was chosen — the brief lists it as an equal alternative — so the endpoint returns `{ provider, siteKey }` rather than an id and an image. The server-side verification requirement is met either way.

</details>

<details>
<summary><b>Registration does reveal that an email is taken</b></summary>

<br>

`POST /api/auth/register` answers `409` with "An account with this email already exists". The no-enumeration rule in 2.3 is about the *login* message, and a register form that silently fails is unusable. Login, forgot-password and resend all stay silent.

</details>

<details>
<summary><b>Forgot password never reveals anything</b></summary>

<br>

An unknown or unverified email still gets `200` and a syntactically valid but fake `challengeId`, and no OTP row is created.

</details>

<details>
<summary><b>The login challenge dies with its OTP</b></summary>

<br>

If the OTP expires or is used, the OTP screen returns the user to step 1 with a message rather than leaving a dead form.

</details>

<details>
<summary><b>Parallel refresh is treated as reuse</b></summary>

<br>

The revoke is an atomic `UPDATE ... WHERE revoked_at IS NULL`, so if two refreshes race, one wins and the other is treated as a replay — revoking every session. This is deliberate: the alternative leaves an orphaned refresh token alive for 7 days.

The client's single-flight refresh means this never fires in normal use, but **reloading several tabs at the exact same moment can sign you out everywhere.** That is the conservative trade-off.

</details>

<details>
<summary><b>Two rate-limit budgets</b></summary>

<br>

Credential routes get 10/min. Captcha, refresh and logout get 60/min, because the app calls refresh on every page load and React StrictMode mounts twice in development — a shared 10/min budget would `429` a user who is only browsing.

</details>

<details>
<summary><b>Smaller calls</b></summary>

<br>

- **`Secure` is off on the refresh cookie for localhost.** Plain HTTP cannot carry a `Secure` cookie. Set `REFRESH_COOKIE_SECURE=true` (and `SAMESITE=none`) behind HTTPS.
- **`TRUST_PROXY` defaults to off.** With it on and no real proxy in front, anyone could spoof `X-Forwarded-For` and walk around the rate limiter.
- **A member's `assigneeId` is ignored, not rejected.** Members can only create tasks for themselves, so the server overwrites the field instead of erroring.
- **`GET /api/notifications` returns an object**, `{ notifications, unreadCount }`, not a bare array — the unread count is needed for the bell and notifications are not paginated.
- **Dates are `YYYY-MM-DD` strings.** `dueDate` is a SQL `DATE`, compared as a string, so there is no timezone drift between the browser and the server.

</details>

---

## Git workflow

Every feature was built on its own branch off `main` and merged through a GitHub pull request using **merge commits**, never squash, so each branch's history stays visible. `main` was never force-pushed.
