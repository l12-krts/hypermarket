# HyperMarket — one container: FastAPI API + built React app + Chromium for the scrapers.
# Multi-arch: builds natively on a Raspberry Pi (linux/arm64) and on x86 (linux/amd64).
#   docker build -t hypermarket .
#   docker buildx build --platform linux/arm64 -t hypermarket:arm64 .

# ── 1. Frontend ─────────────────────────────────────────────────────────
FROM node:22-bookworm-slim AS web
WORKDIR /web
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY frontend/ ./
RUN npm run build

# ── 2. Runtime ──────────────────────────────────────────────────────────
FROM python:3.12-slim-bookworm
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 \
    CHROME_PATH=/usr/bin/chromium CHROMEDRIVER_PATH=/usr/bin/chromedriver BROWSER_NO_SANDBOX=true \
    DATA_DIR=/data FRONTEND_DIST=/app/frontend/dist TZ=Europe/Athens

# Debian's chromium + chromedriver exist for arm64 (Google Chrome doesn't ship Linux ARM builds).
RUN apt-get update \
 && apt-get install -y --no-install-recommends chromium chromium-driver fonts-dejavu-core fonts-noto-core ca-certificates tzdata \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app/backend
COPY backend/requirements.txt ./
RUN pip install -r requirements.txt
COPY backend/app ./app
COPY --from=web /web/dist /app/frontend/dist

VOLUME ["/data"]
EXPOSE 8000
HEALTHCHECK --interval=60s --timeout=5s --start-period=30s CMD python -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:8000/api/health')"
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers", "--forwarded-allow-ips", "*"]
