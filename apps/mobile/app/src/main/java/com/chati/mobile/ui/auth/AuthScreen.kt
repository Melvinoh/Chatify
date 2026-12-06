package com.chati.mobile.ui.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import com.chati.mobile.ui.theme.ChatiColors
import com.clerk.ui.auth.AuthView

@Composable
fun AuthScreen(@Suppress("UNUSED_PARAMETER") vm: AuthViewModel) {
    Box(
        Modifier.fillMaxSize().background(ChatiColors.Bg).statusBarsPadding().imePadding()
    ) {
        AuthView(modifier = Modifier.fillMaxSize())
    }
}
