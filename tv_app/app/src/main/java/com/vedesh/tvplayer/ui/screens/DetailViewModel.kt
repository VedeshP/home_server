package com.vedesh.tvplayer.ui.screens

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.vedesh.tvplayer.data.model.Episode
import com.vedesh.tvplayer.data.model.Media
import com.vedesh.tvplayer.data.repository.MediaRepository
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch

sealed class DetailUiState {
    object Loading : DetailUiState()
    data class Success(val media: Media, val episodes: List<Episode> = emptyList()) : DetailUiState()
    data class Error(val message: String) : DetailUiState()
}

class DetailViewModel : ViewModel() {
    private val repository = MediaRepository()

    private val _uiState = MutableStateFlow<DetailUiState>(DetailUiState.Loading)
    val uiState: StateFlow<DetailUiState> = _uiState.asStateFlow()

    fun loadMedia(mediaId: String) {
        viewModelScope.launch {
            _uiState.value = DetailUiState.Loading
            repository.getMedia(mediaId).fold(
                onSuccess = { media ->
                    if (media.isSeries) {
                        repository.getEpisodes(mediaId).fold(
                            onSuccess = { episodes ->
                                _uiState.value = DetailUiState.Success(media, episodes)
                            },
                            onFailure = { error ->
                                _uiState.value = DetailUiState.Error(error.message ?: "Failed to load episodes")
                            }
                        )
                    } else {
                        _uiState.value = DetailUiState.Success(media)
                    }
                },
                onFailure = { error ->
                    _uiState.value = DetailUiState.Error(error.message ?: "Failed to load media")
                }
            )
        }
    }

    fun getImageUrl(path: String?): String? = repository.getImageUrl(path)
    fun getVideoUrl(media: Media): String? = repository.getVideoUrl(media)
    fun getEpisodeVideoUrl(episode: Episode): String? = repository.getEpisodeVideoUrl(episode)
    fun getEpisodeThumbnailUrl(episode: Episode): String? = repository.getEpisodeThumbnailUrl(episode)
}
