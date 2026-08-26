package com.vedesh.mobileserver.data.local

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "media")
data class MediaEntity(
    @PrimaryKey val id: String,
    val tmdb_id: Int,
    val type: String, // "MOVIE" or "SERIES"
    val title: String,
    val overview: String,
    val rating: Float,
    val release_year: Int,
    val poster_path: String,
    val backdrop_path: String,
    val file_path: String?,
    val hls_ready: Boolean,
    val added_at: Long
)
