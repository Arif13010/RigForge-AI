# RigForge AI — Smart PC Configuration & Compatibility Platform

**Live Demo:** https://rigforge-ai.vercel.app

Full-stack custom PC builder with deterministic hardware compatibility validation, wattage & PSU sizing, live budget tracking (D3), stress-test & future-proofing analysis, PDF build export, and optional Gemini AI recommendations and chat.

---

## Key Features

- **Deterministic Compatibility Engine (`src/utils/compatibilityEngine.ts`):** Validates socket, chipset, RAM type, GPU/cooler clearance, TDP, and recommended PSU wattage across 32 seeded catalog components.
- **Performance, Stress Test & Future-Proof Engines:** Estimates gaming/workstation behavior, simulates thermal/power stress checks, and scores upgrade longevity.
- **Interactive Budget & Comparison Tools:** D3 budget breakdown chart (`BudgetD3Chart.tsx`), side-by-side part comparison, saved builds, community gallery, price alerts, and PDF build sheet export (`jspdf` + `jspdf-autotable`).
- **AI Assistance (`server.ts`):** Optional Gemini-powered build recommendations, explainability, upgrade paths, and persistent chat when `GEMINI_API_KEY` is configured.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, D3.js, Motion, Lucide Icons, jsPDF
- **Backend:** Node.js, Express (`server.ts`), `@google/genai`

---

## Run Locally

**Prerequisites:** Node.js (v18+ recommended)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional — copy `.env.example` to `.env.local` (or set `GEMINI_API_KEY` in your environment) to enable AI endpoints:
   ```env
   GEMINI_API_KEY="YOUR_GEMINI_API_KEY"
   ```
3. Start development server (`http://localhost:3000`):
   ```bash
   npm run dev
   ```
4. Typecheck and build for production:
   ```bash
   npm run lint
   npm run build
   npm start
   ```
