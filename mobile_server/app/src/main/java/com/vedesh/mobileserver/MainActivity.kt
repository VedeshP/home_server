package com.vedesh.mobileserver

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.vedesh.mobileserver.service.ServerService
import com.vedesh.mobileserver.ui.AdminScreen

import androidx.core.view.WindowCompat
import androidx.compose.ui.graphics.Color

val DeepBlue = Color(0xFF0D47A1)
val SunflowerYellow = Color(0xFFFFC107)
val DarkBackground = Color(0xFF081F3D)
val SurfaceBlue = Color(0xFF1565C0)

val HomeServerColorScheme = darkColorScheme(
    primary = SunflowerYellow,
    onPrimary = DeepBlue,
    secondary = SunflowerYellow,
    background = DarkBackground,
    surface = SurfaceBlue,
    onBackground = Color.White,
    onSurface = Color.White,
    surfaceVariant = Color(0xFF1976D2)
)

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        
        setContent {
            MaterialTheme(colorScheme = HomeServerColorScheme) {
                Surface(modifier = Modifier.fillMaxSize(), color = MaterialTheme.colorScheme.background) {
                    var tabIndex by remember { mutableStateOf(0) }
                    val tabs = listOf("Server", "Ingest", "Library")
                    var isRunning by remember { mutableStateOf(false) }

                    Scaffold(
                        modifier = Modifier.fillMaxSize().systemBarsPadding(),
                        bottomBar = {
                            NavigationBar(containerColor = DeepBlue) {
                                tabs.forEachIndexed { index, title ->
                                    NavigationBarItem(
                                        icon = { },
                                        label = { Text(title) },
                                        selected = tabIndex == index,
                                        onClick = { tabIndex = index },
                                        colors = NavigationBarItemDefaults.colors(
                                            selectedIconColor = DeepBlue,
                                            selectedTextColor = SunflowerYellow,
                                            indicatorColor = SunflowerYellow,
                                            unselectedIconColor = Color.White.copy(alpha = 0.6f),
                                            unselectedTextColor = Color.White.copy(alpha = 0.6f)
                                        )
                                    )
                                }
                            }
                        }
                    ) { innerPadding ->
                        Box(modifier = Modifier.padding(innerPadding).fillMaxSize()) {
                            when (tabIndex) {
                                0 -> {
                                    Column(
                                        modifier = Modifier.fillMaxSize(),
                                        verticalArrangement = Arrangement.Center,
                                        horizontalAlignment = androidx.compose.ui.Alignment.CenterHorizontally
                                    ) {
                                        Text("Server Status: ${if (isRunning) "RUNNING" else "STOPPED"}", style = MaterialTheme.typography.headlineMedium)
                                        Spacer(modifier = Modifier.height(32.dp))
                                        Button(
                                            onClick = {
                                                if (isRunning) {
                                                    val intent = Intent(this@MainActivity, ServerService::class.java)
                                                    intent.action = "STOP"
                                                    startService(intent)
                                                } else {
                                                    startService(Intent(this@MainActivity, ServerService::class.java))
                                                }
                                                isRunning = !isRunning
                                            },
                                            modifier = Modifier.size(200.dp, 80.dp)
                                        ) {
                                            Text(if (isRunning) "Stop Server" else "Start Server", style = MaterialTheme.typography.titleLarge)
                                        }
                                    }
                                }
                                1 -> AdminScreen()
                                2 -> com.vedesh.mobileserver.ui.LibraryScreen(androidx.lifecycle.viewmodel.compose.viewModel())
                            }
                        }
                    }
                }
            }
        }
    }
}
