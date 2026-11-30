# RigForge AI — Smart PC Builder & Compatibility Studio

**Live App:** https://rigforge-ai.vercel.app

Next-generation PC configuration studio engineered to go beyond traditional part-picker spreadsheets—combining deterministic compatibility & clearance validation, **India (`₹ INR`) & Global (`$ USD`)** pricing, 1-click Auto-Complete, 1080p/1440p/4K FPS estimation, PSU stress-testing, and an anti-waste AI build optimizer.

---

## Key Features

- **System Builder Matrix (`SystemBuilderView.tsx`):** PCPartPicker-style 8-slot build table with real-time compatibility banner, PSU wattage meter, **Auto-Fill Empty Slots**, shareable `?build=` permalink URLs, and 1-click **Reddit Markdown** table export.
- **105-Part Catalog with Smart Compatibility Filter (`ProductCatalog.tsx`):** Auto-hides incompatible sockets, DDR4/DDR5 kits, oversized GPUs, tall coolers, and under-wattage PSUs, with both **Card Grid** and **Dense Spec Table** views and real studio product photos for every part.
- **India `₹ INR` & Global `$ USD` Retailers:** Switch currencies seamlessly and check live store searches across **MDComputers, Vedant Computers, PrimeABGB, Amazon.in** (India) or **Amazon, Newegg, Best Buy** (Global).
- **Anti-Waste AI Build Optimizer (`server.ts`):** Evaluates full compatible 8-part combinations inside your target budget and distinguishes gaming-first builds (e.g. Ryzen 7 7800X3D) from multi-core creator/workstation builds.
- **Telemetry & Audit Tools:** 1080p/1440p/4K FPS tier estimator, D3 budget allocation chart, Future-Proof longevity widget, PSU transient spike stress test, pre-purchase audit, saved/community builds, and PDF export.

---

## Run Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Optional — set `GEMINI_API_KEY` in `.env.local` for Gemini-powered explanations & chat (deterministic compatibility, optimizer, and catalog work without an API key).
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
