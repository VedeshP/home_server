package com.vedesh.tvplayer;

import android.content.Intent;
import android.net.Uri;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.PluginMethod;

@CapacitorPlugin(name = "VideoPlayer")
public class VideoPlayer extends Plugin {

    /**
     * Opens the supplied HLS (or MP4) URL in the system video player.
     * Usage in JS: VideoPlayer.play({ url: "https://10.0.4.12/hls/movie.m3u8" });
     */
    @PluginMethod
    public void play(PluginCall call) {
        String url = call.getString("url");
        if (url == null || url.isEmpty()) {
            call.reject("url is required");
            return;
        }

        Intent intent = new Intent(Intent.ACTION_VIEW);
        // HLS MIME type – also works for MP4 ("video/mp4")
        intent.setDataAndType(Uri.parse(url), "application/vnd.apple.mpegurl");
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);

        if (intent.resolveActivity(getContext().getPackageManager()) != null) {
            getContext().startActivity(intent);
            call.resolve();
        } else {
            call.reject("No video player found on the device");
        }
    }
}
