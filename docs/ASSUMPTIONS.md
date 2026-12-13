# Assumptions & Limitations

1. **Simplified Creator Authentication (Permitted by Assignment)**
   - Creator login (`/signup` and `demoAuth`) uses local demo session state (`localStorage`) for workspace identity.
   - Public respondent forms (`/f/[slug]`) and public pages (`/p/[slug]`) require zero authentication.
   - *Limitation:* Backend creator endpoints do not enforce multi-tenant OAuth/JWT tokens; suitable for single-creator assignment demonstration, not production SaaS isolation.

2. **Permitted Placeholders & Local Simulations**
   - **Formfield AI / Copilot**: Deterministic rule-based prompt parser and template generator (no paid external LLM API keys required).
   - **Third-Party Integrations (HubSpot, Salesforce, Slack, Google Sheets)**: Local configuration & demo sync mapping UI.
   - **Payment Question Type**: Simulated Stripe-style checkout field for demonstration; no real payment processing.

3. **Free-Tier Hosting Architecture**
   - **Frontend**: Vercel Free (`https://formfield-swart.vercel.app`).
   - **Backend**: Render Free (`https://formfield-1-v290.onrender.com`) with Turso/libSQL for persistent SQLite storage and Cloudinary Free for persistent file uploads.
   - *Limitation:* Render Free spins down after 15+ minutes of inactivity (mitigated by `/api/health` warmup ping from `/` and `sessionStorage` stale-while-revalidate caching).
