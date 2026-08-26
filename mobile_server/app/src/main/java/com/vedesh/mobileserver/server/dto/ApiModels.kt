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
