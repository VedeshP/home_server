import { registerPlugin, Capacitor } from '@capacitor/core';

// Register the custom native plugin defined in Android
export const VideoPlayer = registerPlugin('VideoPlayer');

/**
 * Launch the provided video URL in the system's native video player on Android TV.
 * On non‑Android platforms it falls back to opening the URL in a new browser tab.
 */
export const launchNativePlayer = async (url: string): Promise<void> => {
  if (!url) return;
  const platform = Capacitor.getPlatform();
  if (platform === 'android') {
    try {
      await VideoPlayer.play({ url });
    } catch (e) {
      console.error('Native video player launch failed', e);
      // Fallback to opening in a new tab if the plugin call fails
      window.open(url, '_blank');
    }
  } else {
    // For web or iOS, just open in a new tab (or you could handle differently)
    window.open(url, '_blank');
  }
};
