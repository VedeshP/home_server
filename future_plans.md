# Future Feature Plans

## Continuous Episode Playback (VLC Queue)

**Goal:** Allow users to binge-watch series by automatically playing the next episode in VLC when the current one finishes, without having to back out to the TV app.

**How it works:**
VLC natively understands playlists (like `.m3u` files). We can trick VLC into acting like Netflix's "Auto Play Next Episode" feature by handing it a dynamically generated playlist instead of a single video file.

### 1. Backend: Dynamic Playlist Endpoint
Create a new endpoint in the FastAPI backend: 
`GET /api/v1/tv/media/{series_id}/playlist.m3u`

When the TV app calls this, it will pass the ID of the episode you just clicked on. The backend will:
1. Find that episode and all subsequent episodes in the series by querying the database.
2. Generate a standard M3U text file containing the direct streaming URLs for all those remaining episodes.
3. Return it to the app with the correct `Content-Type` (e.g., `application/vnd.apple.mpegurl`).

### 2. Frontend (Android TV App): Launching the Playlist
In `AppNavigation.kt`, when an episode is clicked, instead of passing the raw `.mkv` URL to the `VlcLauncher`, pass the new `/playlist.m3u` URL.

VLC will open the URL, see that it's a playlist, and start playing the first item (the episode that was clicked). When that video finishes, VLC will automatically proceed to the next item in the playlist without any user interaction.
