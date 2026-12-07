# CampusConnect

**Discover opportunities. Build your career.**

CampusConnect is a full-stack internship discovery and application platform for the Department of Computer Science and Engineering at RNS Institute of Technology, Bangalore. It supports three role-based workspaces — Student, Company and Administrator — and contributes to **SDG 8: Decent Work and Economic Growth**.

The application is built with Next.js App Router, TypeScript, Tailwind CSS, Lucide React, Drizzle ORM and PostgreSQL. Firebase Auth, Cloud Firestore, Firebase Storage and a scheduled server-side reminder workflow are supported for production. When Firebase is not configured, the app runs in a clearly labelled **persistent local demo mode** backed by PostgreSQL; it never pretends cloud authentication or cloud persistence is active.

---

## 1. What is implemented

- Polished responsive public landing page, About page, Contact form and internship catalogue
- Search combined with domain, skill, location, work mode, paid/unpaid, stipend, duration, eligibility and deadline filters
- Sorting, active filter chips, load-more, skeletons and empty states
- Full internship details, expired-listing handling, save/bookmark, report and application forms
- Student dashboard: overview, recommendations, stats, applications, saved/compare, messages, notifications, profile and settings
- Transparent rule-based recommendations using skill overlap, academic alignment, verification and deadline proximity
- Company dashboard: profile, post/edit/delete listings, approval status, applicants, resumes, status changes and messaging
- Admin dashboard: users, students, companies, listings, approvals, applications, reports, analytics and settings
- Server-side authorization, protected routes, duplicate application/save prevention, application ownership and conversation permissions
- Date-aware in-app deadline reminders through Vercel Cron, an admin action, or the optional Firebase scheduled function
- Verified badges, report investigation workflow and organization verification
- Resume upload to Firebase Storage when configured, otherwise a protected database-backed demo upload
- Real-time Firestore `onSnapshot` messaging when configured, with transparent 4-second polling in demo mode
- Firebase custom-claim admin bootstrap; public registration can never create an admin
- Toasts, validation, loading indicators, confirmation dialogs, accessible labels and mobile navigation

**Email delivery is intentionally not claimed.** In-app reminders work; automated email requires a separately configured provider and is not implemented as a fake success message.

---

## 2. Requirements

- Node.js 20+ (Node 22 recommended)
- npm
- PostgreSQL for local demo mode, or a Firebase project for production mode
- A Vercel account and GitHub account for deployment

---

## 3. Install and run locally

```bash
git clone <your-repository-url> campusconnect
cd campusconnect
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. `/api/health` verifies the demo database connection.

For demo mode, set `DATABASE_URL` in `.env.local`. The app creates its `records` table automatically at runtime. You can also apply it explicitly:

```bash
npx drizzle-kit push
```

Seed data is inserted once on the first request when `SEED_DEMO_DATA` is not `false`. An administrator can restore the original sample records from **Dashboard → Settings → Reset demo data**.

### Demo accounts

These credentials are shown on the sign-in page in demo mode. They are local-only and must not be used as production credentials.

| Role | Email | Password |
| --- | --- | --- |
| Student | `aarav@campusconnect.demo` | `Student@123` |
| Company | `talent@innovatech.demo` | `Company@123` |
| Admin | `admin@campusconnect.demo` | `Admin@12345` |

Override the demo admin with `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD`. Set `SESSION_SECRET` to a strong random value in any shared environment.

The student and company demo accounts are offered as quick-fill buttons on the sign-in page. Administrator credentials are never advertised by the public configuration endpoint. In a production deployment, demo mode does not seed an administrator unless `DEMO_ADMIN_PASSWORD` is explicitly configured; for a real deployment, use Firebase mode with a custom-claim administrator instead.

---

## 4. Environment variables

Copy `.env.example` to `.env.local` and fill the values. Never commit `.env`, `.env.local`, a service-account file or `FIREBASE_SERVICE_ACCOUNT_JSON`.

- `DATABASE_URL` — PostgreSQL connection for demo mode.
- `SESSION_SECRET` — HMAC key for signed HTTP-only session cookies.
- `SEED_DEMO_DATA` — `true` by default; `false` starts with an empty demo database.
- `DEMO_ADMIN_EMAIL` / `DEMO_ADMIN_PASSWORD` — local demo admin bootstrap only.
- `CRON_SECRET` — protects `/api/reminders/run`.
- `ADMIN_BOOTSTRAP_SECRET` — protects the trusted Firebase custom-claim endpoint.
- `NEXT_PUBLIC_FIREBASE_*` — Firebase web-app configuration; safe for the browser bundle.
- `FIREBASE_SERVICE_ACCOUNT_JSON` — **server-only** service-account JSON, as a single JSON value. Keep `\n` escapes inside `private_key`.
- `FIREBASE_STORAGE_BUCKET` — enables Firebase Storage resume uploads.
- `EMAIL_PROVIDER_API_KEY`, `EMAIL_FROM` — reserved for a future real email integration; currently unused.

Firebase mode activates only when the public web config **and** the server service account are configured. Otherwise the app uses local demo mode.

---

## 5. Firebase configuration

1. Create a Firebase project and register a **Web app**.
2. In **Build → Authentication → Sign-in method**, enable **Email/Password**.
3. Copy the web config values into the `NEXT_PUBLIC_FIREBASE_*` variables.
4. In **Project settings → Service accounts**, generate a private key. Put its complete JSON into `FIREBASE_SERVICE_ACCOUNT_JSON` as one environment variable. Do not add the JSON file to Git.
5. Create a **Cloud Firestore** database. Collections are created automatically when the Admin SDK writes the first document. The model uses:
   `users`, `companies`, `internships`, `applications`, `saved`, `reports`, `conversations`, `messages`, `notifications`, `uploads`, `resetTokens`, `contacts`, `meta`.
6. Create a **Firebase Storage** bucket and set `FIREBASE_STORAGE_BUCKET`. The upload route writes to `resumes/{studentUid}/{file}` and returns a time-limited signed URL.
7. Deploy rules and indexes with the Firebase CLI:

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

8. Optional Firebase-native scheduler:

```bash
cd functions
npm install
firebase deploy --only functions
```

The Vercel Cron route and the Cloud Function both create **in-app notifications only**. Choose the scheduler appropriate to your deployment; neither sends email without a configured provider.

### Firestore Security Rules

`firestore.rules` enforces authenticated access, profile ownership, immutable public roles, company ownership, application privacy, admin-only approvals, participant-only messaging, report privacy and deterministic duplicate-prevention IDs. Server actions apply a second independent authorization layer because Admin SDK operations bypass Firestore rules.

---

## 6. Administrator authorization

Public registration accepts only `student` or `company`. In Firebase mode an admin is created by first registering normally and then issuing a custom claim from a trusted environment:

```bash
FIREBASE_SERVICE_ACCOUNT_JSON='<service-account-json>' \
node scripts/set-admin-claim.mjs admin@example.com
```

Alternatively, call `POST /api/auth/bootstrap-admin` with the email in the JSON body and header `x-admin-bootstrap-secret: <ADMIN_BOOTSTRAP_SECRET>`. The user must sign in again to refresh the custom claim. `request.auth.token.admin` and `role: "admin"` are recognized by the server and Firestore rules.

---

## 7. Reminder scheduler

`vercel.json` schedules `/api/reminders/run` daily at 08:00 UTC. Vercel sends `Authorization: Bearer <CRON_SECRET>` when `CRON_SECRET` is configured. An administrator can also run the same check from **Settings → Platform operations**.

The workflow reads saved and applied internships, compares deadlines with each student's reminder window, deduplicates daily notifications and writes them to the notification centre. It never claims to send email.

---

## 8. Production build

```bash
npx next typegen
npm exec tsc -- --noEmit
npm run build
```

The app is compatible with `npm install && npm run build` on Vercel.

---

## 9. Push to GitHub

```bash
git init
git add .
git status              # confirm .env and service-account JSON are NOT staged
git commit -m "Initial CampusConnect platform"
git branch -M main
git remote add origin https://github.com/<username>/<repository>.git
git push -u origin main
```

`.gitignore` excludes local environment files, `.next`, `.vercel`, logs and service-account JSON files.

---

## 10. Deploy to Vercel

1. Sign in to [Vercel](https://vercel.com) and choose **Add New… → Project**.
2. Import the GitHub repository.
3. Leave the framework preset as **Next.js**; build command `npm run build`.
4. Add all production environment variables from `.env.example` in **Project Settings → Environment Variables**. Use a production `SESSION_SECRET`, `CRON_SECRET` and `ADMIN_BOOTSTRAP_SECRET`.
5. For Firebase mode, add the six `NEXT_PUBLIC_FIREBASE_*` values, `FIREBASE_SERVICE_ACCOUNT_JSON`, and `FIREBASE_STORAGE_BUCKET`.
6. For demo mode, supply a hosted `DATABASE_URL` (Vercel Postgres, Neon or another PostgreSQL provider). Set `SEED_DEMO_DATA=false` if you want an empty production database, then bootstrap an admin through the demo environment before disabling seeding.
7. Click **Deploy**. Vercel builds the Next.js app; **Firebase Hosting is not used**.
8. After deployment, verify `https://<project>.vercel.app/api/health`.

### Updating production

```bash
git add .
git commit -m "Update CampusConnect"
git push origin main
```

Vercel automatically rebuilds and deploys the connected branch.

---

## 11. Architecture notes

- `src/app` — public pages, dashboard routes and API route handlers
- `src/components` — reusable UI, marketing, discovery and dashboard components
- `src/components/dashboard` — role-specific dashboard sections
- `src/lib` — Firebase client config, store abstraction, actions, auth, state, seed, types, security and utilities
- `src/hooks` — state and messaging hooks
- `src/db` — Drizzle schema and PostgreSQL connection
- `src/lib/store.ts` — generic collection/document repository; uses PostgreSQL in demo mode and Firestore Admin SDK in Firebase mode
- `src/lib/actions.ts` — all validated, server-authorized write workflows
- `src/lib/state.ts` — read model filtered by session and role
- `firestore.rules`, `firestore.indexes.json`, `storage.rules` — Firebase security and indexing
- `functions/` — optional Firebase scheduled reminder function
- `scripts/` — trusted admin-claim bootstrap

Resume binaries in demo mode are stored in the database as base64 and served only by `/api/resume/[id]`, which checks application-level authorization. In Firebase mode the same route uses time-limited signed Storage URLs when a bucket is configured.

---

## 12. SDG 8

CampusConnect improves equitable access to verified early-career opportunities, reduces information asymmetry and helps students make informed decisions about decent, productive work. Built as a student-focused platform for RNSIT CSE, Bangalore.
