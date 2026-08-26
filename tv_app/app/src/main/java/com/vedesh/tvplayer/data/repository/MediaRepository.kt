package com.vedesh.tvplayer.data.repository

import com.vedesh.tvplayer.data.api.RetrofitClient
import com.vedesh.tvplayer.data.model.Episode
import com.vedesh.tvplayer.data.model.HomeResponse
import com.vedesh.tvplayer.data.model.Media
import com.vedesh.tvplayer.data.model.ProgressUpdate

class MediaRepository {

    private val api get() = RetrofitClient.api

    suspend fun getHome(): Result<HomeResponse> = runCatching {
        api.getHome()
    }

    suspend fun search(query: String): Result<List<Media>> = runCatching {
        api.search(query)
    }

    suspend fun getMedia(mediaId: String): Result<Media> = runCatching {
        api.getMedia(mediaId)
    }

    suspend fun getEpisodes(mediaId: String): Result<List<Episode>> = runCatching {
        api.getEpisodes(mediaId)
    }

    suspend fun updateProgress(progress: ProgressUpdate): Result<Unit> = runCatching {
        api.updateProgress(progress)
        Unit
    }

    suspend fun getContinueWatching(): Result<List<Media>> = runCatching {
        api.getContinueWatching()
    }

    /**
     * Constructs the image URL for a media item's poster or backdrop.
     * The backend stores paths like "/app/media/data/images/27205_poster.jpg"
     * and nginx serves images at /images/{filename}
     */
    fun getImageUrl(path: String?): String? {
        if (path.isNullOrBlank()) return null
        val filename = path.substringAfterLast("/")
        return "${RetrofitClient.mediaBaseUrl}/images/$filename"
    }

    /**
     * Constructs the video URL for playback.
     * Priority: raw_url > hls_url > constructed HLS URL
     */
    fun getVideoUrl(media: Media): String? {
        // 1. Direct raw file URL (preferred — VLC handles natively)
        media.filePath?.let { path ->
            if (path.startsWith("/storage/") || path.startsWith("/data/")) {
                // This is the Mobile Server. Use the dedicated play endpoint.
                return "${RetrofitClient.mediaBaseUrl}/media/${media.id}/play"
            }
            
            // The backend returns file_path like /app/media/raw_series/...
            val urlPath = path
                .replace("/app/media/raw_series/", "/raw/series/")
                .replace("/app/media/raw_movies/", "/raw/movies/")
            val encodedPath = android.net.Uri.encode(urlPath, "/")
            return "${RetrofitClient.mediaBaseUrl}$encodedPath"
        }

        media.rawUrl?.let { rawUrl ->
            // The backend returns /raw/raw_movies/... but nginx expects /raw/movies/...
            val fixedUrl = rawUrl
                .replace("/raw/raw_movies/", "/raw/movies/")
                .replace("/raw/raw_series/", "/raw/series/")
            val encodedPath = android.net.Uri.encode(fixedUrl, "/")
            return "${RetrofitClient.mediaBaseUrl}$encodedPath"
        }

        // 2. HLS URL
        if (media.hlsReady) {
            return "${RetrofitClient.mediaBaseUrl}/media/${media.id}/playlist.m3u8"
        }

        return null
    }

    /**
     * Constructs the video URL for an episode.
     */
    fun getEpisodeVideoUrl(episode: Episode): String? {
        // Episode raw file serving via nginx
        episode.filePath?.let { path ->
            if (path.startsWith("/storage/") || path.startsWith("/data/")) {
                // This is the Mobile Server. Use the dedicated play endpoint.
                return "${RetrofitClient.mediaBaseUrl}/media/${episode.id}/play"
            }
            
            // file_path is like /app/media/raw_series/show/s01e01.mkv
            // Nginx expects /raw/series/show/s01e01.mkv
            val urlPath = path
                .replace("/app/media/raw_series/", "/raw/series/")
                .replace("/app/media/raw_movies/", "/raw/movies/")
            val encodedPath = android.net.Uri.encode(urlPath, "/")
            return "${RetrofitClient.mediaBaseUrl}$encodedPath"
        }

        // HLS fallback
        if (episode.hlsReady) {
            return "${RetrofitClient.mediaBaseUrl}/media/episodes/${episode.id}/playlist.m3u8"
        }

        return null
    }

    /**
     * Gets the thumbnail URL for an episode.
     */
    fun getEpisodeThumbnailUrl(episode: Episode): String? {
        return getImageUrl(episode.thumbnailPath)
    }
}
