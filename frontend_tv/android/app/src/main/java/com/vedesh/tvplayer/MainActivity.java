package com.vedesh.tvplayer;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.Plugin;
import java.util.ArrayList;
import java.util.List;

// Register the native VideoPlayer plugin
import com.vedesh.tvplayer.VideoPlayer;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Register VideoPlayer plugin
        registerPlugin(VideoPlayer.class);
    }
}

