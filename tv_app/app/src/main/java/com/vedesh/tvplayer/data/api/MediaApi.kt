package com.vedesh.tvplayer.data.api

import com.vedesh.tvplayer.data.model.Episode
import com.vedesh.tvplayer.data.model.HomeResponse
import com.vedesh.tvplayer.data.model.Media
import com.vedesh.tvplayer.data.model.ProgressResponse
import com.vedesh.tvplayer.data.model.ProgressUpdate
import retrofit2.http.Body
import retrofit2.http.GET
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query

interface MediaApi {

    @GET("tv/home")
    suspend fun getHome(): HomeResponse

    @GET("tv/search")
    suspend fun search(@Query("query") query: String): List<Media>

    @GET("tv/media/{mediaId}")
    suspend fun getMedia(@Path("mediaId") mediaId: String): Media

    @GET("tv/media/{mediaId}/episodes")
    suspend fun getEpisodes(@Path("mediaId") mediaId: String): List<Episode>

    @POST("tv/progress")
    suspend fun updateProgress(@Body progress: ProgressUpdate): ProgressResponse

    @GET("tv/continue-watching")
    suspend fun getContinueWatching(): List<Media>
}
