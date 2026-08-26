package com.vedesh.mobileserver.server

import com.vedesh.mobileserver.data.local.MediaDao
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.call
import io.ktor.server.response.respond
import io.ktor.server.response.respondFile
import io.ktor.server.routing.Route
import io.ktor.server.routing.get
import java.io.File

fun Route.streamRoutes(mediaDao: MediaDao) {
    get("/images/{filename}") {
        val filename = call.parameters["filename"] ?: return@get call.respond(HttpStatusCode.BadRequest)
        // In IngestRepository, posters are saved to context.filesDir / "posters"
        // But we don't have context here. Wait, media.poster_path stores the absolute path!
        // We need to look up the media by poster_path? No, we can just serve the absolute path if passed.
        // Actually, the filename is just the basename. Let's find any media with that basename.
        val allMedia = mediaDao.getAllMedia()
        val media = allMedia.find { it.poster_path?.endsWith(filename) == true || it.backdrop_path?.endsWith(filename) == true }
        if (media != null) {
            val path = if (media.poster_path?.endsWith(filename) == true) media.poster_path else media.backdrop_path
            if (path != null) {
                call.respondFile(File(path))
                return@get
            }
        }
        
        // Fallback: If not found in media, it might be an episode thumbnail, but we don't have a direct query for it.
        // We'll just return 404.
        call.respond(HttpStatusCode.NotFound)
    }

    get("/media/{id}/play") {
        val id = call.parameters["id"] ?: return@get call.respond(HttpStatusCode.BadRequest)
        
        // This could be a movie ID or an episode ID. We will check both.
        var filePath: String? = null
        
        val movie = mediaDao.getMediaById(id)
        if (movie != null && movie.type == "MOVIE") {
            filePath = movie.file_path
        } else {
            val episode = mediaDao.getEpisodeById(id)
            if (episode != null) {
                filePath = episode.file_path
            }
        }

        if (filePath == null) {
            call.respond(HttpStatusCode.NotFound, "Media not found or has no file path")
            return@get
        }

        val file = File(filePath)
        if (!file.exists()) {
            call.respond(HttpStatusCode.NotFound, "File does not exist on disk")
            return@get
        }

        // Ktor's respondFile automatically handles HTTP 206 Partial Content Range Requests
        // using Zero-Copy transferTo() via Netty!
        call.respondFile(file)
    }
}
