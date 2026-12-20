# RigForge AI — Smart PC Builder & Compatibility Studio

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-10b981?style=flat-square&logo=vercel&logoColor=white)](https://rigforge-ai.vercel.app)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=flat-square)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](./tsconfig.json)
[![React 19](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)](./package.json)

**Live App:** [rigforge-ai.vercel.app](https://rigforge-ai.vercel.app)

Next-generation PC configuration studio engineered to go beyond traditional part-picker spreadsheets—combining deterministic compatibility & clearance validation, **India (`₹ INR`) & Global (`$ USD`)** pricing across 105 hardware SKUs, a **Smartprix-style 4-way spec comparator**, 1-click Auto-Complete, 1080p/1440p/4K FPS estimation, PSU stress-testing, and an anti-waste AI build optimizer.

---

## Key Features

- **System Builder Matrix (`SystemBuilderView.tsx`):** PCPartPicker-style 8-slot build table with real-time compatibility banner, PSU wattage meter, **Auto-Fill Empty Slots**, shareable `?build=` permalink URLs, and 1-click **Reddit Markdown** & **PDF** export.
- **Smartprix-Style Side-by-Side Part Comparator (`CompareModal.tsx` & `partComparison.ts`):** Compare up to 4 parts in the same category with automated spec scores, best-value detection, quantified "Why X is Better" advantages, and winner highlighting per spec row.
- **105-Part Catalog with Smart Compatibility Filter (`ProductCatalog.tsx`):** Auto-hides incompatible sockets, DDR4/DDR5 kits, oversized GPUs, tall coolers, and under-wattage PSUs, with both **Card Grid** and **Dense Spec Table** views and studio product images for every part.
- **Trusted Marketplaces & Buyhatke Price Intelligence:** Switch currencies seamlessly (live auto-synced `USD/INR` FX rate) and compare strictly across **Amazon, Flipkart, and Newegg** with interactive price history graphs (`30D / 90D / 1Y`), **All-Time Low / 90D Average** markers, **Buy Now / Fair / Wait** verdicts, bank/card offer signals, and 1-click price drop alerts.
- **Anti-Waste AI Build Optimizer & Local/Gemini Chat (`aiAssistantEngine.ts` & `server.ts`):** Evaluates compatible 8-part combinations inside your target budget and answers build questions with deterministic hardware analysis even without an external API key.
- **Telemetry & Audit Tools:** 1080p/1440p/4K FPS tier estimator, D3 budget allocation chart, Future-Proof longevity score, PSU transient spike stress test, and 3D Three.js inspector.

---

## Architecture Highlights

- **`src/utils/compatibilityEngine.ts`** — Deterministic validator for CPU/motherboard sockets, RAM generations, PCIe/M.2 lanes, GPU length vs. case clearance, cooler height/TDP, and PSU headroom.
- **`src/utils/buildAdvisor.ts`** — Bottleneck & balance scoring (`0–100`), workload benchmark estimates, and automated smart-fix swap suggestions.
- **`src/utils/partComparison.ts`** — Category-aware spec scoring and row-level comparison engine powering 4-product matrices.
- **`src/utils/aiAssistantEngine.ts`** — Context serializer and offline deterministic advisor backing the floating AI assistant when cloud inference is unavailable.

---

## Run Locally & Test

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional — set `GEMINI_API_KEY` in `.env.local` for Gemini-powered explanations & chat (deterministic compatibility, optimizer, comparator, and catalog work without an API key).
3. Start development server (`http://localhost:3000`):
   ```bash
   npm run dev
   ```
4. Run typecheck, unit tests, and production build:
   ```bash
   npm run lint
   npm test
   npm run build
   npm start
   ```

---

## License

Released under the [MIT License](./LICENSE).

