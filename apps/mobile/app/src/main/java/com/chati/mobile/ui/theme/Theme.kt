package com.chati.mobile.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

object ChatiColors {
    val Blue = Color(0xFF1E88FF)
    val Bg = Color(0xFFFFFFFF)
    val Soft = Color(0xFFF2F3F5)
    val Text = Color(0xFF111418)
    val Muted = Color(0xFF8A8F98)
    val Page = Color(0xFFE9EAED)
    val Online = Color(0xFF20B968)
    val Unread = Color(0xFF25D366)
    val TickRead = Color(0xFF53BDEB)
    val StatusGreen = Color(0xFF00A884)
    val Danger = Color(0xFFE53935)
    val PillText = Color(0xFF555555)
    val NavText = Color(0xFF6B7078)
    val Avatars = listOf(
        Color(0xFF5B8DEF), Color(0xFFE0775B), Color(0xFF4CAF8A),
        Color(0xFFA06BD6), Color(0xFFE0A23B), Color(0xFFD1568F)
    )
}

@Composable
fun ChatiTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = lightColorScheme(
            primary = ChatiColors.Blue,
            onPrimary = Color.White,
            background = ChatiColors.Bg,
            surface = ChatiColors.Bg,
            onBackground = ChatiColors.Text,
            onSurface = ChatiColors.Text,
            error = ChatiColors.Danger
        ),
        content = content
    )
}
