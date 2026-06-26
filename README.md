# Trade Discipline OS

A production-quality personal trading journal, risk-control dashboard, compounding simulator, and AI-powered trading-review application tailored for an Indian NIFTY options trader.

---

## 🛠️ Tech Stack
- **Framework**: Next.js 16 (App Router)
- **Styling**: Tailwind CSS & shadcn/ui
- **Database**: Neon PostgreSQL & Drizzle ORM
- **Authentication**: Better Auth (PostgreSQL adapter)
- **Mathematical Calculations**: `decimal.js` for safe floating-point calculations
- **AI Engine**: Gemini API (`@google/genai`)

---

## 🚀 Getting Started

### 1. Installation
Clone the repository and install the dependencies:
```bash
npm install
```

### 2. Environment Setup
Copy the example environment file and configure the variables:
```bash
cp .env.example .env
```
Ensure you populate:
- `DATABASE_URL`: Neon PostgreSQL connection string.
- `GEMINI_API_KEY`: Google AI Studio API key.
- `ALLOWED_EMAIL`: Your login email address.

*Note: `BETTER_AUTH_SECRET` and `CRON_SECRET` should be configured with strong, random strings.*

### 3. Database Initialization & Seeding
Push the database schema and seed mock NIFTY data:
```bash
npm run db:push
npm run db:seed
```

### 4. Running the Dev Server
Start the Next.js development server:
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## 🔑 Seeded Credentials
During database seeding, a default user is created:
- **Email**: `kundrapubhargav@gmail.com`
- **Password**: `password123`

---

## 🛡️ Security & API Key Protection

### Gemini API Key Guidelines
To ensure absolute security of your Gemini API key:
- **Environment Variables**: The key is stored **only** as `GEMINI_API_KEY` on the server and is never prefixed with `NEXT_PUBLIC_`.
- **No Client Exposure**: The Gemini SDK is invoked exclusively within protected **Next.js Server Actions** (`"use server"`). It is never sent to the browser or stored in client storage (localStorage, cookies).
- **Authentication Check**: Every AI action validates the user session using Better Auth before sending requests to the Gemini API.
- **Rate Limiting**: Integrated rate limits prevent spamming of AI generation endpoints (max 10 requests per 15 minutes per user).
- **Safe Fallbacks**: If the API call fails or the key is invalid, the backend intercepts the error, logs it to the secure server console, and returns a local mock audit. The raw error or API key is **never** returned to the frontend.
- **Git Protection**: The `.gitignore` file is configured to prevent committing `.env`, `.env.local`, or any development credential files.

---

## 🔄 Gemini API Key Rotation Steps
If your Gemini API key is compromised, or as part of routine security maintenance, follow these steps to rotate it:

1. **Generate New Key**:
   - Go to the [Google AI Studio Console](https://aistudio.google.com/).
   - Click **Create API Key** and copy the new key value.
2. **Update Production Environment (e.g., Vercel)**:
   - Go to your Vercel Project Dashboard.
   - Navigate to **Settings** > **Environment Variables**.
   - Edit `GEMINI_API_KEY`, replace the old key with your new key, and save.
   - Trigger a new deployment for the changes to take effect.
3. **Update Local Development Environment**:
   - Open your local `.env` or `.env.local` file.
   - Replace the `GEMINI_API_KEY` value with the new key.
   - Restart the local development server:
     ```bash
     npm run dev
     ```
4. **Revoke Old Key**:
   - Go back to the [Google AI Studio Console](https://aistudio.google.com/).
   - Identify your old key and delete/revoke it to ensure it can no longer be used.
