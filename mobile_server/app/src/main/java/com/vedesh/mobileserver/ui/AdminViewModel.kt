package com.vedesh.mobileserver.ui

import android.app.Application
import android.os.Environment
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.viewModelScope
import com.vedesh.mobileserver.data.local.AppDatabase
import com.vedesh.mobileserver.data.local.SettingsManager
import com.vedesh.mobileserver.repository.IngestRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import java.io.File

class AdminViewModel(application: Application) : AndroidViewModel(application) {
    private val settingsManager = SettingsManager(application)
    private val ingestRepository = IngestRepository(application)
    private val mediaDao = AppDatabase.getDatabase(application).mediaDao()

    private val _tmdbApiKey = MutableStateFlow(settingsManager.getTmdbApiKey() ?: "")
    val tmdbApiKey: StateFlow<String> = _tmdbApiKey

    private val _unmappedFiles = MutableStateFlow<List<File>>(emptyList())
    val unmappedFiles: StateFlow<List<File>> = _unmappedFiles
    
    private val _ingestStatus = MutableStateFlow<String?>(null)
    val ingestStatus: StateFlow<String?> = _ingestStatus

    private val _ingestedMedia = MutableStateFlow<List<com.vedesh.mobileserver.data.local.MediaEntity>>(emptyList())
    val ingestedMedia: StateFlow<List<com.vedesh.mobileserver.data.local.MediaEntity>> = _ingestedMedia

    fun loadIngestedMedia() {
        viewModelScope.launch {
            _ingestedMedia.value = mediaDao.getAllMedia()
        }
    }
    
    fun deleteMedia(id: String) {
        viewModelScope.launch {
            mediaDao.deleteMedia(id)
            loadIngestedMedia()
        }
    }

    fun updateMedia(media: com.vedesh.mobileserver.data.local.MediaEntity) {
        viewModelScope.launch {
            mediaDao.insertMedia(media) // REPLACE acts as update
            loadIngestedMedia()
        }
    }

    fun saveApiKey(key: String) {
        settingsManager.setTmdbApiKey(key)
        _tmdbApiKey.value = key
    }

    fun scanForFiles() {
        viewModelScope.launch {
            _ingestStatus.value = "Scanning..."
            val moviesDir = File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_MOVIES), "HomeServer")
            if (!moviesDir.exists()) {
                val created = moviesDir.mkdirs()
                if (!created) {
                    _ingestStatus.value = "Failed to create directory: ${moviesDir.absolutePath}. Check permissions!"
                    return@launch
                }
            }
            
            // Get all MKV/MP4 files in the directory
            val files = moviesDir.listFiles()?.filter { 
                it.isFile && (it.extension.equals("mkv", true) || it.extension.equals("mp4", true)) 
            }
            
            if (files == null) {
                _ingestStatus.value = "Failed to read directory: ${moviesDir.absolutePath}. Check permissions!"
                return@launch
            }

            // Filter out files that are already mapped in the database
            val allMedia = mediaDao.getAllMedia()
            val mappedPaths = allMedia.mapNotNull { it.file_path }
            
            val unmapped = files.filter { !mappedPaths.contains(it.absolutePath) }
            _unmappedFiles.value = unmapped
            _ingestStatus.value = "Found ${unmapped.size} unmapped files in ${moviesDir.absolutePath}"
        }
    }

    fun ingestFile(tmdbId: String, file: File, type: String) {
        viewModelScope.launch {
            _ingestStatus.value = "Ingesting ${file.name}..."
            try {
                val idInt = tmdbId.toInt()
                if (type == "MOVIE") {
                    val success = ingestRepository.ingestMovie(idInt, file.absolutePath)
                    if (success) {
                        _ingestStatus.value = "Successfully ingested ${file.name}!"
                        scanForFiles() // Refresh unmapped files
                    } else {
                        _ingestStatus.value = "Failed to ingest ${file.name}."
                    }
                } else {
                    // TODO: Implement Series ingestion
                    _ingestStatus.value = "Series ingestion not yet fully implemented."
                }
            } catch (e: Exception) {
                _ingestStatus.value = "Error: ${e.message}"
            }
        }
    }

    private val _searchResults = MutableStateFlow<List<com.vedesh.mobileserver.network.TmdbSearchResult>>(emptyList())
    val searchResults: StateFlow<List<com.vedesh.mobileserver.network.TmdbSearchResult>> = _searchResults

    fun searchTmdb(query: String, type: String) {
        val key = settingsManager.getTmdbApiKey()
        if (key.isNullOrEmpty()) {
            _ingestStatus.value = "Please set TMDB API Key first."
            return
        }
        viewModelScope.launch {
            try {
                val response = if (type == "MOVIE") {
                    com.vedesh.mobileserver.network.TmdbClient.apiService.searchMovies(query = query, apiKey = key)
                } else {
                    com.vedesh.mobileserver.network.TmdbClient.apiService.searchSeries(query = query, apiKey = key)
                }
                _searchResults.value = response.results
            } catch (e: Exception) {
                _ingestStatus.value = "Search failed: ${e.message}"
            }
        }
    }

    fun clearSearch() {
        _searchResults.value = emptyList()
    }
}
