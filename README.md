# home_server

## Overview
This project provides a home‑server streaming platform with support for both **Transcode Ingest** (the existing workflow) and **Direct Play** (new workflow). Direct Play streams the original container files (e.g., MKV/MP4) directly to the client without transcoding, drastically reducing storage and CPU overhead while providing seamless seeking.

---

## Direct Play vs Transcode Ingest

| Feature | Direct Play | Transcode Ingest |
|---------|-------------|------------------|
| **Storage** | Stores original media files only; no extra HLS segments. | Stores original files **and** generated HLS `.ts` segments (extra storage). |
| **CPU usage** | No transcoding on ingest; only on‑the‑fly if client cannot decode the container. | Media is transcoded to HLS during ingest, consuming CPU each time. |
| **Seeking** | Files are served via Nginx with `Accept‑Ranges: bytes`; VLC or any modern player can seek instantly to any timestamp. | Seeking is limited to HLS segment boundaries; backward seeks may require re‑fetching previous segments. |
| **Latency** | Immediate playback start – the client receives the raw file instantly. | Slight latency while the backend prepares HLS playlist/segments. |
| **Use‑case** | Large libraries where storage and CPU are premium, and clients (VLC, Plex, Jellyfin, etc.) support direct playback. | Environments where you need to guarantee compatibility across all devices (e.g., older phones). |

---

## Enabling Direct Play

1. **Ingest UI** – In the Admin UI (`frontend‑admin`), a **Direct ingest** checkbox is now available when adding a movie. Enabling it sends the `direct: true` flag to the backend, skipping the HLS transcoding step.
2. **Backend** – The endpoint `/admin/ingest/movie` accepts an optional `direct` boolean. When true, the service stores the file path and creates a `raw_url` that points to the Nginx‑served location.
3. **Nginx Configuration** – The server must expose the raw media directory with byte‑range support:
   ```nginx
   location /raw/movies/ {
       alias /app/media/raw_movies/;   # Adjust to your Docker volume path
       autoindex on;
       add_header Accept-Ranges bytes;
       # Serve proper MIME types for .mkv and .mp4
       types { video/mp4 mp4; video/x-matroska mkv; }
   }
   location /raw/series/ {
       alias /app/media/raw_series/;
       autoindex on;
       add_header Accept-Ranges bytes;
       types { video/mp4 mp4; video/x-matroska mkv; }
   }
   ```
   The `add_header Accept-Ranges bytes;` directive is crucial for seamless seeking.
4. **Client Playback** – `frontend_tv` now prefers `raw_url` returned from the TV API. If present, it launches the native player (VLC/Capacitor) directly, bypassing HLS.

---

## Diagnostic Script – `check_mkv.sh`

A helper script lives at the project root:
```bash
#!/usr/bin/env bash
# Usage: ./check_mkv.sh /path/to/file.mkv
# Reports keyframe interval and whether the file is seek‑friendly.
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,codec_type,nb_frames,avg_frame_rate -of default=noprint_wrappers=1:nokey=1 "$1"
```
Run this on any MKV before ingesting to ensure it contains frequent keyframes (e.g., every 2‑5 seconds) for smooth seeking when played directly.

---

## Workflow Summary
1. **Add Media** – Use Admin UI → *Add Movie* → tick **Direct ingest** if you want raw playback.
2. **Backend** – Stores the file path, creates a `raw_url` (`/raw/movies/<filename>`).
3. **Nginx** – Serves the file with byte‑range support.
4. **Client** – Receives `raw_url` and plays it directly via VLC/Capacitor.
5. **Fallback** – If `direct` is false (or omitted), the classic HLS transcoding pipeline runs.

---

## Future Work
- Implement a similar **Direct ingest** toggle for series (currently only movies support it).
- Add UI to allow per‑episode direct play for series.
- Extend documentation with performance benchmarks.

---

*Feel free to adjust the Nginx paths to match your Docker volume layout.*
