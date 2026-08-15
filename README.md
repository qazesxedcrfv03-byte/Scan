# Face Attendance System

ระบบสแกนใบหน้าเช็กชื่อเข้าแถว (Face Recognition Attendance System)

## Features

- **Authentication & Authorization**
  - JWT-based login with access/refresh tokens
  - Role-based access control (ADMIN, TEACHER, STUDENT)
  - HttpOnly secure cookies

- **Student Management**
  - Create, read, update, delete students
  - Search by student code, first name, last name
  - Filter by classroom and status
  - Pagination support

- **Face Recognition**
  - Browser-based face detection using face-api.js
  - 128-dimension face embedding extraction
  - Configurable recognition threshold
  - Face profile registration per student

- **Attendance**
  - Automatic check-in via face scan
  - Manual attendance editing (ADMIN/TEACHER)
  - Status: PRESENT, LATE, ABSENT, EXCUSED
  - Configurable time windows and timezone
  - Duplicate prevention (one attendance per student per day)
  - Audit log for all changes

- **Dashboard**
  - Real-time statistics from database
  - Attendance summary cards
  - Charts: today, last 7 days, monthly, classroom comparison
  - Late students list (last 30 days)
  - Filters: date, classroom, grade, status
  - Auto-refresh every 30 seconds

- **Reports**
  - Daily, Weekly, Monthly reports
  - Classroom report
  - Late students report
  - Absent students report
  - Export to CSV, Excel, PDF

- **Settings**
  - Attendance time configuration
  - Face recognition settings (threshold, min face size, model version)
  - System settings (school name, system name, logo)
  - All changes logged to audit trail

- **Docker**
  - Multi-stage production build
  - SQLite database persistence via volume
  - docker-compose support

## Tech Stack

- **Frontend**: Next.js 16 (App Router), React 19, TypeScript
- **UI**: Tailwind CSS 4
- **Database**: SQLite with Prisma ORM
- **Auth**: JWT (HS256) with HttpOnly cookies
- **Face Recognition**: face-api.js (browser-side)
- **Charts**: Chart.js 4 + react-chartjs-2
- **Export**: xlsx, jspdf, jspdf-autotable

## Installation

```bash
# Install dependencies
npm install

# Generate Prisma Client
npx prisma generate

# Run database migrations
npx prisma migrate dev

# Seed database (optional)
npx prisma db seed

# Start development server
npm run dev
```

Open http://localhost:3000

## Development

```bash
# Development
npm run dev

# Build
npm run build

# Lint
npm run lint

# Prisma Studio
npx prisma studio
```

## Environment Variables

Create `.env` file in the root directory:

```env
DATABASE_URL="file:./prisma/dev.db"
JWT_SECRET="your-secret-key-here"
NODE_ENV="development"
```

### Docker Environment

For Docker deployment, use:

```env
DATABASE_URL="file:/app/data/database.db"
JWT_SECRET="your-production-secret-key"
NODE_ENV="production"
```

## Prisma

```bash
# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Apply schema without migration
npx prisma db push

# Seed database
npx prisma db seed

# Open Prisma Studio
npx prisma studio
```

## Database

- **Provider**: SQLite
- **ORM**: Prisma
- **Models**: User, Classroom, Student, FaceProfile, Attendance, AttendanceSetting, FaceSetting, SystemSetting, AuditLog
- **Migrations**: `prisma/migrations/`

### Database Schema

```
User (ADMIN, TEACHER, STUDENT)
  └── AuditLog

Classroom
  └── Student
        ├── FaceProfile
        └── Attendance
```

## Face Recognition

- **Library**: face-api.js
- **Model**: TinyFaceDetector + faceLandmark68Net + faceRecognitionNet
- **Embedding**: 128-dimension float array
- **Storage**: JSON string in SQLite
- **Matching**: Euclidean distance
- **Threshold**: Configurable via Settings (default 0.6)

### Model Files

Face recognition models are loaded from `/models` directory. Ensure the following files are present:

- `tiny_face_detector_model-weights_manifest.json`
- `tiny_face_detector_model-shard1`
- `face_landmark_68_model-weights_manifest.json`
- `face_landmark_68_model-shard1`
- `face_recognition_model-weights_manifest.json`
- `face_recognition_model-shard1`

## Docker

```bash
# Build image
docker compose build

# Start services
docker compose up -d

# View logs
docker compose logs -f

# Stop services
docker compose down

# Restart services
docker compose restart
```

### Volumes

- `./data:/app/data` - SQLite database persistence

### Services

- `app` - Next.js application (port 3000)
- `prisma-studio` - Database browser (port 5555, profile: tools)

## Security Notes

### Implemented

- Password hashing with bcrypt (10 rounds)
- JWT access tokens (15 min) + refresh tokens (7 days)
- HttpOnly + SameSite=Strict + Secure (production) cookies
- SQL injection prevention via Prisma parameterized queries
- XSS prevention via React JSX escaping
- Role-based access control (server + client side)
- Audit logging for sensitive operations
- `.env` excluded from git

### Not Implemented (Consider for Production)

- CSRF protection
- Rate limiting on login/API endpoints
- Account lockout after failed login attempts
- Password complexity requirements
- Two-factor authentication (2FA)
- HTTPS enforcement
- Content Security Policy (CSP)
- Face embedding encryption at rest

## Default Credentials

Development only:

- **Admin**: `admin` / `admin123`
- **Teacher**: `teacher` / `teacher123`

## License

Private - All rights reserved
