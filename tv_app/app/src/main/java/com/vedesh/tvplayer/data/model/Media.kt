package com.vedesh.tvplayer.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class Media(
    val id: String = "",
    @SerialName("tmdb_id") val tmdbId: Int = 0,
    val type: String = "",
    val title: String = "",
    val overview: String = "",
    val rating: Float = 0f,
    @SerialName("release_year") val releaseYear: Int = 0,
    @SerialName("poster_path") val posterPath: String? = null,
    @SerialName("backdrop_path") val backdropPath: String? = null,
    @SerialName("file_path") val filePath: String? = null,
    @SerialName("hls_ready") val hlsReady: Boolean = false,
    @SerialName("raw_url") val rawUrl: String? = null,
    @SerialName("hls_url") val hlsUrl: String? = null,
    @SerialName("added_at") val addedAt: String? = null
) {
    val isMovie: Boolean get() = type.equals("MOVIE", ignoreCase = true)
    val isSeries: Boolean get() = type.equals("SERIES", ignoreCase = true)
    val displayType: String get() = if (isMovie) "Movie" else "Series"
    val displayRating: String get() = if (rating > 0) String.format("%.1f", rating) else "NR"
    val displayYear: String get() = if (releaseYear > 0) releaseYear.toString() else ""
}
