package com.chati.mobile

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.splashscreen.SplashScreen.Companion.installSplashScreen
import com.chati.mobile.ui.screens.home.HomeScreen
import com.chati.mobile.ui.screens.splash.SplashScreen
import com.clerk.ui.auth.AuthView

class MainActivity : ComponentActivity() {

    private val viewModel: MainViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        val prefs = getSharedPreferences("crash", MODE_PRIVATE)
        val crash = prefs.getString("trace", null)
        if (crash != null) prefs.edit().remove("trace").apply()

        installSplashScreen()
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            if (crash != null) {
                Column(
                    Modifier
                        .fillMaxSize()
                        .statusBarsPadding()
                        .verticalScroll(rememberScrollState())
                        .padding(16.dp)
                ) {
                    Text("CRASH LOG - screenshot this", fontSize = 14.sp)
                    Text(crash.take(3500), fontSize = 10.sp)
                }
            } else {
                var showSplash by remember { mutableStateOf(true) }
                val state by viewModel.uiState.collectAsState()

                if (showSplash) {
                    SplashScreen(onFinished = { showSplash = false })
                } else {
                    when (state) {
                        MainUiState.Loading -> Box(
                            Modifier.fillMaxSize(),
                            contentAlignment = Alignment.Center
                        ) { CircularProgressIndicator() }

                        MainUiState.SignedOut -> Box(
                            Modifier.fillMaxSize(),
                            contentAlignment = Alignment.Center
                        ) { AuthView() }

                        MainUiState.SignedIn -> HomeScreen()
                    }
                }
            }
        }
    }
}
