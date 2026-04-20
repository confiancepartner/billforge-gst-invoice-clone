# BillForge GST Invoice Clone

BillForge GST Invoice Clone is a Next.js app for creating GST-ready invoices with a live PDF preview, editable line items, and instant download.

## What is included

- Business and client information forms
- Editable invoice line items with GST calculation
- Live PDF preview in the browser
- One-click PDF download
- Responsive layout for desktop and mobile
- Local persistence with Zustand

## Tech stack

- Next.js 15
- React 19
- TypeScript
- Tailwind CSS 4
- Zustand
- `@react-pdf/renderer`

## Local setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Production build

```bash
npm run build
npm run start
```

## Optional environment variable

Set `NEXT_PUBLIC_SITE_URL` in production if you want metadata links and preview images to use your deployed domain.

Example:

```bash
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

## Deployment

This project deploys cleanly on Vercel.

1. Import the repository into Vercel.
2. Keep the default Next.js build settings.
3. Add `NEXT_PUBLIC_SITE_URL` to match your production domain if needed.
4. Deploy.

## Notes

- The repo currently keeps sample invoice data in local storage for a quick first-run demo.
- The app uses `output: "standalone"` in `next.config.ts`, which also makes self-hosting easier.

## Repository

Your separate GitHub repository:

[confiancepartner/billforge-gst-invoice-clone](https://github.com/confiancepartner/billforge-gst-invoice-clone)
