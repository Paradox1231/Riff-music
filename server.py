import json
import os
import secrets
import re
import subprocess
import sys
import threading
from pathlib import Path
from tempfile import TemporaryDirectory, TemporaryFile
from shutil import copyfileobj
from urllib.request import urlopen
from urllib.parse import parse_qs, quote, urlsplit

from flask import Flask, request, send_file
from waitress import serve

app = Flask(__name__, static_folder="public", static_url_path="")
limit = 50 * 1024**2
app.config["MAX_CONTENT_LENGTH"] = limit + 65536
slots = threading.BoundedSemaphore(1)


hosted = "--hosted" in sys.argv
password = os.environ.get("RIFF_PASSWORD", "")
if hosted and len(password) < 20:
    raise SystemExit("Set RIFF_PASSWORD to a random secret of at least 20 characters.")


@app.before_request
def require_login():
    if not hosted or request.endpoint == "health":
        return None
    auth = request.authorization
    if not (auth and auth.type == "basic" and auth.username == "riff" and
            secrets.compare_digest((auth.password or "").encode(), password.encode())):
        return "Sign in to Riff", 401, {"WWW-Authenticate": 'Basic realm="Riff", charset="UTF-8"'}


@app.get("/health")
def health():
    return {"ok": True}


@app.get("/")
def home():
    return app.send_static_file("index.html")


def video_id(url):
    try:
        parsed = urlsplit(url)
        host = parsed.hostname
    except ValueError:
        return None
    if parsed.scheme != "https" or parsed.username is not None:
        return None
    if host == "youtu.be":
        candidate = parsed.path[1:]
    elif host in {"youtube.com", "www.youtube.com", "music.youtube.com", "m.youtube.com"}:
        if parsed.path == "/watch":
            candidate = parse_qs(parsed.query).get("v", [""])[0]
        elif parsed.path.startswith(("/shorts/", "/live/")):
            candidate = parsed.path.split("/")[-1]
        else:
            return None
    else:
        return None
    return candidate if re.fullmatch(r"[a-zA-Z0-9_-]{11}", candidate) else None


def import_track(track, directory, source):
    if "--cloud" in sys.argv:
        try:
            with urlopen("https://www.youtube.com/", timeout=4):
                pass
        except OSError:
            raise ValueError("This preview can’t reach YouTube. Upload your original file.") from None
    result = subprocess.run([
        sys.executable, "-m", "yt_dlp", "--ignore-config", "--no-cache-dir",
        "--no-playlist", "--no-progress", "--no-simulate", "--no-part",
        "--js-runtimes", "node", "--socket-timeout", "12", "--retries", "1",
        "--extractor-retries", "1", "--max-filesize", str(limit),
        "--match-filter", "duration <= 3600 & !is_live", "-f", "bestaudio/best",
        "-o", str(source), "--print", "after_move:%(title)j",
        "https://www.youtube.com/watch?v=" + track
    ], cwd=directory, capture_output=True, timeout=150)
    if b"Tunnel connection failed: 403" in result.stderr:
        raise ValueError("This server’s network blocks YouTube. Upload your original file.")
    if b"sign in to confirm" in result.stderr.lower() or b"http error 429" in result.stderr.lower():
        raise ValueError("YouTube is rejecting requests from this server. No audio was downloaded.")
    if result.returncode or not source.exists() or not result.stdout.strip():
        raise ValueError("Couldn’t import this track. Check that it’s public and under an hour, or upload your own file.")
    return json.loads(result.stdout.splitlines()[-1])


@app.post("/convert")
def convert():
    if request.headers.get("Sec-Fetch-Site") == "cross-site":
        return {"error": "Submit the track from Riff."}, 403
    if not slots.acquire(blocking=False):
        return {"error": "A track is already processing. Try again shortly."}, 429
    try:
        rate = request.form.get("bitrate")
        if rate not in {"128", "192", "256", "320"}:
            return {"error": "Choose a supported bitrate."}, 400
        with TemporaryDirectory() as folder:
            source = Path(folder, "source")
            output = Path(folder, "track.mp3")
            if "file" in request.files:
                upload = request.files["file"]
                title = Path(upload.filename or "Audio").stem
                upload.save(source)
            else:
                track = video_id(request.form.get("url", ""))
                if not track:
                    return {"error": "Use an HTTPS link to one YouTube Music track or YouTube video."}, 400
                title = import_track(track, folder, source)
            if source.stat().st_size > limit:
                return {"error": "Choose a track under 50 MB."}, 413
            # Only allow self-contained media. Disable playlist and network protocols.
            result = subprocess.run([
                "ffmpeg", "-nostdin", "-v", "error", "-protocol_whitelist", "file",
                "-format_whitelist", "mov,mp4,m4a,3gp,3g2,mj2,matroska,webm,wav,flac,ogg,aac,mp3,aiff,asf,avi,flv,mpeg,mpegts",
                "-i", str(source), "-map", "0:a:0", "-map_metadata", "-1",
                "-vn", "-c:a", "libmp3lame", "-ac", "2", "-ar", "44100",
                "-b:a", rate+"k", "-metadata", "title="+title[:180], str(output)
            ], timeout=180, stderr=subprocess.DEVNULL)
            if result.returncode or not output.exists() or output.stat().st_size < 512:
                return {"error": "No usable audio found. Try WAV, MP3, FLAC, M4A, MP4 or WebM."}, 422
            name = re.sub(r'[\\/:*?"<>|\x00-\x1f]', "_", title).strip()[:120] or "Track"
            # Let the response close the stream independently of directory cleanup on Windows.
            stream = TemporaryFile()
            with output.open("rb") as encoded:
                copyfileobj(encoded, stream)
            stream.seek(0)
            response = send_file(stream, mimetype="audio/mpeg", as_attachment=True,
                                 download_name="track.mp3", conditional=False, etag=False)
            response.content_length = output.stat().st_size
            response.headers["X-Track-Name"] = quote(name+".mp3")
            response.headers["Cache-Control"] = "no-store"
            return response
    except ValueError as exc:
        return {"error": str(exc)}, 422
    except subprocess.TimeoutExpired:
        return {"error": "Conversion timed out. Try a shorter track."}, 504
    except FileNotFoundError:
        return {"error": "Check that FFmpeg is installed on the server."}, 500
    finally:
        slots.release()


if __name__ == "__main__":
    serve(app, host="0.0.0.0" if hosted or "--cloud" in sys.argv else "127.0.0.1",
          port=int(os.environ.get("PORT", "3000")) if hosted else 3000, max_request_body_size=limit+65536, threads=6, channel_timeout=360)
