package com.vedesh.tvplayer.ui.navigation

import androidx.compose.runtime.Composable
import androidx.compose.ui.platform.LocalContext
import androidx.navigation.NavType
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.rememberNavController
import androidx.navigation.navArgument
import com.vedesh.tvplayer.data.repository.MediaRepository
import com.vedesh.tvplayer.ui.screens.DetailScreen
import com.vedesh.tvplayer.ui.screens.HomeScreen
import com.vedesh.tvplayer.ui.screens.SearchScreen
import com.vedesh.tvplayer.util.VlcLauncher

sealed class Screen(val route: String) {
    object Home : Screen("home")
    object Search : Screen("search")
    object Detail : Screen("detail/{mediaId}") {
        fun createRoute(mediaId: String) = "detail/$mediaId"
    }
}

@Composable
fun AppNavigation() {
    val navController = rememberNavController()
    val context = LocalContext.current
    val repository = MediaRepository() // For resolving URLs for VLC

    NavHost(navController = navController, startDestination = Screen.Home.route) {
        composable(Screen.Home.route) {
            HomeScreen(
                onMediaClick = { media ->
                    navController.navigate(Screen.Detail.createRoute(media.id))
                },
                onPlayClick = { media ->
                    val url = repository.getVideoUrl(media)
                    if (url != null) {
                        VlcLauncher.playVideo(context, url, media.title)
                    }
                }
            )
        }

        composable(Screen.Search.route) {
            SearchScreen()
        }

        composable(
            route = Screen.Detail.route,
            arguments = listOf(navArgument("mediaId") { type = NavType.StringType })
        ) { backStackEntry ->
            val mediaId = backStackEntry.arguments?.getString("mediaId") ?: return@composable
            DetailScreen(
                mediaId = mediaId,
                onPlayMovie = { media ->
                    val url = repository.getVideoUrl(media)
                    if (url != null) {
                        VlcLauncher.playVideo(context, url, media.title)
                    }
                },
                onPlayEpisode = { episode ->
                    val url = repository.getEpisodeVideoUrl(episode)
                    if (url != null) {
                        VlcLauncher.playVideo(context, url, episode.displayTitle)
                    }
                }
            )
        }
    }
}
