# BillFlow Pro — Frontend UI & Architecture Guide

Multi-tenant SaaS Billing and Business Management application built for Indian SMBs with **React**, **TypeScript**, and **Tailwind CSS** (ready for future **Python FastAPI + PostgreSQL** integration).

## Tech Stack

- **Frontend:** React 19, TypeScript, React Router v7
- **Styling:** Tailwind CSS v3.4 (`Inter`, dark navy sidebar `#0f172a`, indigo/purple primary `#4f46e5`)
- **Charts & Icons:** Recharts, Lucide React
- **State (UI phase):** React Context (`src/context/AppContext.tsx`) with `localStorage` persistence for mock auth/subscription state

## Quick Start

```bash
npm install
npm run dev      # Start Vite dev server
npm run build    # Type-check (tsc) and build production bundle
```

## Roles & Access Control

Centralized guards live in `src/components/auth/RoleRouteGuard.tsx`:

- **Super Admin (`platform_admin`)** — Accesses `/admin/*` only. Signs in via `/login` or `/admin/login`, completes mock 2FA at `/admin/mfa` (alias `/mfa-verification`), then lands on `/admin/dashboard`. Not affected by owner subscription checks.
- **Business Owner (`business_owner`)** — Accesses owner routes only (`/`, `/billing`, `/invoices`, etc., plus `/business/*` aliases). Redirects to `/subscription/required` when trial/plan is expired, or `/subscription/suspended` when suspended.
- **Business Staff** — Roles managed in `/staff` (`Manager`, `Cashier`, `Inventory Staff`, `Accountant`).

## Route Structure

### Public & Auth
- `/login` — Unified Login (Email/Mobile, Password, Show/Hide, Remember Me, Forgot Password, Start 14-Day Free Trial, Contact Support)
- `/register` — Business Owner Registration
- `/verify-email` — Email Verification (resend timer, change email)
- `/verify-phone` (alias `/verify-mobile`) — 6-digit Mobile OTP Verification
- `/onboarding` (alias `/business-onboarding`) — 4-step Business Onboarding + Trial Activation Welcome Screen
- `/forgot-password` → `/reset-password` — Neutral password recovery flow
- `/change-password` — Authenticated password update
- `/admin/login` → `/admin/mfa` (alias `/mfa-verification`) — Super Admin sign-in with MFA & recovery code support
- `/support` — Contact Support

### Super Admin (`/admin/*`)
- `/admin/dashboard` — 10 clickable KPI cards, 5 charts, `3M`/`6M`/`12M` filter, 4 quick actions, 6 operational feeds
- `/admin/businesses` & `/admin/businesses/:id` — Listing, filters, add/activate/suspend, tabbed details
- `/admin/plans` — Create/edit/archive plans, storage & trial settings, comparison table
- `/admin/subscriptions` — Status tabs, renewal history, upgrade/downgrade modal
- `/admin/payments` — Status tabs, receipt preview, refund confirmation
- `/admin/users` — Internal team accounts (`Super Admin`, `Support Admin`, `Finance Admin`), permissions, activity history
- `/admin/coupons` — Coupons & minimum purchase rules
- `/admin/support` — Tickets, conversation thread, reply box, attachment preview, status updates
- `/admin/notifications` — Alerts & Create Announcement modal
- `/admin/reports` — 8 report tabs with date filter & mock PDF/Excel exports
- `/admin/settings` — 10 tabbed platform configuration sections
- `/admin/profile` — Photo upload, profile edit, MFA badge, active sessions

### Business Owner (`/*` with `/business/*` aliases)
- `/` (alias `/business/dashboard`) — 10 KPI cards, 9 quick actions, 5 charts, 6 operational lists, dynamic date, live 6-state subscription pill
- `/billing` (+ `/create`, `/preview`, `/success`), `/invoices`, `/quotations`
- `/products`, `/inventory`, `/customers`, `/suppliers`, `/purchases`
- `/payments`, `/expenses`, `/banking`, `/gst`, `/reports`
- `/staff`, `/notifications`, `/subscription` (`/required`, `/expired`, `/suspended`), `/settings`, `/profile`

## Reusable UI System

- **UI primitives (`src/components/ui/`):** `Button`, `FormField`/`Input`/`Select`/`Textarea`, `Modal`, `ConfirmationModal`, `PageHeader`, `Pagination`, `SortDropdown`, `TableToolbar`, `DataTable`, `ResponsiveDataCard`, `StatCard`, `StatusBadge`, `SearchInput`, `FilterDropdown`, `DateRangePicker`, `EmptyState`, `ErrorState`, `LoadingState`, `ToastNotification`.
- **Auth components (`src/components/auth/`):** `AuthSplitLayout`, `PasswordInput`, `PasswordStrengthMeter`, `OtpInput`, `ResendTimer`, `AuthAlert`, `AuthSuccessState`, `RoleRouteGuard`.

## Mock Data Layers (Future FastAPI Integration Points)

- `src/data/demoAuthAccounts.ts` — **DEVELOPMENT-ONLY** demo login accounts (hidden automatically when `import.meta.env.DEV` is `false`)
- `src/services/mockAuthService.ts` — Mock authentication & MFA verifier (replace with FastAPI `/auth/*` endpoints)
- `src/data/mockData.ts` — Owner store, customers, products, invoices, payments, expenses, notifications
- `src/data/multiTenantData.ts` — Tenants, plans, subscriptions, audit logs, admin revenue/signup charts
- `src/data/adminDashboardData.ts` — Platform users, support tickets, subscription activity feed, payment outcome & trial-vs-paid series
- `src/data/ownerDashboardData.ts` — Suppliers, purchases, quotations, bank/cash accounts, staff members, weekly/monthly/payment-mode charts

> **Security Note:** Frontend demo authentication in `src/data/demoAuthAccounts.ts` and `src/services/mockAuthService.ts` is strictly for local UI development and is **not secure production authentication**. Passwords are never stored in `localStorage` or `sessionStorage`, and the Demo Credentials UI is automatically hidden in production builds (`import.meta.env.DEV === false`).

| Account | Email | Password | Role | Result |
|---|---|---|---|---|
| Platform Admin | `admin@billflow.demo` | `Admin@123` | `super_admin` | `/admin/mfa` (code `123456`) → `/admin/dashboard` |
| Store Owner | `owner@billflow.demo` | `Owner@123` | `business_owner` | Kumar Enterprises (Active Paid) → `/` |
| Trial Account | `trial@billflow.demo` | `Trial@123` | `business_owner` | Trial Enterprises (14-day trial) → `/` |
| Expired Account | `expired@billflow.demo` | `Expired@123` | `business_owner` | Demo Expired Store (Trial Expired) → `/subscription/required` |
| Grace Period | `grace@billflow.demo` | `Grace@123` | `business_owner` | Grace Enterprises (Grace Period) → `/` |
| Cashier Account | `cashier@billflow.demo` | `Cashier@123` | `cashier` | Kumar Enterprises (Cashier sidebar permissions) → `/` |

Replace mock handlers in `src/context/AppContext.tsx` and `src/services/mockAuthService.ts` with FastAPI REST calls once backend APIs are available.
