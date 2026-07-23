package com.vedesh.tvplayer.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class ProgressUpdate(
    @SerialName("media_id") val mediaId: String? = null,
    @SerialName("episode_id") val episodeId: String? = null,
    @SerialName("progress_sec") val progressSec: Float = 0f,
    @SerialName("duration_sec") val durationSec: Float = 0f
)

@Serializable
data class ProgressResponse(
    val id: String = "",
    @SerialName("media_id") val mediaId: String? = null,
    @SerialName("episode_id") val episodeId: String? = null,
    @SerialName("progress_sec") val progressSec: Float = 0f,
    @SerialName("duration_sec") val durationSec: Float = 0f,
    @SerialName("updated_at") val updatedAt: String? = null
)
