# GymOS — Multi-Gym 3D Operating System

Full-stack multi-tenant gym management SaaS built with **Next.js 16**, **Three.js**, **GSAP ScrollTrigger**, and **PostgreSQL**.

## Features
- **3D Cinematic Landing & Scroll Experience**: Interactive Three.js studio gym scene with scroll-linked zoom, dynamic per-section palettes, and GSAP ScrollTrigger animations.
- **Multi-Tenant Gym Isolation**: Every gym workspace and query is strictly scoped by `gym_id` from the verified session.
- **Gate QR Attendance (`/dashboard/gate` & `/scan`)**: 30-second rotating `jose`-signed ENTRY/EXIT QR codes with 100m geofence verification, daily entry limits, and audit logging.
- **Member Portal (`/member` & `/member/set-password`)**: Mandatory first-login password setup, forgot/reset password flow (30-minute single-use tokens), personal plan, visits calendar, trainer, rank, payments, and workout/diet plans.
- **Admin & Super Admin (`/dashboard/*`, `/admin`, `/superadmin`)**: Members, plans, manual front-desk attendance, payments, trainers, staff, workouts, diets, equipment, enquiries, expenses, notifications, and platform-level super admin controls with TOTP.

## Tech Stack
- **Frontend**: Next.js 16 (App Router), React 19, Tailwind CSS, Three.js, GSAP, Lucide Icons
- **Backend**: Next.js Route Handlers, Zod validation, `jose` JWT, `bcryptjs`
- **Database**: PostgreSQL (`pg`) / embedded PGlite for local development

## Environment Variables
```env
DATABASE_URL=your_postgresql_connection_string
JWT_SECRET=your_32_plus_char_secret
```
