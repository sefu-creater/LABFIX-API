# LabFix API

LabFix is a RESTful laboratory equipment fault reporting and maintenance management API built with Node.js, Express.js, Prisma Client, and PostgreSQL. Neon is supported as a hosted PostgreSQL provider.

## Requirements

- Node.js 18 or newer
- PostgreSQL 14 or newer (or a Neon project)
- npm

## Setup

1. Install dependencies:

   ```powershell
   npm install
   ```

   Prisma Client is generated automatically after installation. To regenerate it manually, use `npm run prisma:generate`; validate the schema with `npm run prisma:validate`.

2. Create a local environment file:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Configure the database in `.env`. Neon setup populates `DATABASE_URL` and `DATABASE_URL_UNPOOLED`. For local PostgreSQL, set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`; Prisma uses the resolved local URL for schema operations unless `DATABASE_URL_UNPOOLED` is explicitly set. `DATABASE_URL` takes precedence over the local variables. All database SQL is run through Prisma's parameterized raw-query API.

   Prisma Client is generated during install. To regenerate it manually, use `npm run prisma:generate`.

   The URL should use this form, with credentials supplied by your hosting provider:

   ```text
   postgresql://<username>:<password>@<host>:<port>/<database>
   ```

4. Set a strong `JWT_SECRET` in `.env`.

5. Create or update the database schema from the Prisma schema:

   ```powershell
   npm run db:setup
   ```

6. Start the API:

   ```powershell
   npm start
   ```

7. Open:

   - API: `http://localhost:3000/api`
   - Swagger: `http://localhost:3000/api-docs`
   - OpenAPI JSON: `http://localhost:3000/api-docs.json`

## Roles

- `STUDENT`: registers, reports faults, and views own reports.
- `ADMIN`: manages equipment, users, and report assignments.
- `TECHNICIAN`: views and updates assigned reports.

## Seed data

After creating the schema, run:

```powershell
npm run seed
```

The seed creates:

- `admin@labfix.local`
- `technician@labfix.local`
- `student@labfix.local`

All seed accounts use `Password123!`. Change or remove seed credentials before deployment.

## Main endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| GET | `/api/auth/profile` | Authenticated |
| GET | `/api/equipment` | Authenticated |
| POST | `/api/equipment` | ADMIN |
| GET | `/api/reports/my-reports` | STUDENT |
| POST | `/api/reports` | STUDENT |
| GET | `/api/reports` | ADMIN |
| PATCH | `/api/reports/:id/assign` | ADMIN |
| GET | `/api/reports/assigned` | TECHNICIAN |
| PATCH | `/api/reports/:id/status` | Assigned TECHNICIAN |
| GET | `/api/users` | ADMIN |
| POST | `/api/users` | ADMIN |

Send protected requests with:

```text
Authorization: Bearer <JWT_TOKEN>
```

## Security

- bcrypt password hashing
- JWT authentication
- Role middleware
- Parameterized PostgreSQL queries
- Helmet security headers
- CORS configuration
- Login rate limiting
- Consistent JSON errors

## Testing

Run the automated Node test suite:

```powershell
npm test
```

Use [tests/api-tests.md](tests/api-tests.md) for complete Postman test cases.
