package com.vedesh.tvplayer.ui.theme

import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.ui.unit.dp
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.MaterialTheme
import androidx.tv.material3.darkColorScheme

// Shape definitions
object TvShapes {
    val small = RoundedCornerShape(4.dp)
    val medium = RoundedCornerShape(8.dp)
    val large = RoundedCornerShape(12.dp)
    val extraLarge = RoundedCornerShape(16.dp)
    val card = RoundedCornerShape(8.dp)
    val button = RoundedCornerShape(4.dp)
}

@OptIn(ExperimentalTvMaterial3Api::class)
@Composable
fun TVPlayerTheme(
    content: @Composable () -> Unit
) {
    val colorScheme = darkColorScheme(
        primary = AccentRed,
        onPrimary = TextPrimary,
        primaryContainer = AccentRedDark,
        onPrimaryContainer = TextPrimary,
        secondary = CardSurface,
        onSecondary = TextPrimary,
        secondaryContainer = ElevatedSurface,
        onSecondaryContainer = TextSecondary,
        background = RichBlack,
        onBackground = TextPrimary,
        surface = DarkSurface,
        onSurface = TextPrimary,
        surfaceVariant = CardSurface,
        onSurfaceVariant = TextSecondary,
        error = AccentRedLight,
        onError = TextPrimary,
        border = DividerColor,
    )

    MaterialTheme(
        colorScheme = colorScheme,
        content = content
    )
}
