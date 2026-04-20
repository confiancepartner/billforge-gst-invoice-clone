# BillForge SaaS GST Billing MVP

This repository turns the original BillForge invoice UI into a launch-ready SaaS MVP with:

- Next.js frontend
- Express backend
- MySQL persistence
- JWT authentication
- Multi-company and branch-aware billing
- Admin and staff roles
- Super admin client and subscription management

## MVP scope

- Invoice module
- Purchase module
- Reports module
- Company admin module
- Super admin module

The backend intentionally keeps invoice and purchase payloads JSON-backed inside MySQL rows so the product can ship fast without overengineering.

## Stack

- Next.js 15
- React 19
- Node.js + Express
- MySQL (`mysql2`)
- JWT + secure HTTP-only cookies
- Tailwind CSS

## Local setup

1. Copy `.env.example` to `.env`
2. Fill in MySQL credentials and `JWT_SECRET`
3. Install packages

```bash
npm install
```

4. Start development

```bash
npm run dev
```

5. Build production assets

```bash
npm run build
npm run start
```

## Seeded demo logins

The server auto-creates MVP seed data on first boot:

- `superadmin@billforge.local` / `Admin@123`
- `admin@billforge.local` / `Admin@123`
- `staff@billforge.local` / `Admin@123`

## API and deployment notes

- The app runs through a single `server.js` entrypoint so it is friendlier for cPanel Node.js deployment.
- API routes live under `/api/*`.
- JWT is stored in an HTTP-only cookie named `billforge_token`.
- Database schema is also available in [database/schema.sql](database/schema.sql).

## cPanel deployment flow

1. Create the MySQL database and user in cPanel.
2. Set environment variables from `.env.example`.
3. Run `npm install`.
4. Run `npm run build`.
5. Configure the Node.js application startup file as `server.js`.
6. Start the app.

## Repository

[confiancepartner/billforge-gst-invoice-clone](https://github.com/confiancepartner/billforge-gst-invoice-clone)
