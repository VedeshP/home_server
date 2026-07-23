package com.vedesh.tvplayer

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.ui.Modifier
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.Surface
import com.vedesh.tvplayer.data.api.RetrofitClient
import com.vedesh.tvplayer.ui.navigation.AppNavigation
import com.vedesh.tvplayer.ui.theme.TVPlayerTheme

class MainActivity : ComponentActivity() {
    @OptIn(ExperimentalTvMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        // RetrofitClient automatically initializes with BuildConfig.SERVER_IP from local.properties

        enableEdgeToEdge()
        setContent {
            TVPlayerTheme {
                Surface(
                    modifier = Modifier.fillMaxSize()
                ) {
                    AppNavigation()
                }
            }
        }
    }
}
