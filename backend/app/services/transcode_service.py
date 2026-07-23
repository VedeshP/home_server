"""Celery tasks that shell out to FFmpeg. Registered against the shared
celery_app instance from app.core.celery_app.

Uses the stdlib sqlite3 module directly (instead of the async SQLAlchemy
engine used by FastAPI) because Celery tasks run in plain sync worker
processes - mixing them with asyncio engines is a common source of bugs.
"""
import json
import os
import shutil
import sqlite3
import subprocess
import logging

from app.core.celery_app import celery_app
from app.core.config import settings

logger = logging.getLogger(__name__)

# DATABASE_URL looks like: sqlite+aiosqlite:////app/media/data/data.db
DB_PATH = settings.DATABASE_URL.split("sqlite+aiosqlite:///")[-1]


def _display_track_name(stream: dict, index: int) -> str:
    tags = stream.get("tags") or {}
    title = tags.get("title")
    language = tags.get("language")
    if title:
        return title
    if language and language.lower() != "und":
        return language
    return f"Audio {index + 1}"


def _display_subtitle_name(stream: dict, index: int) -> str:
    tags = stream.get("tags") or {}
    title = tags.get("title")
    language = tags.get("language")
    if title:
        return title
    if language and language.lower() != "und":
        return language
    return f"Subtitle {index + 1}"


def _quote_playlist_attr(value: str) -> str:
    return value.replace("\\", "\\\\").replace('"', '\\"')


def _run_command(cmd: list[str], timeout: int) -> tuple[bool, str]:
    try:
        result = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        return False, "ffmpeg timed out"
    return result.returncode == 0, result.stderr[-4000:]


def _stream_copy_codec(stream: dict, expected_codec: str, transcode_codec: str) -> str:
    return "copy" if stream.get("codec_name") == expected_codec else transcode_codec


def _subtitle_duration(streams: dict) -> float:
    try:
        return max(float(streams.get("duration") or 0), 1.0)
    except (TypeError, ValueError):
        return 1.0


def _write_subtitle_playlist(output_dir: str, subtitle_index: int, duration: float) -> None:
    target_duration = max(int(duration) + 1, 1)
    lines = [
        "#EXTM3U",
        "#EXT-X-VERSION:3",
        f"#EXT-X-TARGETDURATION:{target_duration}",
        "#EXT-X-MEDIA-SEQUENCE:0",
        f"#EXTINF:{duration:.3f},",
        f"subtitle_{subtitle_index}.vtt",
        "#EXT-X-ENDLIST",
        "",
    ]
    with open(os.path.join(output_dir, f"subtitle_{subtitle_index}.m3u8"), "w", encoding="utf-8") as playlist:
        playlist.write("\n".join(lines))


def _append_subtitle_media(lines: list[str], subtitle_streams: list[dict], subtitle_indices: list[int]) -> None:
    default_subtitle = subtitle_indices[0] if subtitle_indices else -1
    for subtitle_index in subtitle_indices:
        stream = subtitle_streams[subtitle_index]
        tags = stream.get("tags") or {}
        language = tags.get("language", "und")
        name = _display_subtitle_name(stream, subtitle_index)
        attrs = [
            "TYPE=SUBTITLES",
            'GROUP-ID="subs"',
            f'NAME="{_quote_playlist_attr(name)}"',
            f'DEFAULT={"YES" if subtitle_index == default_subtitle else "NO"}',
            "AUTOSELECT=YES",
            f'URI="subtitle_{subtitle_index}.m3u8"',
        ]
        if language and language.lower() != "und":
            attrs.insert(4, f'LANGUAGE="{_quote_playlist_attr(language)}"')
        lines.append("#EXT-X-MEDIA:" + ",".join(attrs))


def _write_multi_audio_master(
    output_dir: str,
    audio_streams: list[dict],
    subtitle_streams: list[dict],
    subtitle_indices: list[int],
) -> None:
    audio_langs = [
        (stream.get("tags") or {}).get("language", "und")
        for stream in audio_streams
    ]
    default_audio = next(
        (i for i, lang in enumerate(audio_langs) if lang.lower() in ("eng", "en")),
        0,
    )

    lines = [
        "#EXTM3U",
        "#EXT-X-VERSION:3",
    ]

    for i, stream in enumerate(audio_streams):
        language = audio_langs[i]
        name = _display_track_name(stream, i)
        attrs = [
            'TYPE=AUDIO',
            'GROUP-ID="audio"',
            f'NAME="{_quote_playlist_attr(name)}"',
            f'DEFAULT={"YES" if i == default_audio else "NO"}',
            "AUTOSELECT=YES",
            f'URI="audio_{i}.m3u8"',
        ]
        if language and language.lower() != "und":
            attrs.insert(4, f'LANGUAGE="{_quote_playlist_attr(language)}"')
        lines.append("#EXT-X-MEDIA:" + ",".join(attrs))

    _append_subtitle_media(lines, subtitle_streams, subtitle_indices)

    # Build the #EXT-X-STREAM-INF line without backslashes in f-string
    stream_inf = f'#EXT-X-STREAM-INF:BANDWIDTH=1800000,AUDIO="audio"'
    if subtitle_indices:
        stream_inf += ',SUBTITLES="subs"'
    lines.append(stream_inf)
    lines.append("video.m3u8")
    lines.append("")

    with open(os.path.join(output_dir, "playlist.m3u8"), "w", encoding="utf-8") as playlist:
        playlist.write("\n".join(lines))


def _write_single_variant_master(
    output_dir: str,
    media_playlist: str,
    subtitle_streams: list[dict],
    subtitle_indices: list[int],
) -> None:
    lines = [
        "#EXTM3U",
        "#EXT-X-VERSION:3",
    ]
    _append_subtitle_media(lines, subtitle_streams, subtitle_indices)

    stream_attrs = ["BANDWIDTH=1800000"]
    if subtitle_indices:
        stream_attrs.append('SUBTITLES="subs"')

    lines += [
        "#EXT-X-STREAM-INF:" + ",".join(stream_attrs),
        media_playlist,
        "",
    ]
    with open(os.path.join(output_dir, "playlist.m3u8"), "w", encoding="utf-8") as playlist:
        playlist.write("\n".join(lines))


def _connect() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.execute("PRAGMA journal_mode=WAL;")  # avoid locking the DB while FastAPI also reads it
    return conn


def _probe_streams(input_path: str) -> dict:
    cmd = [
        "ffprobe", "-v", "error",
        "-print_format", "json",
        "-show_streams",
        "-show_format",
        input_path,
    ]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0 or not result.stdout:
        return {"audio": [], "subtitle": []}
    data = json.loads(result.stdout)
    video = [s for s in data.get("streams", []) if s.get("codec_type") == "video"]
    audio = [s for s in data.get("streams", []) if s.get("codec_type") == "audio"]
    subtitle = [s for s in data.get("streams", []) if s.get("codec_type") == "subtitle"]
    duration = (data.get("format") or {}).get("duration")
    return {"video": video, "audio": audio, "subtitle": subtitle, "duration": duration}


def _run_ffmpeg(input_path: str, output_dir: str) -> tuple[bool, str]:
    if os.path.isdir(output_dir):
        shutil.rmtree(output_dir)
    os.makedirs(output_dir, exist_ok=True)
    master_playlist = os.path.join(output_dir, "playlist.m3u8")

    streams = _probe_streams(input_path)
    audio_count = len(streams["audio"])
    subtitle_count = len(streams["subtitle"])
    duration = _subtitle_duration(streams)
    successful_subtitle_indices: list[int] = []

    if audio_count > 1:
        video_codec = _stream_copy_codec(streams.get("video", [{}])[0] if streams.get("video") else {}, "h264", "h264_qsv")
        video_cmd = [
            "ffmpeg", "-y", "-i", input_path,
            "-map", "0:v:0",
            "-an",
            "-c:v", video_codec,
        ]
        if video_codec != "copy":
            video_cmd += ["-preset", "ultrafast", "-crf", "22", "-threads", "14"]
        video_cmd += [
            "-f", "hls",
            "-hls_time", "8",
            "-hls_playlist_type", "vod",
            "-hls_list_size", "0",
            "-hls_flags", "independent_segments",
            "-hls_segment_filename", os.path.join(output_dir, "video_%03d.ts"),
            os.path.join(output_dir, "video.m3u8"),
        ]
        video_ok, video_err = _run_command(video_cmd, 60 * 60 * 6)
        if not video_ok:
            return False, video_err

        audio_errors = []
        for i in range(audio_count):
            audio_cmd = [
                "ffmpeg", "-y", "-i", input_path,
                "-map", f"0:a:{i}",
                "-vn",
                "-c:a", "aac", "-b:a", "128k",
            ]
            audio_cmd += [
                "-f", "hls",
                "-hls_time", "8",
                "-hls_playlist_type", "vod",
                "-hls_list_size", "0",
                "-hls_flags", "independent_segments",
                "-threads", "14",
                "-hls_segment_filename", os.path.join(output_dir, f"audio_{i}_%03d.ts"),
                os.path.join(output_dir, f"audio_{i}.m3u8"),
            ]
            audio_ok, audio_err = _run_command(audio_cmd, 60 * 60 * 2)
            if not audio_ok:
                audio_errors.append(audio_err)

        if audio_errors:
            return False, "\n".join(audio_errors)[-4000:]

        ffmpeg_failed = False
        ffmpeg_err = ""
    else:
        cmd = ["ffmpeg", "-y", "-i", input_path, "-map", "0:v:0"]

        if audio_count == 1:
            cmd += ["-map", "0:a:0"]
        else:
            cmd += ["-an"]

        video_codec = _stream_copy_codec(streams.get("video", [{}])[0] if streams.get("video") else {}, "h264", "libx264")
        cmd += ["-c:v", video_codec]
        if video_codec != "copy":
            cmd += ["-preset", "ultrafast", "-crf", "22", "-threads", "14"]

        if audio_count == 1:
            cmd += ["-c:a", "aac", "-b:a", "128k"]

        segment_pattern = os.path.join(output_dir, "segment_%03d.ts")
        playlist_name = "media.m3u8" if subtitle_count > 0 else "playlist.m3u8"
        cmd += [
            "-f", "hls",
            "-hls_time", "8",
            "-hls_playlist_type", "vod",
            "-hls_list_size", "0",
            "-hls_flags", "independent_segments",
            "-hls_segment_filename", segment_pattern,
            os.path.join(output_dir, playlist_name),
        ]

        ok, err = _run_command(cmd, 60 * 60 * 6)
        ffmpeg_failed = not ok
        ffmpeg_err = err if ffmpeg_failed else ""

    # Always try to extract subtitles into standalone WebVTT files when they exist.
    # Do this even if the main HLS run returned a non-zero code but produced usable outputs.
    if subtitle_count > 0:
        subtitle_errors = []
        processes = []
        for i in range(subtitle_count):
            subtitle_path = os.path.join(output_dir, f"subtitle_{i}.vtt")
            subtitle_cmd = [
                "ffmpeg", "-y", "-i", input_path,
                "-map", f"0:s:{i}",
                "-c:s", "webvtt",
                subtitle_path,
            ]
            # launch extraction in background
            proc = subprocess.Popen(subtitle_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            processes.append((i, proc))
        # wait for all subtitle processes
        for i, proc in processes:
            stdout, stderr = proc.communicate()
            if proc.returncode != 0:
                subtitle_errors.append(stderr[-1000:])
            else:
                _write_subtitle_playlist(output_dir, i, duration)
                successful_subtitle_indices.append(i)

        if subtitle_errors:
            sub_err = "\n".join(subtitle_errors)[-4000:]
            if ffmpeg_failed:
                # both failed - return combined context
                return False, ffmpeg_err + "\n" + sub_err
            # HLS succeeded but subtitle extraction failed - log and continue (don't mark overall failure)
            logger.warning(f"subtitle extraction failed for {input_path}: {sub_err}")

    if ffmpeg_failed:
        return False, ffmpeg_err

    if audio_count > 1:
        _write_multi_audio_master(
            output_dir,
            streams["audio"],
            streams["subtitle"],
            successful_subtitle_indices,
        )
    elif subtitle_count > 0:
        _write_single_variant_master(
            output_dir,
            "media.m3u8",
            streams["subtitle"],
            successful_subtitle_indices,
        )

    return True, ""


@celery_app.task(name="transcode.process_video", bind=True, max_retries=1)
def process_video(self, media_id: str):
    """Transcode a MOVIE's file_path into HLS and flip hls_ready=True."""
    conn = _connect()
    try:
        cur = conn.execute("SELECT file_path FROM media WHERE id = ?", (media_id,))
        row = cur.fetchone()
        if not row or not row[0]:
            logger.error(f"[process_video] media {media_id} has no file_path")
            return {"ok": False, "error": "no file_path"}

        file_path = row[0]
        output_dir = os.path.join(settings.HLS_OUTPUT_DIR, media_id)

        ok, err = _run_ffmpeg(file_path, output_dir)
        if ok:
            conn.execute("UPDATE media SET hls_ready = 1 WHERE id = ?", (media_id,))
            conn.commit()
            return {"ok": True, "media_id": media_id}
        else:
            logger.error(f"[process_video] ffmpeg failed for {media_id}: {err}")
            return {"ok": False, "error": err}
    finally:
        conn.close()


@celery_app.task(name="transcode.process_episode", bind=True, max_retries=1)
def process_episode(self, episode_id: str):
    """Transcode an EPISODE's file_path into HLS and flip hls_ready=True."""
    conn = _connect()
    try:
        cur = conn.execute("SELECT file_path FROM episodes WHERE id = ?", (episode_id,))
        row = cur.fetchone()
        if not row or not row[0]:
            logger.error(f"[process_episode] episode {episode_id} has no file_path")
            return {"ok": False, "error": "no file_path"}

        file_path = row[0]
        output_dir = os.path.join(settings.HLS_OUTPUT_DIR, "episodes", episode_id)

        ok, err = _run_ffmpeg(file_path, output_dir)
        if ok:
            conn.execute("UPDATE episodes SET hls_ready = 1 WHERE id = ?", (episode_id,))
            conn.commit()
            return {"ok": True, "episode_id": episode_id}
        else:
            logger.error(f"[process_episode] ffmpeg failed for {episode_id}: {err}")
            return {"ok": False, "error": err}
    finally:
        conn.close()

