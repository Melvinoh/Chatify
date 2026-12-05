package com.chati.mobile.ui.screens.splash

import androidx.compose.animation.core.*
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.text.BasicText
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import kotlinx.coroutines.delay

private val Blue = Color(0xFF0636C9)
private val Cyan = Color(0xFF12C8FF)
private val DotBlue = Color(0xFF0A4BFF)

@Composable
fun SplashScreen(onFinished: () -> Unit) {
    val t = rememberInfiniteTransition(label = "dots")
    val dots = List(3) { i ->
        t.animateFloat(
            0f, 0f,
            infiniteRepeatable(
                keyframes { durationMillis = 1200; 0f at 0; 1f at 360; 0f at 720 },
                initialStartOffset = StartOffset(i * 200)
            ),
            label = "d$i"
        )
    }
    var visible by remember { mutableStateOf(false) }
    val alpha by animateFloatAsState(if (visible) 1f else 0f, tween(600), label = "fade")
    LaunchedEffect(Unit) { visible = true; delay(2200); onFinished() }

    Box(Modifier.fillMaxSize().background(Blue), contentAlignment = Alignment.Center) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Canvas(Modifier.size(132.dp, 112.dp)) {
                val w = size.width
                val h = size.height
                val bh = h * 0.8f
                drawOval(Color.White, Offset.Zero, Size(w, bh))
                val tail = Path().apply {
                    moveTo(w * 0.18f, bh * 0.78f)
                    lineTo(w * 0.10f, h)
                    lineTo(w * 0.40f, bh * 0.92f)
                    close()
                }
                drawPath(tail, Color.White)
                val r = w * 0.065f
                dots.forEachIndexed { i, d ->
                    drawCircle(DotBlue, r, Offset(w * (0.34f + 0.16f * i), bh / 2 - d.value * r * 1.6f))
                }
            }
            Spacer(Modifier.height(28.dp))
            BasicText(
                "CHATI",
                style = TextStyle(
                    Color.White.copy(alpha = alpha),
                    fontSize = 30.sp,
                    fontWeight = FontWeight.Medium,
                    letterSpacing = 6.sp
                )
            )
            Spacer(Modifier.height(6.dp))
            BasicText(
                "Chat without limits",
                style = TextStyle(Cyan.copy(alpha = alpha), fontSize = 13.sp)
            )
        }
    }
}
