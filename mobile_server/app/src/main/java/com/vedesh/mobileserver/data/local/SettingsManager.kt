package com.vedesh.mobileserver.data.local

import android.content.Context
import android.content.SharedPreferences

class SettingsManager(context: Context) {
    private val prefs: SharedPreferences = context.getSharedPreferences("home_server_settings", Context.MODE_PRIVATE)

    fun getTmdbApiKey(): String? {
        return prefs.getString("tmdb_api_key", null)
    }

    fun setTmdbApiKey(apiKey: String) {
        prefs.edit().putString("tmdb_api_key", apiKey).apply()
    }
}
