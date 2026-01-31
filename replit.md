# Mahima Academy - Education Platform

## Overview
Mahima Academy is an educational platform for grades 1-5 that provides interactive courses with video lessons, attendance tracking, and payment management.

## Project Architecture

### Tech Stack
- **Frontend**: React 18 + TypeScript + Vite
- **Backend**: Express.js + TypeScript
- **Database**: PostgreSQL (Neon) with Drizzle ORM
- **Styling**: Tailwind CSS + Shadcn UI
- **Authentication**: Session-based auth with Passport.js
- **State Management**: TanStack React Query

### Directory Structure
```
├── client/src/           # Frontend React code (via Vite alias @)
│   ├── components/       # Reusable UI components
│   ├── contexts/         # React contexts (Auth, Theme)
│   ├── hooks/            # Custom hooks (including API hooks)
│   ├── lib/              # Utilities and API helpers
│   └── pages/            # Route components
├── server/               # Backend Express code
│   ├── auth.ts          # Authentication logic (Passport.js)
│   ├── db.ts            # Database connection
│   ├── routes.ts        # API routes
│   ├── storage.ts       # Data access layer
│   └── index.ts         # Server entry point
└── shared/
    └── schema.ts        # Drizzle database schema
```

### Key Features
- User authentication (login/signup) with role-based access (admin, teacher, student)
- Course management with chapters and lessons
- Student enrollment and progress tracking
- Attendance management
- Payment request workflow
- Notice board and messaging system

## Migration from Supabase

This project was migrated from Supabase to a native Express backend:

1. **Authentication**: Replaced Supabase Auth with Express session-based auth using Passport.js
2. **Database**: Using Drizzle ORM with Neon PostgreSQL instead of Supabase client
3. **API**: All data operations go through Express REST endpoints
4. **Compatibility**: A Supabase compatibility layer exists at `src/integrations/supabase/client.ts` to support legacy code

### API Helpers
Use the following helpers from `@/lib/api`:
- `apiGet(endpoint)` - GET request
- `apiPost(endpoint, data)` - POST request
- `apiPatch(endpoint, data)` - PATCH request
- `apiDelete(endpoint)` - DELETE request

All helpers include credentials for session-based authentication.

## Development

### Running the Project
```bash
npm run dev
```
This starts both the Express backend and Vite frontend on port 5000.

### Database
- Push schema changes: `npm run db:push`
- Database URL is provided via `DATABASE_URL` environment variable

### API Endpoints
All API routes are prefixed with `/api`:

**Authentication:**
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/logout` - User logout
- `GET /api/auth/user` - Get current user

**Courses & Content:**
- `GET /api/courses` - List courses
- `GET /api/courses/:id` - Get course by ID
- `POST /api/courses` - Create course (admin/teacher)
- `GET /api/courses/:courseId/lessons` - Get lessons for a course
- `GET /api/courses/:courseId/chapters` - Get chapters for a course

**Enrollment & Students:**
- `GET /api/enrollments` - Get user enrollments
- `POST /api/enrollments` - Create enrollment
- `GET /api/students` - Get students

**And more...**

## User Preferences
- Uses TypeScript throughout
- Shadcn UI components preferred
- API calls use the `apiGet`, `apiPost`, `apiPatch`, `apiDelete` helpers from `@/lib/api`

## Recent Changes
- Migrated authentication from Supabase to Express backend with sessions
- Created API-based hooks for courses, lessons, enrollments, and payments
- Added chapters table and CRUD endpoints
- Removed Supabase Edge Functions dependency
- All database operations now go through the Express backend
