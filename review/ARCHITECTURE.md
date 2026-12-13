# Architecture Overview

```text
+-----------------------------------+        HTTPS / JSON         +------------------------------------+
|  Next.js 16 Frontend (Vercel Free)| --------------------------> |  FastAPI Backend (Render Free)     |
|  - Landing (/), Auth (/signup)    |                             |  - main.py (REST + MCP JSON-RPC)   |
|  - Workspace (/workspace/*)       |                             |  - ai_engine.py (LLM + SmartRules) |
|  - 4-Pane Builder (/builder/[id]) |                             |  - database.py / libsql_adapter.py |
|  - Respondent (/f/[slug])         |                             |  - storage.py (Local / Cloudinary) |
|  - Landing Pages (/p/[slug])      |                             +-----------------+------------------+
|  - Results & CSV (/results/[id])  |                                               |
+-----------------------------------+                         +---------------------+---------------------+
                                                              |                                         |
                                                              v                                         v
                                               +-----------------------------+         +-----------------------------+
                                               | Database                    |         | Object / File Storage       |
                                               | - Dev: Native SQLite        |         | - Dev: backend/uploads/     |
                                               | - Prod: Turso libSQL (HTTP) |         | - Prod: Cloudinary (Free)   |
                                               +-----------------------------+         +-----------------------------+
```
