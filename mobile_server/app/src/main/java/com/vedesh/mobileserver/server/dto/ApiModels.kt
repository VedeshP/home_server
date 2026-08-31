package com.vedesh.mobileserver.server.dto

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class MediaDto(
    val id: String,
    val tmdb_id: Int,
    val type: String,
    val title: String,
    val overview: String,
    val rating: Float,
    val release_year: Int,
    val poster_path: String,
    val backdrop_path: String,
    val file_path: String? = null,
    val hls_ready: Boolean,
    val duration_sec: Int = 0,
    val progress_sec: Int = 0
)

@Serializable
data class EpisodeDto(
    val id: String,
    val season_number: Int,
    val episode_number: Int,
    val title: String,
    val overview: String,
    val thumbnail_path: String,
    val file_path: String? = null,
    val hls_ready: Boolean,
    val duration_sec: Int = 0,
    val progress_sec: Int = 0
)

@Serializable
data class HomeResponse(
    @SerialName("recently_added") val recentlyAdded: List<MediaDto>,
    @SerialName("continue_watching") val continueWatching: List<MediaDto>,
    @SerialName("movies") val movies: List<MediaDto>,
    @SerialName("series") val series: List<MediaDto>
)

@Serializable
data class MediaDetailsResponse(
    val media: MediaDto,
    val episodes: List<EpisodeDto>? = null
)

@Serializable
data class ProgressUpdateDto(
    @SerialName("media_id") val mediaId: String? = null,
    @SerialName("episode_id") val episodeId: String? = null,
    @SerialName("progress_sec") val progressSec: Float = 0f,
    @SerialName("duration_sec") val durationSec: Float = 0f
)

@Serializable
data class ProgressResponseDto(
    val status: String
)
