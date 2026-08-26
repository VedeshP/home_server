package com.vedesh.tvplayer.ui.screens

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.vedesh.tvplayer.data.api.RetrofitClient
import com.vedesh.tvplayer.data.model.Media
import com.vedesh.tvplayer.data.repository.MediaRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed class HomeUiState {
    object Loading : HomeUiState()
    data class Success(
        val recentlyAdded: List<Media>,
        val continueWatching: List<Media>,
        val movies: List<Media>,
        val series: List<Media>,
        val featuredMedia: Media? = null
    ) : HomeUiState()
    data class Error(val message: String) : HomeUiState()
}

class MainViewModel : ViewModel() {
    private val repository = MediaRepository()

    private val _uiState = MutableStateFlow<HomeUiState>(HomeUiState.Loading)
    val uiState: StateFlow<HomeUiState> = _uiState.asStateFlow()

    private val _focusedMedia = MutableStateFlow<Media?>(null)
    val focusedMedia: StateFlow<Media?> = _focusedMedia.asStateFlow()

    init {
        loadHomeData()
    }

    fun loadHomeData() {
        viewModelScope.launch {
            _uiState.value = HomeUiState.Loading
            repository.getHome().fold(
                onSuccess = { homeResponse ->
                    val featured = homeResponse.recentlyAdded.firstOrNull() ?: homeResponse.movies.firstOrNull() ?: homeResponse.series.firstOrNull()
                    _focusedMedia.value = featured
                    _uiState.value = HomeUiState.Success(
                        recentlyAdded = homeResponse.recentlyAdded,
                        continueWatching = homeResponse.continueWatching,
                        movies = homeResponse.movies,
                        series = homeResponse.series,
                        featuredMedia = featured
                    )
                },
                onFailure = { error ->
                    _uiState.value = HomeUiState.Error(error.message ?: "Failed to load home data")
                }
            )
        }
    }

    fun setFocusedMedia(media: Media) {
        _focusedMedia.value = media
    }

    fun getImageUrl(path: String?): String? = repository.getImageUrl(path)

    fun getVideoUrl(media: Media): String? = repository.getVideoUrl(media)
}
