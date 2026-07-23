package com.vedesh.tvplayer.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.tv.material3.Text
import com.vedesh.tvplayer.ui.theme.RichBlack
import com.vedesh.tvplayer.ui.theme.TvTypography

@Composable
fun SearchScreen() {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(RichBlack),
        contentAlignment = Alignment.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(
                text = "Search functionality",
                style = TvTypography.displayMedium
            )
            Text(
                text = "Coming soon in future update",
                style = TvTypography.bodyLarge
            )
        }
    }
}
