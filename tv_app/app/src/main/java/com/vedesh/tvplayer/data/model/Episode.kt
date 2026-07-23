package com.vedesh.tvplayer.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class Episode(
    val id: String = "",
    @SerialName("media_id") val mediaId: String = "",
    @SerialName("season_number") val seasonNumber: Int = 0,
    @SerialName("episode_number") val episodeNumber: Int = 0,
    val title: String = "",
    val overview: String = "",
    @SerialName("thumbnail_path") val thumbnailPath: String? = null,
    @SerialName("file_path") val filePath: String? = null,
    @SerialName("hls_ready") val hlsReady: Boolean = false
) {
    val displayTitle: String
        get() = title.ifEmpty { "Episode $episodeNumber" }

    val episodeLabel: String
        get() = "S${seasonNumber.toString().padStart(2, '0')}E${episodeNumber.toString().padStart(2, '0')}"
}
