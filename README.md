# Job Agent Prototype

A local-first job search assistant with a FastAPI backend and a React/Vite frontend. It lets you search, normalize, and rerank job results, then generate a tailored cover letter from your resume text.

This repo is a public prototype. It focuses on local development and assumes you bring your own LLM endpoint (e.g. via LMStudio).

## What you can do

- Search job sources and view normalized results.
- Rerank results with an LLM to surface the best matches.
- Inspect match reasons and scores per job.
- Generate a cover letter for a selected job using your resume text.
- Create and edit an AwesomeCV-based CV with live PDF preview.
- Create and edit CVs with AwesomeCV and HipsterCV-inspired templates.
- Save CV profiles and tailor CV sections for specific applications.
- Cache and reuse the latest search response from the UI.

## Screenshots

These screenshots show the core workflow from search to application-ready documents.

### 1) Find relevant jobs quickly
Start with a focused search form and get normalized results in one place.

<img width="321" height="758" alt="Search jobs form" src="https://github.com/user-attachments/assets/60ebf8f6-dd26-42e9-86e4-fd4a9cec71e6" />

### 2) Prioritize jobs with match scores and reasons
Review ranked results, open job details, and understand why a role is considered a good fit before investing time in applying.

<img width="1487" height="766" alt="Job results list with LLM match scores" src="https://github.com/user-attachments/assets/32cb0245-067d-460a-89a2-92f9c31a8633" />

<img width="731" height="758" alt="Job details modal with reranking reason" src="https://github.com/user-attachments/assets/23f9e4b5-2e8f-49fb-abe9-a2037e859bf9" />

### 3) Draft cover letters faster
Generate a tailored cover letter from your resume text and the selected job context directly in the app.

<img width="1512" height="755" alt="Cover letter generation screen" src="https://github.com/user-attachments/assets/7c629791-e197-49a3-a8ae-cda7963502e0" />

### 4) Build and refine a CV with live feedback
Move from raw resume text to a polished PDF CV, with a side-by-side editor and live preview while you make changes.

<img width="1512" height="755" alt="CV generation landing view" src="https://github.com/user-attachments/assets/4b23fad7-eb2b-411c-bae9-1c26dd23d48d" />

<img width="1512" height="774" alt="CV editor with PDF preview" src="https://github.com/user-attachments/assets/6a7efa98-d2ca-4a14-95fc-69b6cf5dd146" />

Use assisted rewriting for specific sections when you want to improve clarity or tone.

<img width="773" height="300" alt="LLM rewrite controls in CV editor" src="https://github.com/user-attachments/assets/a395d6b4-0a6a-41b5-bbea-c524f00addb4" />

### 5) Keep reusable profiles and tailor each version
Save CV profiles, edit section content in detail (for example, role history), and choose which sections should be shown for each application.

<img width="789" height="259" alt="Save CV profile controls" src="https://github.com/user-attachments/assets/4a0b54b8-2d51-43af-bb94-de709637174a" />

<img width="1433" height="761" alt="CV section editor" src="https://github.com/user-attachments/assets/71312c36-4981-4ef2-b6e5-df281209f045" />

<img width="1433" height="761" alt="Experience section editing example" src="https://github.com/user-attachments/assets/a084f62d-2187-4ddf-991b-ddf9064ed023" />

<img width="971" height="302" alt="Live PDF preview update" src="https://github.com/user-attachments/assets/4ca1c208-08b9-461a-b260-175c7eb7af33" />

<img width="707" height="143" alt="Show or hide CV sections" src="https://github.com/user-attachments/assets/83624bdd-c21b-4944-b240-57b88f01c2b3" />

> 🚧 Work in progress: the CV tooling is actively evolving, and more templates and customization options are planned.



## Run backend

1. Create a Python environment (3.10+).
2. Install dependencies:
   
   ```bash
   pip install -r backend/requirements.txt
   ```
3. Start the API:

   ```bash
   uvicorn backend.app.main:app --reload --port 8000
   ```

## Local auth setup (Ticket 004)

Local development now supports cookie-based authentication.

1. Create your local auth env file:

   ```bash
   cp backend/.env.local.example backend/.env.local
   ```

2. Start backend via VS Code task (recommended):

   - `backend: dev server (scraping disabled)`
   - or `backend: dev server (scraping enabled)`

   Both tasks automatically source `backend/.env.local`.

3. Generate local auth secrets:

   ```bash
   openssl rand -hex 32
   /Users/mariano/git_projekte/job-agent/.venv/bin/python -c "from argon2 import PasswordHasher; print(PasswordHasher().hash('your-new-password'))"
   ```

   Then set `AUTH_SESSION_SECRET` and `AUTH_ADMIN_PASSWORD_HASH` in `backend/.env.local`.

4. Use your configured login values:

   - Username: value from `AUTH_ADMIN_USERNAME`
   - Password: the password used to generate `AUTH_ADMIN_PASSWORD_HASH`

Notes:

- `AUTH_COOKIE_SECURE=0` is correct for plain HTTP localhost.
- For HTTPS environments, set `AUTH_COOKIE_SECURE=1`.
- `backend/.env.local` is ignored by git.
- Browser CORS allowlist is configured via `CORS_ALLOW_ORIGINS` (comma-separated).

## Production Edge (Coolify primary, Caddy fallback)

Primary hosted deployment uses Coolify as edge/TLS/domain routing. Caddy remains documented as a maintained fallback path and for Ticket-005 fallback validation.

- Caddy config: `deploy/caddy/Caddyfile`
- Deployment docs: `docs/deployment/CADDY-CONFIG.md`
- Coolify backend runbook: `docs/deployment/COOLIFY-BACKEND-DEPLOYMENT.md`
- Coolify frontend runbook: `docs/deployment/COOLIFY-FRONTEND-DEPLOYMENT.md`
- Secret management runbook: `docs/deployment/SECRET-MANAGEMENT.md`
- CORS policy docs: `docs/deployment/CORS-POLICY.md`
- Validation script: `scripts/validate-security-headers.sh`

Recommended routing model:

- Frontend served at `/`
- Backend reverse-proxied at `/api`

For containerized frontend deployments in Coolify, use `frontend/Dockerfile` (multi-stage build) with `frontend/nginx.conf` serving the built app on internal port `80`.

Validation example after staging deployment:

```bash
bash scripts/validate-security-headers.sh https://your-domain.example https://your-domain.example
```

Local smoke helper (self-signed certs via Caddy local_certs):

```bash
bash scripts/local/run-caddy-smoke.sh
CURL_INSECURE=1 bash scripts/validate-security-headers.sh https://localhost:8443 https://localhost:8443
```

## CI Pipeline

Minimum CI workflow lives at `.github/workflows/ci.yml` and includes:

- Backend tests
- Frontend build + tests
- Ticket-005 security validation stage with artifact upload
- LLM tracing validation placeholder artifact (Tickets 019/020)

## Run frontend

1. Install dependencies:

   ```bash
   cd frontend
   npm install
   ```
2. Start the dev server:

   ```bash
   npm run dev
   ```

## Notes
- Backend health check: http://localhost:8000/health
- Frontend runs on http://localhost:5173
- Future refactoring ideas are tracked in [REFACTORING.md](REFACTORING.md)

## LMStudio Integration

The backend expects an OpenAI-compatible LMStudio server.

Environment variables (optional):

- `LMSTUDIO_BASE_URL` (default: `http://localhost:1234`)
- `LMSTUDIO_API_KEY` (optional bearer token for model listing, embeddings, and chat)
- `LMSTUDIO_DEFAULT_MODEL` (chat model ID; required when the provider lists multiple models)
- `LMSTUDIO_TIMEOUT` (default: `30` seconds)
- `LMSTUDIO_EMBEDDING_MODEL` (default: `text-embedding-3-small`)
- `ENABLE_SCRAPING` (default: `0`). Set to `1`/`true` only in non-production environments to enable `/search` and `/search/linkedin/enrich`. When disabled, both endpoints return HTTP `503` with code `SCRAPING_DISABLED`.

The frontend loads the backend's default chat model from `GET /models`. If exactly one model is available, it is used when no default is configured.
For Infercom, set `LMSTUDIO_BASE_URL=https://api.infercom.ai` (without `/v1`), `LMSTUDIO_DEFAULT_MODEL=gemma-4-31B-it`, and the API key in the git-ignored `backend/.env.local`. Restart the backend after changes; opening the app requests the provider's model list.

## Search Contract

- Backend request and response schemas live in `backend/app/schemas/search.py`.
- Frontend request building and response normalization live in `frontend/src/api/searchSchema.js`.
- The UI should consume the normalized job shape from the frontend contract layer instead of reading fallback backend fields directly.

Canonical normalized job fields used by the UI:

- `title`
- `company`
- `description`
- `location`
- `site`
- `date_posted`
- `job_url`
- `match_score`
- `match_reasons`

## Rerank and Caching

- LLM rerank can be enabled with a user-selected top-K. If K is not set, the backend uses $K = \max(3, \lceil 0.4 \cdot N \rceil)$ capped by results wanted.
- The frontend stores the latest search response in session storage to avoid repeated searches. Use "Use cached results" or "Clear cache" in the UI.

## Cover Letter

- `POST /cover-letter` accepts resume text and the selected job details.
- The response is plain text and shown in the job modal.

## CV Generation

The CV feature renders AwesomeCV templates via `awesomecv-jinja` and streams the PDF back to the browser. End users download the file directly, so server-side file permissions are not exposed to them.

Template IDs currently supported by the backend:

- `awesomecv` (original AwesomeCV layout)
- `hipstercv` (adapted, logo-free template based on a HipsterCV-style layout)

CV profiles are stored locally under the CV temp directory (default: `/tmp/job-agent-tex/profiles/cv_profiles.json`). The CV editor lets users reorder sections, and that order is persisted per profile.

### macOS setup (local xelatex)

1. Install `xelatex`:

   ```bash
   brew install --cask mactex-no-gui
   ```

2. Add TeX binaries to your PATH (if needed):

   ```bash
   echo 'export PATH="/Library/TeX/texbin:$PATH"' >> ~/.zshrc
   source ~/.zshrc
   ```

3. Create a sandbox user for compilation:

   ```bash
   sudo sysadminctl -addUser latex_sandbox -shell /usr/bin/false -home /var/empty
   ```

4. Create the sandbox temp directory:

   ```bash
   sudo install -d -m 700 -o latex_sandbox -g staff /tmp/job-agent-tex
   ```

5. Install `awesomecv-jinja` in the repo virtualenv:

   ```bash
   source .venv/bin/activate
   pip install awesomecv-jinja
   ```

### Smoke test (local)

Run the renderer under the sandbox user and write the PDF inside `/tmp/job-agent-tex`:

```bash
sudo -u latex_sandbox -H bash -lc 'cd /path/to/job-agent && source .venv/bin/activate && TMPDIR=/tmp/job-agent-tex python - <<'\''PY'\''
from awesomecv_jinja import render_pdf, load_sample
from pathlib import Path

data = load_sample("resume")
out = Path("/tmp/job-agent-tex/resume.pdf")
render_pdf(data, output=out)
print("Wrote", out)
PY'
```

Copy the file out (read permission is restricted):

```bash
sudo cp /tmp/job-agent-tex/resume.pdf /path/to/job-agent/
sudo chown <your-user> /path/to/job-agent/resume.pdf
```

### Run the backend as the sandbox user (optional but recommended)

```bash
sudo -u latex_sandbox -H bash -lc 'cd /path/to/job-agent && source .venv/bin/activate && uvicorn backend.app.main:app --reload --port 8000'
```

## Current limitations

- Local-first prototype (hosted deployment hardening is still in progress).
- Resume input is plain text.
- Docker and production deployment are out of scope.
- Job sources are limited to what the backend service currently supports.
- Currently only LinkedIn results are returned.

## Implementation notes

- Search uses `jobspy` in the backend.
