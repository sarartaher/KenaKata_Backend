# KrishiHaat — Backend API Server

**Live URL:** https://kenakatabackend.vercel.app

## Architecture
Express 5 + Mongoose modular backend:
- `src/modules/crop` — Admin Crops CRUD (prevents deleting crops in use)
- `src/modules/batch` — Server-side search/filter/sort/pagination, operator batch CRUD, status transitions (`open -> dispatched -> delivered` / `cancelled`)
- `src/modules/order` — Server-side BDT total calculation + SSLCommerz sandbox initiation
- `src/modules/payment` — SSLCommerz validation callback + atomic `findOneAndUpdate` overselling guard
- `src/modules/ai` — Server-side Google Gemini integration (`GEMINI_API_KEY` kept strictly in server `.env`):
  - `POST /api/ai/assistant` — Harvest Assistant chatbot grounded in live open `batches` & active `crops` from MongoDB
  - `POST /api/ai/crop-tips` — Crop storage, ripening, and recipe tips for Batch Details
  - `POST /api/ai/describe-batch` — Operator AI batch description writer
- `src/modules/user` — Profile updates, Operator verification, and MongoDB aggregation analytics (`$match`, `$group`, `$sum`)
- `src/middleware` — `databaseMiddleware`, `verifyToken` (BetterAuth JWKS via `jose`), `verifyUser`, `verifyOperator`, `verifyVerifiedOperator`, `verifyAdmin`

## Commands
```bash
npm install
npm run seed   # Seeds 9 crops, 2 verified operators, 11 batches, and sample paid orders
npm run lint   # ESLint check
npm run dev    # Local server on port 8000
```
