package com.vedesh.mobileserver.server

import com.vedesh.mobileserver.data.local.MediaDao
import com.vedesh.mobileserver.data.local.MediaEntity
import com.vedesh.mobileserver.data.local.EpisodeEntity
import com.vedesh.mobileserver.server.dto.*
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.call
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.routing.route
import io.ktor.server.request.receive
import com.vedesh.mobileserver.data.local.PlaybackProgressEntity

fun Route.mediaRoutes(mediaDao: MediaDao) {
    route("/api/tv") {
        
        get("/home") {
            val allMedia = mediaDao.getAllMedia()
            
            // Get recently added (max 10)
            val recentlyAdded = allMedia.take(10).map { it.toDto(mediaDao) }
            
            // Get Movies (max 20)
            val movies = allMedia.filter { it.type == "MOVIE" }.take(20).map { it.toDto(mediaDao) }
            
            // Get Series (max 20)
            val series = allMedia.filter { it.type == "SERIES" }.take(20).map { it.toDto(mediaDao) }
            
            // Continue Watching
            val continueWatchingEntities = mediaDao.getContinueWatchingMedia()
            val continueWatching = continueWatchingEntities.map { it.toDto(mediaDao) }
            
            call.respond(
                HomeResponse(
                    recentlyAdded = recentlyAdded,
                    continueWatching = continueWatching,
                    movies = movies,
                    series = series
                )
            )
        }
        
        get("/media/{id}") {
            val id = call.parameters["id"] ?: return@get call.respond(HttpStatusCode.BadRequest)
            
            val mediaEntity = mediaDao.getMediaById(id) ?: return@get call.respond(HttpStatusCode.NotFound)
            
            val mediaDto = mediaEntity.toDto(mediaDao)
            
            call.respond(mediaDto)
        }
        
        get("/media/{id}/episodes") {
            val id = call.parameters["id"] ?: return@get call.respond(HttpStatusCode.BadRequest)
            
            val mediaEntity = mediaDao.getMediaById(id) ?: return@get call.respond(HttpStatusCode.NotFound)
            
            if (mediaEntity.type != "SERIES") {
                return@get call.respond(emptyList<EpisodeDto>())
            }
            
            val episodes = mediaDao.getEpisodesForMedia(mediaEntity.id)
            val episodesDto = episodes.map { ep ->
                val progress = mediaDao.getProgressForEpisode(ep.id)
                EpisodeDto(
                    id = ep.id,
                    season_number = ep.season_number,
                    episode_number = ep.episode_number,
                    title = ep.title,
                    overview = ep.overview,
                    thumbnail_path = ep.thumbnail_path,
                    file_path = ep.file_path,
                    hls_ready = ep.hls_ready,
                    duration_sec = progress?.duration_sec ?: 0,
                    progress_sec = progress?.progress_sec ?: 0
                )
            }
            
            call.respond(episodesDto)
        }
        
        get("/continue-watching") {
            val continueWatchingEntities = mediaDao.getContinueWatchingMedia()
            val continueWatching = continueWatchingEntities.map { it.toDto(mediaDao) }
            call.respond(continueWatching)
        }
        
        post("/progress") {
            val progressUpdate = call.receive<ProgressUpdateDto>()
            val progressEntity = PlaybackProgressEntity(
                id = progressUpdate.episodeId ?: progressUpdate.mediaId ?: java.util.UUID.randomUUID().toString(),
                media_id = progressUpdate.mediaId,
                episode_id = progressUpdate.episodeId,
                progress_sec = progressUpdate.progressSec.toInt(),
                duration_sec = progressUpdate.durationSec.toInt(),
                updated_at = System.currentTimeMillis()
            )
            mediaDao.insertProgress(progressEntity)
            
            call.respond(ProgressResponseDto(status = "success"))
        }
    }
}

suspend fun MediaEntity.toDto(mediaDao: MediaDao): MediaDto {
    val progress = mediaDao.getProgressForMedia(this.id)
    return MediaDto(
        id = this.id,
        tmdb_id = this.tmdb_id,
        type = this.type,
        title = this.title,
        overview = this.overview,
        rating = this.rating,
        release_year = this.release_year,
        poster_path = this.poster_path,
        backdrop_path = this.backdrop_path,
        file_path = this.file_path,
        hls_ready = this.hls_ready,
        duration_sec = progress?.duration_sec ?: 0,
        progress_sec = progress?.progress_sec ?: 0
    )
}
