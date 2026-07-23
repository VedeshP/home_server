package com.vedesh.tvplayer.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.CircularProgressIndicator
import androidx.tv.material3.Text
import com.vedesh.tvplayer.data.model.Episode
import com.vedesh.tvplayer.data.model.Media
import com.vedesh.tvplayer.ui.components.EpisodeCard
import com.vedesh.tvplayer.ui.components.HeroBanner
import com.vedesh.tvplayer.ui.theme.RichBlack
import com.vedesh.tvplayer.ui.theme.TvTypography

@Composable
fun DetailScreen(
    mediaId: String,
    viewModel: DetailViewModel = viewModel(),
    onPlayMovie: (Media) -> Unit,
    onPlayEpisode: (Episode) -> Unit
) {
    LaunchedEffect(mediaId) {
        viewModel.loadMedia(mediaId)
    }

    val uiState by viewModel.uiState.collectAsState()

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(RichBlack)
    ) {
        when (val state = uiState) {
            is DetailUiState.Loading -> {
                CircularProgressIndicator(modifier = Modifier.align(Alignment.Center))
            }
            is DetailUiState.Error -> {
                Text(
                    text = state.message,
                    style = TvTypography.headlineMedium,
                    modifier = Modifier.align(Alignment.Center)
                )
            }
            is DetailUiState.Success -> {
                LazyColumn(
                    modifier = Modifier.fillMaxSize(),
                    contentPadding = PaddingValues(bottom = 48.dp)
                ) {
                    item {
                        HeroBanner(
                            media = state.media,
                            backdropUrl = viewModel.getImageUrl(state.media.backdropPath),
                            onPlayClick = {
                                if (state.media.isMovie) onPlayMovie(state.media)
                                else if (state.episodes.isNotEmpty()) onPlayEpisode(state.episodes.first())
                            },
                            onDetailsClick = { /* No-op on details screen */ }
                        )
                    }

                    if (state.episodes.isNotEmpty()) {
                        val episodesBySeason = state.episodes.groupBy { it.seasonNumber }.toSortedMap()

                        episodesBySeason.forEach { (seasonNumber, episodes) ->
                            item {
                                Column(modifier = Modifier.padding(top = 24.dp)) {
                                    Text(
                                        text = "Season $seasonNumber",
                                        style = TvTypography.headlineMedium,
                                        modifier = Modifier.padding(start = 48.dp, bottom = 12.dp)
                                    )

                                    LazyRow(
                                        contentPadding = PaddingValues(horizontal = 48.dp),
                                        horizontalArrangement = Arrangement.spacedBy(16.dp)
                                    ) {
                                        items(
                                            items = episodes
                                        ) { episode ->
                                            EpisodeCard(
                                                episodeLabel = episode.episodeLabel,
                                                title = episode.displayTitle,
                                                overview = episode.overview,
                                                thumbnailUrl = viewModel.getEpisodeThumbnailUrl(episode),
                                                onClick = { onPlayEpisode(episode) }
                                            )
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
