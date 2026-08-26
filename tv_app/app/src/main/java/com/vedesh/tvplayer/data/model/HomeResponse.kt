package com.vedesh.tvplayer.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class HomeResponse(
    @SerialName("recently_added") val recentlyAdded: List<Media> = emptyList(),
    @SerialName("continue_watching") val continueWatching: List<Media> = emptyList(),
    @SerialName("movies") val movies: List<Media> = emptyList(),
    @SerialName("series") val series: List<Media> = emptyList()
)
