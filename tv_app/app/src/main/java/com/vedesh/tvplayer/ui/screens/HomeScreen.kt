package com.vedesh.tvplayer.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.CircularProgressIndicator
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.Text
import com.vedesh.tvplayer.data.model.Media
import com.vedesh.tvplayer.ui.components.HeroBanner
import com.vedesh.tvplayer.ui.components.MediaRow
import com.vedesh.tvplayer.ui.theme.RichBlack
import com.vedesh.tvplayer.ui.theme.TvTypography

@Composable
fun HomeScreen(
    viewModel: MainViewModel = viewModel(),
    onMediaClick: (Media) -> Unit,
    onPlayClick: (Media) -> Unit
) {
    val uiState by viewModel.uiState.collectAsState()
    val focusedMedia by viewModel.focusedMedia.collectAsState()

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(RichBlack)
    ) {
        when (val state = uiState) {
            is HomeUiState.Loading -> {
                CircularProgressIndicator(modifier = Modifier.align(Alignment.Center))
            }
            is HomeUiState.Error -> {
                Text(
                    text = state.message,
                    style = TvTypography.headlineMedium,
                    modifier = Modifier.align(Alignment.Center)
                )
            }
            is HomeUiState.Success -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(bottom = 48.dp)
                ) {
                    item {
                        HeroBanner(
                            media = focusedMedia,
                            backdropUrl = viewModel.getImageUrl(focusedMedia?.backdropPath),
                            onPlayClick = { focusedMedia?.let { onPlayClick(it) } },
                            onDetailsClick = { focusedMedia?.let { onMediaClick(it) } }
                        )
                    }

                    if (state.continueWatching.isNotEmpty()) {
                        item {
                            MediaRow(
                                title = "Continue Watching",
                                items = state.continueWatching,
                                getImageUrl = { viewModel.getImageUrl(it) },
                                onMediaClick = onMediaClick
                            )
                        }
                    }

                    if (state.recentlyAdded.isNotEmpty()) {
                        item {
                            MediaRow(
                                title = "Recently Added",
                                items = state.recentlyAdded,
                                getImageUrl = { viewModel.getImageUrl(it) },
                                onMediaClick = onMediaClick
                            )
                        }
                    }

                    if (state.movies.isNotEmpty()) {
                        item {
                            MediaRow(
                                title = "Movies",
                                items = state.movies,
                                getImageUrl = { viewModel.getImageUrl(it) },
                                onMediaClick = onMediaClick
                            )
                        }
                    }

                    if (state.series.isNotEmpty()) {
                        item {
                            MediaRow(
                                title = "TV Series",
                                items = state.series,
                                getImageUrl = { viewModel.getImageUrl(it) },
                                onMediaClick = onMediaClick
                            )
                        }
                    }
                }
            }
        }
    }
}
