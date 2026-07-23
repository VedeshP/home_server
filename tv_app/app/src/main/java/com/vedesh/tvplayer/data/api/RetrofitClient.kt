package com.vedesh.tvplayer.data.api

import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.util.concurrent.TimeUnit

object RetrofitClient {

    // The IP is injected from local.properties via BuildConfig during compilation!
    private val DEFAULT_BASE_URL = "http://${com.vedesh.tvplayer.BuildConfig.SERVER_IP}/api/"

    private var _baseUrl: String = DEFAULT_BASE_URL
    private var _mediaBaseUrl: String = "http://${com.vedesh.tvplayer.BuildConfig.SERVER_IP}"

    val mediaBaseUrl: String get() = _mediaBaseUrl

    private var _retrofit: Retrofit? = null
    private var _api: MediaApi? = null

    private val json = Json {
        ignoreUnknownKeys = true
        coerceInputValues = true
        isLenient = true
    }

    private val okHttpClient: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectTimeout(15, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .writeTimeout(15, TimeUnit.SECONDS)
            .addInterceptor(HttpLoggingInterceptor().apply {
                level = HttpLoggingInterceptor.Level.BASIC
            })
            .build()
    }

    fun configure(serverIp: String, port: Int = 8080, useHttps: Boolean = false) {
        val scheme = if (useHttps) "https" else "http"
        _baseUrl = "$scheme://$serverIp:$port/api/"
        _mediaBaseUrl = "$scheme://$serverIp:$port"
        // Reset so the next call creates a new instance
        _retrofit = null
        _api = null
    }

    val api: MediaApi
        get() {
            if (_api == null) {
                _retrofit = Retrofit.Builder()
                    .baseUrl(_baseUrl)
                    .client(okHttpClient)
                    .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
                    .build()
                _api = _retrofit!!.create(MediaApi::class.java)
            }
            return _api!!
        }
}
