package com.vedesh.mobileserver.data.local

import androidx.room.Dao
import androidx.room.Insert
import androidx.room.OnConflictStrategy
import androidx.room.Query
import androidx.room.Update

@Dao
interface MediaDao {
    @Query("SELECT * FROM media ORDER BY added_at DESC")
    suspend fun getAllMedia(): List<MediaEntity>

    @Query("SELECT * FROM media WHERE id = :id")
    suspend fun getMediaById(id: String): MediaEntity?

    @Query("SELECT * FROM media WHERE type = :type ORDER BY added_at DESC")
    suspend fun getMediaByType(type: String): List<MediaEntity>

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertMedia(media: MediaEntity)

    @Query("DELETE FROM media WHERE id = :id")
    suspend fun deleteMedia(id: String)
    
    // Episodes
    @Query("SELECT * FROM episodes WHERE media_id = :mediaId ORDER BY season_number ASC, episode_number ASC")
    suspend fun getEpisodesForMedia(mediaId: String): List<EpisodeEntity>

    @Query("SELECT * FROM episodes WHERE id = :id")
    suspend fun getEpisodeById(id: String): EpisodeEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertEpisode(episode: EpisodeEntity)

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertEpisodes(episodes: List<EpisodeEntity>)

    // Progress
    @Query("SELECT * FROM playback_progress WHERE media_id = :mediaId")
    suspend fun getProgressForMedia(mediaId: String): PlaybackProgressEntity?

    @Query("SELECT * FROM playback_progress WHERE episode_id = :episodeId")
    suspend fun getProgressForEpisode(episodeId: String): PlaybackProgressEntity?

    @Insert(onConflict = OnConflictStrategy.REPLACE)
    suspend fun insertProgress(progress: PlaybackProgressEntity)
    
    @Query("SELECT m.* FROM media m INNER JOIN playback_progress p ON p.media_id = m.id ORDER BY p.updated_at DESC LIMIT 20")
    suspend fun getContinueWatchingMedia(): List<MediaEntity>
}
