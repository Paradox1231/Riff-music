FROM node:24-bookworm-slim AS js
FROM python:3.12-slim-bookworm
COPY --from=js /usr/local/bin/node /usr/local/bin/node
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates libstdc++6 && apt-get clean && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt && python -m yt_dlp --version && node -v && ffmpeg -version
COPY --chown=10001:10001 public ./public
COPY --chown=10001:10001 server.py ./
USER 10001:10001
ENV HOME=/tmp PYTHONDONTWRITEBYTECODE=1
CMD ["python", "server.py", "--hosted"]
