# Salary App (Expo + Spring Boot + Firestore)

Full-stack salary management system with:
- Admin and employee login
- Default-present attendance with ABSENT / HALF_DAY overrides
- Monthly salary calculation
- Multiple add/subtract adjustments with notes
- Month-end notification trigger
- Employee salary history and monthly payslip download

## Stack
- Mobile: Expo SDK 54, React Native 0.82, TypeScript
- Backend: Spring Boot 4.0.3, Java 25, Gradle
- Database/Auth data store: Firestore (Firebase Admin SDK)
- Notifications: Firebase Cloud Messaging topic (`admins`)

## Project Structure
- `backend/`: Spring Boot REST API
- `mobile/`: Expo React Native app

## Backend Setup
1. Install Java 25 and Gradle.
2. Create Firebase service account JSON and place it at:
   - `backend/service-account.json`
   - or set env `FIREBASE_CREDENTIALS_PATH` to custom path
3. Set env vars (optional overrides):
   - `JWT_SECRET` (base64 encoded)
   - `ADMIN_USERNAME` (default `admin`)
   - `ADMIN_PASSWORD` (default `admin@123`)
   - `SALARY_CRON` (default `0 0 20 * * *`)
4. Run backend:
```bash
cd backend
gradle bootRun
```

## Mobile Setup
1. Install Node.js and Expo CLI tooling.
2. Update `mobile/app.json` -> `expo.extra.apiBaseUrl` as needed:
   - Android emulator: `http://10.0.2.2:8080`
   - iOS simulator: `http://localhost:8080`
   - physical device: use your machine LAN IP
3. Run app:
```bash
cd mobile
npm install
npx expo start
```

## Default Admin Login
- Username: `admin`
- Password: `admin@123`

## Core API Endpoints
### Auth
- `POST /api/auth/login`

### Admin
- `POST /api/admin/employees`
- `GET /api/admin/employees`
- `PUT /api/admin/employees/{employeeId}/salary`
- `PUT /api/admin/attendance/{employeeId}/{year}/{month}/{day}`
- `POST /api/admin/salary/calculate`
- `GET /api/admin/salary?year=YYYY&month=MM`
- `GET /api/admin/salary/{salaryRunId}`
- `POST /api/admin/salary/{salaryRunId}/adjustments`

### Employee
- `GET /api/employee/salary`
- `GET /api/employee/salary/{salaryRunId}`
- `GET /api/employee/salary/{salaryRunId}/payslip`

## Firestore Collections
- `users`
- `employees`
- `attendance`
- `salaryRuns`

## Important Notes
- Attendance is assumed PRESENT unless explicitly marked ABSENT or HALF_DAY.
- Month-end auto calculation runs by scheduler only on last calendar day.
- Notification sends to FCM topic `admins`.
- Employee accounts are created from admin app while creating employee records.
