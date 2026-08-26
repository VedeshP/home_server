package com.vedesh.mobileserver.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "episodes")
data class EpisodeEntity(
    @PrimaryKey val id: String,
    val media_id: String,
    val season_number: Int,
    val episode_number: Int,
    val title: String,
    val overview: String,
    val thumbnail_path: String,
    val file_path: String?,
    val hls_ready: Boolean,
    val added_at: Long
)
