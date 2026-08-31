package com.vedesh.mobileserver.ui

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.grid.GridCells
import androidx.compose.foundation.lazy.grid.LazyVerticalGrid
import androidx.compose.foundation.lazy.grid.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import coil.compose.AsyncImage
import com.vedesh.mobileserver.data.local.MediaEntity
import java.io.File

@Composable
fun LibraryScreen(viewModel: AdminViewModel) {
    val ingestedMedia by viewModel.ingestedMedia.collectAsState()
    
    var editingMedia by remember { mutableStateOf<MediaEntity?>(null) }
    var editTitle by remember { mutableStateOf("") }
    var editOverview by remember { mutableStateOf("") }
    var editFilePath by remember { mutableStateOf("") }

    LaunchedEffect(Unit) {
        viewModel.loadIngestedMedia()
    }

    Column(modifier = Modifier.fillMaxSize().padding(16.dp)) {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text("Ingested Library", style = MaterialTheme.typography.headlineMedium)
            Button(onClick = { viewModel.loadIngestedMedia() }) {
                Text("Refresh")
            }
        }
        
        Spacer(modifier = Modifier.height(16.dp))

        if (ingestedMedia.isEmpty()) {
            Text("No media ingested yet. Go to Ingest tab to add some.")
        } else {
            LazyVerticalGrid(
                columns = GridCells.Adaptive(minSize = 120.dp),
                contentPadding = PaddingValues(4.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.weight(1f)
            ) {
                items(ingestedMedia) { media ->
                    Card(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { 
                                editingMedia = media
                                editTitle = media.title
                                editOverview = media.overview
                                editFilePath = media.file_path ?: ""
                            },
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surfaceVariant)
                    ) {
                        Column {
                            AsyncImage(
                                model = File(media.poster_path ?: ""),
                                contentDescription = media.title,
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .aspectRatio(2f / 3f),
                                contentScale = androidx.compose.ui.layout.ContentScale.Crop
                            )
                            Text(
                                text = media.title, 
                                style = MaterialTheme.typography.labelMedium,
                                modifier = Modifier.padding(8.dp),
                                maxLines = 1,
                                overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis
                            )
                        }
                    }
                }
            }
        }
    }

    if (editingMedia != null) {
        Dialog(onDismissRequest = { editingMedia = null }) {
            Card(modifier = Modifier.fillMaxWidth().padding(16.dp)) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("Edit Media", style = MaterialTheme.typography.titleLarge)
                    Spacer(modifier = Modifier.height(16.dp))
                    
                    OutlinedTextField(
                        value = editTitle,
                        onValueChange = { editTitle = it },
                        label = { Text("Title") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = editOverview,
                        onValueChange = { editOverview = it },
                        label = { Text("Overview") },
                        modifier = Modifier.fillMaxWidth(),
                        maxLines = 3
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    OutlinedTextField(
                        value = editFilePath,
                        onValueChange = { editFilePath = it },
                        label = { Text("File Path") },
                        modifier = Modifier.fillMaxWidth()
                    )
                    
                    Spacer(modifier = Modifier.height(16.dp))
                    Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                        TextButton(onClick = { 
                            editingMedia?.id?.let { viewModel.deleteMedia(it) }
                            editingMedia = null 
                        }, colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.error)) {
                            Text("Delete")
                        }
                        Spacer(modifier = Modifier.width(8.dp))
                        TextButton(onClick = { editingMedia = null }) {
                            Text("Cancel")
                        }
                        Spacer(modifier = Modifier.width(8.dp))
                        Button(onClick = { 
                            editingMedia?.let {
                                val updated = it.copy(title = editTitle, overview = editOverview, file_path = editFilePath)
                                viewModel.updateMedia(updated)
                            }
                            editingMedia = null
                        }) {
                            Text("Save")
                        }
                    }
                }
            }
        }
    }
}


