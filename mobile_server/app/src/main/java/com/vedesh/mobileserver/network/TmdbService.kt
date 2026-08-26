package com.vedesh.mobileserver.network

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import retrofit2.http.GET
import retrofit2.http.Path
import retrofit2.http.Query

// TMDB Models
@Serializable
data class TmdbSearchResponse(
    val results: List<TmdbSearchResult>
)

@Serializable
data class TmdbSearchResult(
    val id: Int,
    val title: String? = null,
    val name: String? = null,
    val overview: String? = null,
    @SerialName("poster_path") val posterPath: String? = null,
    @SerialName("release_date") val releaseDate: String? = null,
    @SerialName("first_air_date") val firstAirDate: String? = null
)

@Serializable
data class TmdbMovieDetails(
    val id: Int,
    val title: String,
    val overview: String,
    @SerialName("vote_average") val voteAverage: Float,
    @SerialName("release_date") val releaseDate: String,
    @SerialName("poster_path") val posterPath: String?,
    @SerialName("backdrop_path") val backdropPath: String?
)

@Serializable
data class TmdbSeriesDetails(
    val id: Int,
    val name: String,
    val overview: String,
    @SerialName("vote_average") val voteAverage: Float,
    @SerialName("first_air_date") val firstAirDate: String,
    @SerialName("poster_path") val posterPath: String?,
    @SerialName("backdrop_path") val backdropPath: String?,
    @SerialName("number_of_seasons") val numberOfSeasons: Int
)

interface TmdbService {
    @GET("search/movie")
    suspend fun searchMovies(
        @Query("query") query: String,
        @Query("api_key") apiKey: String = "YOUR_TMDB_API_KEY" // We will inject this
    ): TmdbSearchResponse

    @GET("search/tv")
    suspend fun searchSeries(
        @Query("query") query: String,
        @Query("api_key") apiKey: String = "YOUR_TMDB_API_KEY"
    ): TmdbSearchResponse

    @GET("movie/{movie_id}")
    suspend fun getMovieDetails(
        @Path("movie_id") movieId: Int,
        @Query("api_key") apiKey: String = "YOUR_TMDB_API_KEY"
    ): TmdbMovieDetails

    @GET("tv/{tv_id}")
    suspend fun getSeriesDetails(
        @Path("tv_id") seriesId: Int,
        @Query("api_key") apiKey: String = "YOUR_TMDB_API_KEY"
    ): TmdbSeriesDetails
}
