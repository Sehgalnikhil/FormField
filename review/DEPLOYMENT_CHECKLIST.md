# Deployment Checklist

- [x] `frontend/` Next.js production build passes (`npm run lint && npm run build`, `0` errors, `0` warnings).
- [x] `backend/` FastAPI supports `FORMFIELD_DB_PATH` and `FORMFIELD_UPLOADS_DIR` (`backend/database.py`, `backend/main.py`) with automatic `mkdir(parents=True, exist_ok=True)`.
- [x] Local persistent-volume restart test passed (`FORMFIELD_DB_PATH` + `FORMFIELD_UPLOADS_DIR`: `formSurvived: true`, `responseSurvived: true`, `fileSurvived: true` across `uvicorn` restart).
- [x] `render.yaml` added at repo root for Render Web Service with 1GB persistent disk mounted at `/data`.
- [x] `backend/.env.example` documents `FORMFIELD_DB_PATH` and `FORMFIELD_UPLOADS_DIR`.
- [x] CORS configured for `localhost:3000`, `127.0.0.1:3000`, and `https://*.vercel.app`.
- [ ] **Hosted Persistent-Volume Acceptance Test (UNVERIFIED)**: Current hosted backend (`https://form-field-beta.vercel.app`) runs on Vercel Serverless (`/tmp` ephemeral storage). Deploy `backend/` on Render using `render.yaml` (or Railway Volume), set `NEXT_PUBLIC_API_URL` on Vercel `formfield` (`prj_CLKnsPvzVFkQDQXipmvPLIjECCuI`), redeploy frontend, and run the 12-step hosted persistence test.
