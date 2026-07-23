package com.vedesh.tvplayer.util

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.Toast

object VlcLauncher {

    private const val VLC_PACKAGE = "org.videolan.vlc"

    /**
     * Launches VLC to play the given video URL.
     * Falls back to any system video player if VLC is not installed.
     */
    fun playVideo(context: Context, url: String, title: String? = null) {
        // Try VLC first
        val vlcIntent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(Uri.parse(url), "video/*")
            setPackage(VLC_PACKAGE)
            // VLC-specific extras
            title?.let { putExtra("title", it) }
            putExtra("from_start", false)
        }

        try {
            context.startActivity(vlcIntent)
            return
        } catch (_: ActivityNotFoundException) {
            // VLC not installed, try generic player
        }

        // Fallback: any video player
        val genericIntent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(Uri.parse(url), "video/*")
            title?.let { putExtra("title", it) }
        }

        try {
            context.startActivity(genericIntent)
        } catch (_: ActivityNotFoundException) {
            Toast.makeText(
                context,
                "No video player found. Please install VLC.",
                Toast.LENGTH_LONG
            ).show()
        }
    }
}
