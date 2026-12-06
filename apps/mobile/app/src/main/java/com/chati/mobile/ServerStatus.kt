package com.chati.mobile

import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import okhttp3.Request

@Composable
fun ServerStatus() {
    var status by remember { mutableStateOf("Checking server...") }

    LaunchedEffect(Unit) {
        status = withContext(Dispatchers.IO) {
            try {
                val request = Request.Builder()
                    .url(ServerConfig.BASE_URL + "/health")
                    .build()
                OkHttpClient().newCall(request).execute().use { response ->
                    "Server: HTTP ${response.code} - ${response.body?.string()}"
                }
            } catch (e: Exception) {
                "Server error: ${e.message}"
            }
        }
    }
    Text(status)
}
