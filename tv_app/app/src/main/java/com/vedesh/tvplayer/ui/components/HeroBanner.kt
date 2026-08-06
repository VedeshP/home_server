package com.vedesh.tvplayer.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.tv.material3.Button
import androidx.tv.material3.ButtonDefaults
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.Text
import coil3.compose.AsyncImage
import com.vedesh.tvplayer.data.model.Media
import com.vedesh.tvplayer.ui.theme.AccentRed
import com.vedesh.tvplayer.ui.theme.CardSurface
import com.vedesh.tvplayer.ui.theme.HeroGradientEnd
import com.vedesh.tvplayer.ui.theme.HeroGradientMid
import com.vedesh.tvplayer.ui.theme.HeroGradientStart
import com.vedesh.tvplayer.ui.theme.RatingGreen
import com.vedesh.tvplayer.ui.theme.TextPrimary
import com.vedesh.tvplayer.ui.theme.TextSecondary
import com.vedesh.tvplayer.ui.theme.TvTypography

@OptIn(ExperimentalTvMaterial3Api::class)
@Composable
fun HeroBanner(
    media: Media?,
    backdropUrl: String?,
    modifier: Modifier = Modifier,
    onPlayClick: () -> Unit = {},
    onDetailsClick: () -> Unit = {}
) {
    if (media == null) return

    Box(
        modifier = modifier
            .fillMaxWidth()
            .height(400.dp)
    ) {
        // Backdrop image
        AsyncImage(
            model = backdropUrl,
            contentDescription = media.title,
            modifier = Modifier.fillMaxSize(),
            contentScale = ContentScale.Crop
        )

        // Gradient overlay from bottom
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.verticalGradient(
                        colors = listOf(
                            HeroGradientStart,
                            HeroGradientMid,
                            HeroGradientEnd
                        ),
                        startY = 0f,
                        endY = Float.MAX_VALUE
                    )
                )
        )

        // Also add a horizontal gradient from left
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(
                    Brush.horizontalGradient(
                        colors = listOf(
                            Color.Black.copy(alpha = 0.8f),
                            Color.Transparent
                        ),
                        startX = 0f,
                        endX = 800f
                    )
                )
        )

        // Content overlay
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(start = 48.dp, bottom = 32.dp, end = 48.dp),
            verticalArrangement = androidx.compose.foundation.layout.Arrangement.Bottom
        ) {
            // Title
            Text(
                text = media.title,
                style = TvTypography.displayMedium,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis
            )

            Spacer(modifier = Modifier.height(8.dp))

            // Metadata row
            Row(
                verticalAlignment = Alignment.CenterVertically
            ) {
                // Match percentage
                Text(
                    text = "${(80..98).random()}% Match",
                    style = TvTypography.titleMedium.copy(color = RatingGreen)
                )

                Spacer(modifier = Modifier.width(16.dp))

                // Year
                if (media.displayYear.isNotEmpty()) {
                    Text(
                        text = media.displayYear,
                        style = TvTypography.titleMedium.copy(color = TextSecondary)
                    )
                    Spacer(modifier = Modifier.width(16.dp))
                }

                // Rating badge
                if (media.rating > 0) {
                    Box(
                        modifier = Modifier
                            .background(
                                color = CardSurface,
                                shape = RoundedCornerShape(4.dp)
                            )
                            .padding(horizontal = 8.dp, vertical = 2.dp)
                    ) {
                        Text(
                            text = "★ ${media.displayRating}",
                            style = TvTypography.labelMedium.copy(color = TextPrimary)
                        )
                    }
                    Spacer(modifier = Modifier.width(16.dp))
                }

                // Type badge
                Box(
                    modifier = Modifier
                        .background(
                            color = AccentRed.copy(alpha = 0.8f),
                            shape = RoundedCornerShape(4.dp)
                        )
                        .padding(horizontal = 8.dp, vertical = 2.dp)
                ) {
                    Text(
                        text = media.displayType,
                        style = TvTypography.labelMedium.copy(color = TextPrimary)
                    )
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            // Description
            Text(
                text = media.overview,
                style = TvTypography.bodyLarge.copy(color = TextSecondary),
                maxLines = 3,
                overflow = TextOverflow.Ellipsis,
                modifier = Modifier.fillMaxWidth(0.5f)
            )

            Spacer(modifier = Modifier.height(20.dp))

            // Action buttons
            Row(
                horizontalArrangement = androidx.compose.foundation.layout.Arrangement.spacedBy(12.dp)
            ) {
                Button(
                    onClick = onPlayClick,
                    colors = ButtonDefaults.colors(
                        containerColor = TextPrimary,
                        contentColor = Color.Black,
                        focusedContainerColor = Color.White,
                        focusedContentColor = Color.Black
                    )
                ) {
                    Box(modifier = Modifier.clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = null,
                        onClick = onPlayClick
                    )) {
                        Text(
                            text = if (media.isMovie) "▶  Play" else "▶  Play",
                            style = TvTypography.titleMedium.copy(
                                color = Color.Black,
                                fontSize = 16.sp
                            )
                        )
                    }
                }

                Button(
                    onClick = onDetailsClick,
                    colors = ButtonDefaults.colors(
                        containerColor = CardSurface.copy(alpha = 0.6f),
                        contentColor = TextPrimary,
                        focusedContainerColor = CardSurface,
                        focusedContentColor = TextPrimary
                    )
                ) {
                    Box(modifier = Modifier.clickable(
                        interactionSource = remember { MutableInteractionSource() },
                        indication = null,
                        onClick = onDetailsClick
                    )) {
                        Text(
                            text = "ⓘ  More Info",
                            style = TvTypography.titleMedium.copy(fontSize = 16.sp)
                        )
                    }
                }
            }
        }
    }
}
