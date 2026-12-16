# NagrikSewa – नागरिक सेवा (NagrikSewa.com)

> **Your Trusted Digital Service Partner · हरेक नागरिकको डिजिटल साथी।**

NagrikSewa.com is a private, independent digital citizen service guidance, office directory, document preparation, and public reporting platform for Nepal. It is **not** an official Government of Nepal website.

## Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, React Router, Lucide Icons
- **Backend:** Express (`server.ts`) + Vite dev middleware + Multer private uploads
- **Database:** Cloud SQL PostgreSQL + Drizzle ORM (`src/db/schema.ts`)
- **Authentication:** Firebase Auth (Google Sign-In) with server-side ID token verification (`firebase-admin`) and RBAC (`super_admin`, `admin`, `content_editor`, `service_operator`, `customer`)
- **AI Help Assistant:** Server-side `@google/genai` (`gemini-4-hydrogen`) grounded in verified database records

## Environment Variables

Configure secrets in the AI Studio **Settings > Secrets** panel or server environment (never expose private secrets in `VITE_` variables):

- `GEMINI_API_KEY`: Required for the NagrikSewa AI Help Assistant (`/api/ai/assist`)
- `APP_URL`: Canonical base URL for XML sitemap generation (`/sitemap.xml`)
- `SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`: Provided automatically by Cloud SQL provisioning

## Commands

- `npm run dev` — Start full-stack Express + Vite dev server on port `3000`
- `npm run lint` — TypeScript typecheck (`tsc --noEmit`)
- `npm run build` — Build frontend bundle into `dist/`
- `npm start` — Run production Express server (`node server.ts`)

## Security & Compliance Notes

- Uploaded files are validated by MIME type and extension (`.pdf`, `.jpg`, `.jpeg`, `.png`, `.doc`, `.docx`, `.txt`, max 5MB) and stored privately outside public static routes; downloads require ownership or staff authorization.
- Official government fees and NagrikSewa private assistance fees are strictly separated.
- Payment gateway integrations (`eSewa`, `Khalti`, `Fonepay`, `Bank Transfer`) record payment intents as `pending_merchant_config` until official merchant credentials are configured.
