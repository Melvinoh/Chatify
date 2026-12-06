package com.chati.mobile

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.viewModels
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.chati.mobile.ui.auth.AuthScreen
import com.chati.mobile.ui.auth.AuthStage
import com.chati.mobile.ui.auth.AuthViewModel
import com.chati.mobile.ui.theme.ChatiColors
import com.chati.mobile.ui.theme.ChatiTheme

class MainActivity : ComponentActivity() {
    private val authVm: AuthViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            ChatiTheme {
                val state by authVm.state.collectAsState()
                when (state.stage) {
                    AuthStage.Loading -> Box(Modifier.fillMaxSize(), Alignment.Center) {
                        CircularProgressIndicator(color = ChatiColors.Blue)
                    }
                    AuthStage.SignedOut -> AuthScreen(authVm)
                    AuthStage.SignedIn -> Column(
                        Modifier.fillMaxSize(), Arrangement.Center, Alignment.CenterHorizontally
                    ) {
                        Text("Signed in. Chats come in batch 2.")
                        Button(onClick = { authVm.signOut() }) { Text("Sign out") }
                    }
                }
            }
        }
    }
}
