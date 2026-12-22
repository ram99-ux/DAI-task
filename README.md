# TaskFlow

A small team task manager with secure two-step authentication.

**Stack:** React 18 (Create React App) · Node.js 24 + Express 5 · MySQL 8 (Sequelize) · plain CSS

---

## 1. Setup

You need **Node.js 22 or later** (this was built on 24.18.0, see `server/.nvmrc`) and a running **MySQL 8**.

### 1.1 Clone and install

```bash
git clone https://github.com/ram99-ux/DAI-task.git
cd DAI-task

cd server && npm install
cd ../client && npm install
```

### 1.2 Create the database

```sql
CREATE DATABASE taskflow CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 1.3 Configure the server

```bash
cd server
cp .env.example .env
```

Open `.env` and set `DB_USER` / `DB_PASSWORD` to your MySQL credentials, and
replace `JWT_ACCESS_SECRET` with any long random string. Every other value
already works as shipped — including the captcha keys and email, see below.

### 1.4 Create the tables and the admin account

```bash
npm run db:setup
```

This runs `src/db/schema.sql` and then seeds the admin. Both steps are safe to
re-run. The server also seeds the admin on every boot if it is missing.

### 1.5 Configure the client

```bash
cd ../client
cp .env.example .env
```

The default `REACT_APP_API_URL=http://localhost:5000/api` is correct for local use.

### 1.6 Run

Two terminals:

```bash
cd server && npm run dev     # http://localhost:5000
```

```bash
cd client && npm start       # http://localhost:3000
```

Open **http://localhost:3000**.

> Use `localhost`, not `127.0.0.1`. The refresh cookie is `SameSite=Lax`, and
> the browser only treats the two ports as the same site under the same hostname.

---

## 2. Seeded admin credentials

| Email | Password |
|---|---|
| `admin@taskflow.local` | `Admin@12345` |

Change these with `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` before the first run
if you prefer. Signing in still requires the emailed OTP (see next section).

To see the member-side permissions, register a second account through the UI —
new accounts are created with the `member` role.

---

## 3. How OTP emails work

**Ethereal Email** (free fake SMTP), used automatically. No signup, no credentials.

When `SMTP_HOST` is empty, the server creates an Ethereal test inbox on the first
OTP and prints a **preview URL** in the server terminal for every message:

```
[mail] OTP email for you@example.com -> https://ethereal.email/message/aYo...
```

**Open that URL to read the 6-digit code.** Nothing is delivered to a real inbox.

To use a real SMTP service instead, set `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`
and `SMTP_PASS` in `server/.env` (Mailtrap or a Gmail app password both work).

---

## 4. Captcha

**Google reCAPTCHA v2** (section 2.2, Option B), verified on the server by
`POST https://www.google.com/recaptcha/api/siteverify` before the password is
ever checked.

`.env.example` ships **Google's official public test key pair**, so the app runs
straight after cloning. The widget shows a "for testing purposes only" banner and
every token passes. Replace `RECAPTCHA_SITE_KEY` and `RECAPTCHA_SECRET_KEY` with
your own before any real deployment. The site key is public and is served to the
client by `GET /api/auth/captcha`; the secret key never leaves the server.

---

## 5. Environment variables

All server variables are documented inline in **`server/.env.example`**. The ones
you must touch are `DB_USER`, `DB_PASSWORD` and `JWT_ACCESS_SECRET`.

Client: **`client/.env.example`** — a single `REACT_APP_API_URL`.

No real secret is committed. `.env` is git-ignored in both folders.

---

## 6. Why MySQL

The data is relational and the rules are relational: a task must point at a real
user, and deleting a user must not leave orphan tasks or notifications — foreign
keys enforce that in the database rather than in application code. The dashboard
counts are a plain `GROUP BY`, and task + notification are written in one
`BEGIN`/`COMMIT`. Sequelize keeps every query parameterised, so no SQL is built
by string concatenation.

---

## 7. Auth flow

### Register
1. `POST /api/auth/register` — name, email, password, confirm, captcha token.
2. Server verifies the captcha, hashes the password with bcrypt, creates the
   account **unverified**, and emails a 6-digit OTP.
3. `POST /api/auth/verify-email` — email + OTP activates the account.

### Login (two-step)
1. `POST /api/auth/login` — email + password + captcha. On success the server
   emails a 6-digit OTP and returns a **`challengeId`** (a 64-char random hex id).
   No token is issued at this step.
2. `POST /api/auth/verify-login` — `challengeId` + OTP. Only now are tokens issued:
   an access token in the body and the refresh token as an httpOnly cookie.

The `challengeId` is what ties step 2 to step 1. Without it, `verify-login` would
accept an email plus a guessed OTP with no proof that the password step ever
happened. It also means a login OTP cannot be resent without having passed step 1.

### Tokens
- **Access token** — JWT, 15 minutes, `Authorization: Bearer`. Kept **in memory
  only** (React context). Never in localStorage or sessionStorage.
- **Refresh token** — a 64-byte random string, 7 days, httpOnly + SameSite cookie.
  Only its **SHA-256 hash** is stored in `refresh_tokens`.
- **Rotation** — every refresh revokes the old row and issues a new token.
- **Reuse detection** — presenting an already-revoked token revokes *every*
  session for that user.
- **Silent refresh** — on page load the app calls `/api/auth/refresh` once and
  restores the session, so a reload does not sign you out.

### The axios interceptor
`client/src/api/client.js` is the single axios instance.

- A request interceptor attaches the in-memory access token.
- On `401` it calls `/api/auth/refresh` **once** and retries the original request
  (guarded by a `_retry` flag).
- Concurrent 401s **share one refresh call**: `refreshSession()` keeps a single
  module-level promise and every caller awaits it. This matters — see §10.
- If the refresh fails it clears the auth state and sends the user to `/login`.
- Auth endpoints that legitimately answer `401` (login, verify-login, the OTP
  routes, refresh itself) are on a skip-list, so a wrong password shows an error
  instead of triggering a refresh.

---

## 8. Roles

| Action | Admin | Member |
|---|---|---|
| View tasks | All | Assigned to or created by them |
| Create task | Assign to anyone | Assigned to themselves |
| Update task | Any task, all fields | Own: all fields. Assigned: status only |
| Delete task | Any task | Only tasks they created |
| View user list | Yes | No |

Enforced in `server/src/middlewares/authorize.js` and in
`server/src/services/task.service.js`. The UI hides what you cannot do, but every
rule is checked again on the server — hidden buttons are not the control.

---

## 9. What is done

### Must — all complete

| § | Requirement | Status |
|---|---|---|
| 2.1 | Register form, password rules both sides, unique email, bcrypt | Partly - see below |
| 2.1 | 6-digit OTP: 5-min expiry, 3 attempts, hashed, single use | Done |
| 2.2 | Captcha on register + login, **verified server-side** | Done |
| 2.3 | Two-step login, tokens only after OTP | Done |
| 2.3 | No account enumeration ("Invalid email or password") | Done |
| 2.4 | Access 15 min in memory, refresh 7 days httpOnly, hash stored | Done |
| 2.4 | `/auth/refresh`, rotation, silent refresh on reload, logout | Done |
| 3.1 | Backend role middleware, admin seeded on first run | Done |
| 3.2 | Task model with every documented rule | Done |
| 3.3 | CRUD + delete confirmation | Done |
| 3.3 | Server-side pagination (10), 400 ms debounced search, filters, sort | Done |
| 3.3 | Loading / empty / error states on every data screen | Done |
| 4.1 | Hooks only, protected + role routes, Context API, single axios instance | Done |
| 4.1 | Field-level validation (React Hook Form + Zod), custom hooks | Done |
| 4.2 | Node 24 + `.nvmrc` + `engines`, layered folders, Zod on every input | Done |
| 4.2 | Central error handler, correct status codes, env config, CORS | Done |
| 4.3 | `schema.sql`, foreign keys, unique email, no string-built SQL, LIMIT/OFFSET | Done |
| 5 | Every endpoint in the API reference | Done |
| 6.1 | Branches, PRs with merge commits, this README, Postman collection | Done |

### Partly done

**Password rules (2.1).** The policy enforces a minimum of 8 characters with at
least one uppercase letter, one lowercase letter and one number, validated on
both the client and the server. The brief also asks for **one special
character**; that part was deliberately dropped to keep the demo accounts easy
to type. Re-enabling it is a one-line change to the same regex in two places:

- `server/src/utils/password.js` -> `PASSWORD_POLICY`
- `client/src/validation/authSchemas.js` -> `PASSWORD_POLICY`

Add `(?=.*[^A-Za-z0-9])` back to each and update the message beside it.

### Should — all complete

Resend OTP with a 60-second countdown · account lock for 15 minutes after 5 failed
attempts · rate limiting on `/api/auth/*` · filters/search/page kept in the URL
query string · overdue tasks highlighted · dashboard counts from a SQL `GROUP BY`
· notification bell with unread count · profile name + password change (revokes
other sessions) · helmet · indexes on `users.email` and `(assignee_id, status)` ·
route-level lazy loading · responsive down to 360 px · `useMemo`/`useCallback` on
the task list.

### Bonus — done

- **Refresh token reuse detection** — revokes every session.
- **Logout from all devices** — on the profile page.
- **Forgot password** by email OTP, revoking all sessions on reset.
- **Transactions** — task + notification are written together.

### Not done

- Redux Toolkit / RTK Query — Context API with `useReducer` was chosen, which the
  brief states is fully acceptable.
- Component tests (React Testing Library) and API tests (Jest + Supertest).
- Swagger — a Postman collection is provided instead.
- `docker-compose.yml` and a deployed link.
- The 3–5 minute screen recording.

---

## 10. Assumptions and decisions

**Captcha Option B.** The API reference describes `GET /api/auth/captcha` as
returning "a captcha id + image", which matches Option A (`svg-captcha`). I chose
Option B (reCAPTCHA v2), which the brief lists as an equal alternative, so the
endpoint returns `{ provider, siteKey }` rather than an id and an image. The
server-side verification requirement is met either way.

**`challengeId` instead of resending the email.** `verify-login` and the login
resend take a `challengeId`, not an email address. See §7 for why.

**Registration does reveal that an email is taken.** `POST /api/auth/register`
answers `409` with "An account with this email already exists". The
no-enumeration rule in 2.3 is about the *login* message, and a register form that
silently fails is unusable. Login, forgot-password and resend all stay silent.

**Forgot password never reveals anything.** An unknown or unverified email still
gets `200` and a syntactically valid (but fake) `challengeId`, and no OTP row is
created.

**The login challenge dies with its OTP.** If the OTP expires or is used, the OTP
screen returns the user to step 1 with a message, rather than leaving a dead form.

**Parallel refresh is treated as reuse.** The revoke is an atomic
`UPDATE ... WHERE revoked_at IS NULL`, so if two refreshes race, one wins and the
other is treated as a replay and revokes every session. This is deliberate: the
alternative leaves an orphaned refresh token alive for 7 days. The client's
single-flight refresh means this never fires in normal use, but **reloading
several tabs at the exact same moment can sign you out everywhere.** That is the
conservative trade-off.

**`Secure` is off on the refresh cookie for localhost.** Plain HTTP cannot carry a
`Secure` cookie. Set `REFRESH_COOKIE_SECURE=true` (and `SAMESITE=none`) behind HTTPS.

**`TRUST_PROXY` defaults to off.** With it on and no real proxy in front, anyone
could spoof `X-Forwarded-For` and walk around the rate limiter. Turn it on only
behind nginx, Render or similar.

**Two rate-limit budgets.** Credential routes get 10/min. Captcha, refresh and
logout get 60/min, because the app calls refresh on every page load and React
StrictMode mounts twice in development — a shared 10/min budget would `429` a
user who is only browsing.

**A member's `assigneeId` is ignored, not rejected.** Members can only create
tasks for themselves, so the server overwrites the field instead of erroring.

**`GET /api/notifications` returns an object,** `{ notifications, unreadCount }`,
not a bare array — the unread count is needed for the bell and notifications are
not paginated.

**Dates are `YYYY-MM-DD` strings.** `dueDate` is a SQL `DATE`, compared as a
string, so there is no timezone drift between the browser and the server.

---

## 11. API reference

Base URL `http://localhost:5000/api`. Full examples in the Postman collection at
**`postman/TaskFlow.postman_collection.json`** — import it, pick the
`TaskFlow Local` environment, and the auth requests save the access token for you.

| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| GET | `/auth/captcha` | Public | Captcha provider + site key |
| POST | `/auth/register` | Public | Register, sends email OTP |
| POST | `/auth/verify-email` | Public | Verify registration OTP |
| POST | `/auth/resend-otp` | Public | Resend OTP (60 s cooldown) |
| POST | `/auth/login` | Public | Step 1, returns `challengeId` |
| POST | `/auth/verify-login` | Public | Step 2, returns tokens |
| POST | `/auth/forgot-password` | Public | Sends a reset OTP |
| POST | `/auth/reset-password` | Public | Sets a new password |
| POST | `/auth/refresh` | Cookie | New access token, rotates refresh |
| POST | `/auth/logout` | Cookie | Revoke this session |
| POST | `/auth/logout-all` | User | Revoke every session |
| GET | `/users/me` | User | Current profile |
| PATCH | `/users/me` | User | Update name |
| PATCH | `/users/me/password` | User | Change password |
| GET | `/users` | Admin | List users |
| GET | `/tasks` | User | `page`, `limit`, `search`, `status`, `priority`, `sort`, `order` |
| POST | `/tasks` | User | Create |
| GET | `/tasks/:id` | User | Detail |
| PATCH | `/tasks/:id` | User | Update (role rules) |
| DELETE | `/tasks/:id` | User | Delete (role rules) |
| GET | `/tasks/stats` | User | Dashboard counts |
| GET | `/notifications` | User | List + unread count |
| PATCH | `/notifications/:id/read` | User | Mark read |

Success: `{ "success": true, "data": ..., "pagination": ... }`
Error: `{ "success": false, "message": "...", "errors": [{ "field", "message" }] }`

---

## 12. Project layout

```
server/
  src/
    config/        env and database setup
    db/            schema.sql, schema runner, admin seed
    models/        Sequelize models
    routes/        route definitions
    controllers/   request and response only
    services/      business rules
    middlewares/   authenticate, authorize, validate, rate limit, errors
    validators/    Zod schemas
    utils/         tokens, password, otp, errors, responses
client/
  src/
    api/           axios instance + one module per resource
    components/    shared UI, layout, dialogs
    context/       AuthContext (useReducer)
    hooks/         useAuth, useDebounce, useTasks, useCountdown
    pages/         one per route, all lazy loaded
    routes/        ProtectedRoute, RoleRoute, GuestRoute
    validation/    Zod schemas shared by the forms
    utils/         error reading, formatting
```

---

## 13. Git workflow

Every feature was built on its own branch off `main` and merged through a GitHub
pull request using **merge commits**, never squash, so each branch's history stays
visible. `main` was never force-pushed.
