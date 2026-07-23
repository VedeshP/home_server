package com.vedesh.tvplayer.ui.components

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.padding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.Text
import com.vedesh.tvplayer.data.model.Media
import com.vedesh.tvplayer.ui.theme.TvTypography

@OptIn(ExperimentalTvMaterial3Api::class)
@Composable
fun MediaRow(
    title: String,
    items: List<Media>,
    modifier: Modifier = Modifier,
    getImageUrl: (String?) -> String?,
    onMediaClick: (Media) -> Unit = {}
) {
    if (items.isEmpty()) return

    Column(
        modifier = modifier.padding(vertical = 8.dp)
    ) {
        Text(
            text = title,
            style = TvTypography.headlineMedium,
            modifier = Modifier.padding(start = 48.dp, bottom = 12.dp)
        )

        LazyRow(
            contentPadding = PaddingValues(horizontal = 48.dp),
            horizontalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            items(
                items = items
            ) { media ->
                MediaCard(
                    title = media.title,
                    posterUrl = getImageUrl(media.posterPath),
                    onClick = { onMediaClick(media) }
                )
            }
        }
    }
}
