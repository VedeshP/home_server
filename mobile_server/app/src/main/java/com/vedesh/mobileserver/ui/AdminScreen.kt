package com.vedesh.mobileserver.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.Settings
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.viewmodel.compose.viewModel
import java.io.File

@Composable
fun AdminScreen(viewModel: AdminViewModel = viewModel()) {
    val apiKey by viewModel.tmdbApiKey.collectAsState()
    val unmappedFiles by viewModel.unmappedFiles.collectAsState()
    val ingestStatus by viewModel.ingestStatus.collectAsState()

    var tmdbId by remember { mutableStateOf("") }
    var mediaType by remember { mutableStateOf("MOVIE") }
    var selectedFile by remember { mutableStateOf<File?>(null) }
    var showSettings by remember { mutableStateOf(false) }

    if (showSettings) {
        var tempKey by remember { mutableStateOf(apiKey) }
        AlertDialog(
            onDismissRequest = { showSettings = false },
            title = { Text("Settings") },
            text = {
                OutlinedTextField(
                    value = tempKey,
                    onValueChange = { tempKey = it },
                    label = { Text("TMDB API Key") }
                )
            },
            confirmButton = {
                Button(onClick = { 
                    viewModel.saveApiKey(tempKey)
                    showSettings = false 
                }) {
                    Text("Save")
                }
            }
        )
    }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("Admin Dashboard", style = MaterialTheme.typography.headlineMedium)
            Button(onClick = { showSettings = true }) {
                Text("Settings")
            }
        }
        
        Spacer(modifier = Modifier.height(16.dp))

        if (apiKey.isEmpty()) {
            Card(modifier = Modifier.fillMaxWidth(), colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.errorContainer)) {
                Text("Please set your TMDB API Key in Settings to ingest media.", modifier = Modifier.padding(16.dp))
            }
            Spacer(modifier = Modifier.height(16.dp))
        }

        val context = LocalContext.current
        Button(onClick = { 
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R && !Environment.isExternalStorageManager()) {
                val intent = Intent(Settings.ACTION_MANAGE_APP_ALL_FILES_ACCESS_PERMISSION)
                intent.data = Uri.parse("package:${context.packageName}")
                context.startActivity(intent)
            } else {
                viewModel.scanForFiles()
            }
        }, modifier = Modifier.fillMaxWidth()) {
            Text("Scan Directory (Movies/HomeServer)")
        }

        Spacer(modifier = Modifier.height(16.dp))
        
        Text("Unmapped Files:", style = MaterialTheme.typography.titleMedium)
        LazyColumn(modifier = Modifier.weight(1f)) {
            items(unmappedFiles) { file ->
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(vertical = 4.dp)
                        .clickable { selectedFile = file },
                    colors = CardDefaults.cardColors(
                        containerColor = if (selectedFile == file) MaterialTheme.colorScheme.primaryContainer else MaterialTheme.colorScheme.surfaceVariant
                    )
                ) {
                    Text(file.name, modifier = Modifier.padding(16.dp))
                }
            }
        }

        if (selectedFile != null) {
            val searchResults by viewModel.searchResults.collectAsState()
            var searchQuery by remember { mutableStateOf(selectedFile?.nameWithoutExtension ?: "") }

            Card(modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("Selected: ${selectedFile?.name}", style = MaterialTheme.typography.titleSmall)
                    
                    Row(modifier = Modifier.fillMaxWidth(), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                        OutlinedTextField(
                            value = searchQuery,
                            onValueChange = { searchQuery = it },
                            label = { Text("Search TMDB") },
                            modifier = Modifier.weight(1f)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Button(onClick = { viewModel.searchTmdb(searchQuery, mediaType) }) {
                            Text("Search")
                        }
                    }
                    
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                        Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                            RadioButton(selected = mediaType == "MOVIE", onClick = { mediaType = "MOVIE" })
                            Text("Movie")
                        }
                        Row(verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                            RadioButton(selected = mediaType == "SERIES", onClick = { mediaType = "SERIES" })
                            Text("Series")
                        }
                    }

                    if (searchResults.isNotEmpty()) {
                        Spacer(modifier = Modifier.height(8.dp))
                        Text("Results:", style = MaterialTheme.typography.titleSmall)
                        LazyColumn(modifier = Modifier.heightIn(max = 200.dp)) {
                            items(searchResults) { result ->
                                val title = result.title ?: result.name ?: "Unknown"
                                val year = result.releaseDate?.take(4) ?: result.firstAirDate?.take(4) ?: ""
                                Card(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 4.dp)
                                        .clickable { 
                                            selectedFile?.let { file ->
                                                viewModel.ingestFile(result.id.toString(), file, mediaType)
                                                viewModel.clearSearch()
                                                selectedFile = null
                                            }
                                        },
                                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondaryContainer)
                                ) {
                                    Text("$title ($year)", modifier = Modifier.padding(12.dp))
                                }
                            }
                        }
                    }
                }
            }
        }
        
        ingestStatus?.let {
            Spacer(modifier = Modifier.height(8.dp))
            Text(it, color = MaterialTheme.colorScheme.primary)
        }
    }
}
