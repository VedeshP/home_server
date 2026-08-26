package com.vedesh.tvplayer

import android.content.Context
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.tv.material3.ExperimentalTvMaterial3Api
import androidx.tv.material3.Surface
import androidx.tv.material3.Text
import androidx.tv.material3.Button
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.OutlinedTextField
import com.vedesh.tvplayer.data.api.RetrofitClient
import com.vedesh.tvplayer.ui.navigation.AppNavigation
import com.vedesh.tvplayer.ui.theme.TVPlayerTheme
import com.vedesh.tvplayer.util.NsdDiscoveryHelper
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.net.HttpURLConnection
import java.net.URL

enum class AppState { SEARCHING, MANUAL_IP, LOADED }

class MainActivity : ComponentActivity() {

    private lateinit var nsdHelper: NsdDiscoveryHelper

    @OptIn(ExperimentalTvMaterial3Api::class)
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        
        enableEdgeToEdge()

        setContent {
            TVPlayerTheme {
                Surface(modifier = Modifier.fillMaxSize()) {
                    var appState by remember { mutableStateOf(AppState.SEARCHING) }
                    var manualIp by remember { mutableStateOf(BuildConfig.SERVER_IP) }

                    DisposableEffect(Unit) {
                        nsdHelper = NsdDiscoveryHelper(this@MainActivity) { ip, port ->
                            RetrofitClient.configure(serverIp = ip, port = port)
                            appState = AppState.LOADED
                            nsdHelper.stopDiscovery()
                        }
                        nsdHelper.startDiscovery()
                        
                        // Concurrent Hotspot Gateway Check
                        val scope = CoroutineScope(Dispatchers.IO)
                        scope.launch {
                            var gatewayIp: String? = null
                            try {
                                val cm = applicationContext.getSystemService(Context.CONNECTIVITY_SERVICE) as android.net.ConnectivityManager
                                val linkProperties = cm.getLinkProperties(cm.activeNetwork)
                                if (linkProperties != null) {
                                    for (route in linkProperties.routes) {
                                        if (route.isDefaultRoute && route.gateway is java.net.Inet4Address) {
                                            gatewayIp = route.gateway?.hostAddress
                                            break
                                        }
                                    }
                                }
                            } catch (e: Exception) {
                                e.printStackTrace()
                            }
                            
                            if (gatewayIp == null) {
                                try {
                                    val wifiManager = applicationContext.getSystemService(Context.WIFI_SERVICE) as android.net.wifi.WifiManager
                                    val ipInt = wifiManager.dhcpInfo.gateway
                                    if (ipInt != 0) {
                                        gatewayIp = String.format("%d.%d.%d.%d", (ipInt and 0xff), (ipInt shr 8 and 0xff), (ipInt shr 16 and 0xff), (ipInt shr 24 and 0xff))
                                    }
                                } catch (e: Exception) {
                                    e.printStackTrace()
                                }
                            }

                            // Universal Android Hotspot Gateway Fallback
                            if (gatewayIp == null || gatewayIp == "0.0.0.0") {
                                gatewayIp = "192.168.43.1"
                            }

                            if (gatewayIp != null) {
                                try {
                                    val url = URL("http://$gatewayIp:8000/")
                                    val connection = url.openConnection() as HttpURLConnection
                                    connection.connectTimeout = 2000
                                    connection.readTimeout = 2000
                                    connection.requestMethod = "GET"
                                    if (connection.responseCode == 200) {
                                        val reader = java.io.BufferedReader(java.io.InputStreamReader(connection.inputStream))
                                        val responseText = reader.readText()
                                        reader.close()
                                        
                                        withContext(Dispatchers.Main) {
                                            if (appState == AppState.SEARCHING) {
                                                if (responseText.contains("Mobile Server")) {
                                                    // Mobile server uses port 8000 for everything
                                                    RetrofitClient.configure(serverIp = gatewayIp, port = 8000)
                                                } else {
                                                    // PC server uses NGINX on port 80 for everything
                                                    RetrofitClient.configure(serverIp = gatewayIp, port = 80)
                                                }
                                                appState = AppState.LOADED
                                                nsdHelper.stopDiscovery()
                                            }
                                        }
                                    }
                                } catch (e: Exception) {
                                    // Failed to connect to gateway, probably not a hotspot setup
                                }
                            }
                        }

                        // Fallback if mDNS and Gateway check both fail
                        val handler = android.os.Handler(android.os.Looper.getMainLooper())
                        handler.postDelayed({
                            if (appState == AppState.SEARCHING) {
                                RetrofitClient.configure(serverIp = manualIp, port = 80)
                                appState = AppState.LOADED
                                nsdHelper.stopDiscovery()
                            }
                        }, 7000)
                        
                        onDispose {
                            nsdHelper.stopDiscovery()
                            handler.removeCallbacksAndMessages(null)
                        }
                    }

                    when (appState) {
                        AppState.LOADED -> {
                            AppNavigation()
                        }
                        AppState.SEARCHING -> {
                            Column(
                                modifier = Modifier.fillMaxSize(),
                                horizontalAlignment = Alignment.CenterHorizontally,
                                verticalArrangement = Arrangement.Center
                            ) {
                                CircularProgressIndicator()
                                Spacer(modifier = Modifier.height(16.dp))
                                Text(text = "Searching for Home Server on Wi-Fi...")
                            }
                        }
                        else -> {}
                    }
                }
            }
        }
    }

    override fun onDestroy() {
        super.onDestroy()
        if (::nsdHelper.isInitialized) {
            nsdHelper.stopDiscovery()
        }
    }
}
