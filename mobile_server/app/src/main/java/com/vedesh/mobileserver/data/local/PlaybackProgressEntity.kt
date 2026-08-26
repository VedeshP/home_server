package com.vedesh.mobileserver.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "playback_progress")
data class PlaybackProgressEntity(
    @PrimaryKey val id: String,
    val media_id: String?,
    val episode_id: String?,
    val progress_sec: Int,
    val duration_sec: Int,
    val updated_at: Long
)
