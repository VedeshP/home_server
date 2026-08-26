package com.vedesh.mobileserver.repository

import android.content.Context
import com.vedesh.mobileserver.data.local.AppDatabase
import com.vedesh.mobileserver.data.local.MediaEntity
import com.vedesh.mobileserver.network.TmdbClient
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.File
import java.io.FileOutputStream
import java.net.URL
import java.util.UUID

class IngestRepository(private val context: Context) {
    private val mediaDao = AppDatabase.getDatabase(context).mediaDao()
    private val tmdbService = TmdbClient.apiService
    private val settingsManager = com.vedesh.mobileserver.data.local.SettingsManager(context)

    suspend fun ingestMovie(tmdbId: Int, filePath: String): Boolean {
        val apiKey = settingsManager.getTmdbApiKey()
        if (apiKey.isNullOrEmpty()) {
            throw Exception("TMDB API Key is not set")
        }

        return withContext(Dispatchers.IO) {
            try {
                // 1. Fetch TMDB Details
                val details = tmdbService.getMovieDetails(movieId = tmdbId, apiKey = apiKey)
                
                // 2. Download Images to local app storage
                val posterPath = downloadImage(details.posterPath)
                val backdropPath = downloadImage(details.backdropPath)
                
                // 3. Save to Database
                val media = MediaEntity(
                    id = UUID.randomUUID().toString(),
                    tmdb_id = details.id,
                    type = "MOVIE",
                    title = details.title,
                    overview = details.overview,
                    rating = details.voteAverage,
                    release_year = details.releaseDate.substringBefore("-").toIntOrNull() ?: 0,
                    poster_path = posterPath ?: "",
                    backdrop_path = backdropPath ?: "",
                    file_path = filePath,
                    hls_ready = false, // Direct play, no transcoding
                    added_at = System.currentTimeMillis()
                )
                
                mediaDao.insertMedia(media)
                true
            } catch (e: Exception) {
                e.printStackTrace()
                false
            }
        }
    }

    private suspend fun downloadImage(tmdbPath: String?): String? {
        if (tmdbPath == null) return null
        
        return withContext(Dispatchers.IO) {
            try {
                val imageUrl = "https://image.tmdb.org/t/p/w500$tmdbPath"
                val connection = URL(imageUrl).openConnection()
                connection.connect()
                
                val inputStream = connection.getInputStream()
                
                // Save to app's private files directory (or public, depending on needs)
                val imagesDir = File(context.filesDir, "images")
                if (!imagesDir.exists()) {
                    imagesDir.mkdirs()
                }
                
                val fileName = tmdbPath.removePrefix("/")
                val file = File(imagesDir, fileName)
                
                val outputStream = FileOutputStream(file)
                inputStream.copyTo(outputStream)
                
                outputStream.close()
                inputStream.close()
                
                file.absolutePath
            } catch (e: Exception) {
                e.printStackTrace()
                null
            }
        }
    }
}
