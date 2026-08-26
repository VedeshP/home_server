package com.vedesh.mobileserver.server

import android.content.Context
import com.vedesh.mobileserver.data.local.AppDatabase
import io.ktor.http.ContentRange
import io.ktor.http.ContentType
import io.ktor.http.HttpHeaders
import io.ktor.http.HttpStatusCode
import io.ktor.serialization.kotlinx.json.json
import io.ktor.server.application.Application
import io.ktor.server.application.call
import io.ktor.server.application.install
import io.ktor.server.engine.embeddedServer
import io.ktor.server.netty.Netty
import io.ktor.server.netty.NettyApplicationEngine
import io.ktor.server.plugins.contentnegotiation.ContentNegotiation
import io.ktor.server.plugins.cors.routing.CORS
import io.ktor.server.plugins.partialcontent.PartialContent
import io.ktor.server.plugins.statuspages.StatusPages
import io.ktor.server.response.respond
import io.ktor.server.response.respondText
import io.ktor.server.routing.get
import io.ktor.server.routing.routing
import kotlinx.serialization.json.Json

class KtorServer(private val context: Context) {
    private var server: io.ktor.server.engine.EmbeddedServer<*, *>? = null

    fun start() {
        val database = AppDatabase.getDatabase(context)
        
        server = embeddedServer(Netty, port = 8000, host = "0.0.0.0") {
            install(ContentNegotiation) {
                json(Json {
                    prettyPrint = true
                    isLenient = true
                    ignoreUnknownKeys = true
                })
            }
            
            install(PartialContent)
            
            install(CORS) {
                anyHost()
                allowHeader(HttpHeaders.ContentType)
                allowHeader(HttpHeaders.Authorization)
                allowHeader(HttpHeaders.Range)
            }

            install(StatusPages) {
                exception<Throwable> { call, cause ->
                    call.respondText(text = "500: $cause", status = HttpStatusCode.InternalServerError)
                }
            }

            routing {
                get("/") {
                    call.respondText("Mobile Server is Running")
                }
                
                mediaRoutes(database.mediaDao())
                streamRoutes(database.mediaDao())
            }
        }.start(wait = false)
    }

    fun stop() {
        server?.stop(1000, 2000)
    }
}
