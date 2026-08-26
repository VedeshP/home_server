package com.vedesh.mobileserver

import android.content.Intent
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.vedesh.mobileserver.service.ServerService
import com.vedesh.mobileserver.ui.AdminScreen

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            MaterialTheme {
                Surface(
                    modifier = Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background
                ) {
                    Column(modifier = Modifier.fillMaxSize()) {
                        ServerControlPanel(
                            onStart = { startService(Intent(this@MainActivity, ServerService::class.java)) },
                            onStop = { 
                                val intent = Intent(this@MainActivity, ServerService::class.java)
                                intent.action = "STOP"
                                startService(intent)
                            }
                        )
                        Divider(thickness = 2.dp)
                        AdminScreen()
                    }
                }
            }
        }
    }
}

@Composable
fun ServerControlPanel(onStart: () -> Unit, onStop: () -> Unit) {
    var isRunning by remember { mutableStateOf(false) }
    
    Row(
        modifier = Modifier.fillMaxWidth().padding(16.dp),
        horizontalArrangement = Arrangement.SpaceBetween,
        verticalAlignment = androidx.compose.ui.Alignment.CenterVertically
    ) {
        Text("Server Status: ${if (isRunning) "RUNNING" else "STOPPED"}", style = MaterialTheme.typography.titleMedium)
        Button(onClick = {
            if (isRunning) onStop() else onStart()
            isRunning = !isRunning
        }) {
            Text(if (isRunning) "Stop Server" else "Start Server")
        }
    }
}
