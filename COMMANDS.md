# Commands — Setup & Run

Everything below assumes: **Windows + Docker Desktop** (WSL2 engine), project folder `home-server/`.

## 0. One-time setup

```bash
# From the home-server/ root
cp .env.example .env
```

Open `.env` and set your real TMDB key:

```
TMDB_API_KEY=your_real_key_from_themoviedb.org
```

Get a free key at https://www.themoviedb.org/settings/api (API Read Access Token / v3 auth key).

## 1. Build & start everything

```bash
docker-compose up -d --build
```

This starts 4 containers: `api` (FastAPI :8000), `worker` (Celery), `redis` (:6379), `nginx` (:8080).

Check they're all up:

```bash
docker-compose ps
```

## 2. Verify the API is alive

```bash
curl http://localhost:8000/
# -> {"status":"ok","service":"home-media-server-api"}
```

Interactive API docs (Swagger UI): **http://localhost:8000/docs**

## 3. Watch logs

```bash
docker-compose logs -f api
docker-compose logs -f worker      # watch ffmpeg transcode progress/errors here
docker-compose logs -f             # everything
```

## 4. Put files where the containers can see them

Drop your test files into:

```
server_data/raw_movies/     <- movie .mkv files
server_data/raw_series/     <- series .mkv files (organize however you like)
```

Inside the containers these appear at `/app/media/raw_movies` and `/app/media/raw_series`.

> To use your real Windows drive instead of the local `server_data` folder, edit
> `docker-compose.yml` and replace the `./server_data/raw_movies:...` line with, e.g.:
> `- D:\Movies:/app/media/raw_movies:ro`

## 5. Try the workflow end-to-end (curl examples)

**Search TMDB for a movie:**

```bash
curl "http://localhost:8000/api/admin/search?query=Inception&type=movie"
```

**Ingest it** (use the `tmdb_id` from the search result above, and a real path
that exists inside the container, e.g. `/app/media/raw_movies/inception.mkv`):

```bash
curl -X POST http://localhost:8000/api/admin/ingest/movie \
  -H "Content-Type: application/json" \
  -d '{"tmdb_id": 27205, "file_path": "/app/media/raw_movies/inception.mkv"}'
```

This immediately returns the new `Media` row and queues a Celery job that
transcodes the file to HLS in the background. Watch `docker-compose logs -f worker`
to see it run; `hls_ready` flips to `true` when it's done.

**Ingest a series (cover row), then map episodes:**

```bash
curl -X POST http://localhost:8000/api/admin/ingest/series \
  -H "Content-Type: application/json" \
  -d '{"tmdb_id": 1396}'   # Breaking Bad

# grab the returned "id" as SERIES_MEDIA_ID, then:

curl -X POST http://localhost:8000/api/admin/series/SERIES_MEDIA_ID/episodes/map \
  -H "Content-Type: application/json" \
  -d '{"season_number": 1, "episode_number": 1, "file_path": "/app/media/raw_series/bb/s01e01.mkv"}'

# or map a whole batch at once:
curl -X POST http://localhost:8000/api/admin/series/SERIES_MEDIA_ID/episodes/bulk-map \
  -H "Content-Type: application/json" \
  -d '{"mapping": {"S01E01": "/app/media/raw_series/bb/s01e01.mkv", "S01E02": "/app/media/raw_series/bb/s01e02.mkv"}}'
```

**TV app home screen:**

```bash
curl http://localhost:8000/api/tv/home
```

**Stream a transcoded file** (once `hls_ready: true`), via Nginx:

```
http://localhost:8080/media/{media_id}/playlist.m3u8
```

## 6. Rebuilding after changing requirements.txt / Dockerfile

```bash
docker-compose up -d --build
```

(Plain code edits under `backend/app` hot-reload automatically — `uvicorn --reload` is on.)

## 7. Stopping / resetting

```bash
docker-compose down          # stop containers, keep data
docker-compose down -v       # stop + remove named volumes (server_data/ is a bind mount, so your files are untouched either way)
```

To fully wipe the database and start over:

```bash
docker-compose down
rm server_data/db/data.db
docker-compose up -d
```

## 8. Opening the server to your TV / phone on the same Wi-Fi

```powershell
ipconfig            # find your IPv4 address, e.g. 192.168.0.45
```

Then in Windows Defender Firewall → Advanced Settings → Inbound Rules, allow
TCP ports `8000` and `8080`. Point your TV/phone browser or app at:

```
http://192.168.0.45:8080/api/tv/home
```

## Endpoint reference

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/admin/search?query=&type=movie|series` | Search TMDB |
| POST | `/api/admin/ingest/movie` | Ingest a movie by tmdb_id + file_path |
| POST | `/api/admin/ingest/series` | Create the SERIES cover row |
| GET | `/api/admin/tmdb/{tmdb_id}/season/{season_number}` | TMDB's episode list for a season |
| POST | `/api/admin/series/{media_id}/episodes/map` | Map one episode to a file |
| POST | `/api/admin/series/{media_id}/episodes/bulk-map` | Map many episodes at once |
| GET | `/api/admin/media` | List everything (admin panel table) |
| DELETE | `/api/admin/media/{media_id}` | Delete a media row + its episodes |
| GET | `/api/tv/home` | Recently added + continue watching |
| GET | `/api/tv/search?query=` | Search your local library |
| GET | `/api/tv/media/{media_id}` | Full details for one movie/series |
| GET | `/api/tv/media/{media_id}/episodes` | Episodes for a series, sorted |
| POST | `/api/tv/progress` | Upsert playback progress |
| GET | `/api/tv/continue-watching` | Continue-watching row |
