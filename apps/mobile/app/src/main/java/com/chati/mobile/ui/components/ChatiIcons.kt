package com.chati.mobile.ui.components

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.dp

private fun icon(name: String, vararg paths: String, filled: Boolean = false): ImageVector =
    ImageVector.Builder(name, 24.dp, 24.dp, 24f, 24f).apply {
        paths.forEach { d ->
            addPath(
                pathData = addPathNodes(d),
                fill = if (filled) SolidColor(Color.Black) else null,
                stroke = if (filled) null else SolidColor(Color.Black),
                strokeLineWidth = 1.8f,
                strokeLineCap = StrokeCap.Round,
                strokeLineJoin = StrokeJoin.Round
            )
        }
    }.build()

object ChatiIcons {
    val Search = icon("search",
        "M4.5,11a6.5,6.5 0 1,0 13,0a6.5,6.5 0 1,0 -13,0", "M16,16l4.5,4.5")
    val Camera = icon("camera",
        "M6,7h12a3,3 0 0 1 3,3v7a3,3 0 0 1 -3,3H6a3,3 0 0 1 -3,-3v-7a3,3 0 0 1 3,-3z",
        "M8.8,13.5a3.2,3.2 0 1,0 6.4,0a3.2,3.2 0 1,0 -6.4,0",
        "M9,7l1.2,-2h3.6L15,7")
    val More = icon("more", filled = true, paths = arrayOf(
        "M4.4,12a1.6,1.6 0 1,0 3.2,0a1.6,1.6 0 1,0 -3.2,0",
        "M10.4,12a1.6,1.6 0 1,0 3.2,0a1.6,1.6 0 1,0 -3.2,0",
        "M16.4,12a1.6,1.6 0 1,0 3.2,0a1.6,1.6 0 1,0 -3.2,0"))
    val Back = icon("back", "M15,5l-7,7 7,7")
    val Video = icon("video",
        "M6,6.5h6a3,3 0 0 1 3,3v5a3,3 0 0 1 -3,3H6a3,3 0 0 1 -3,-3v-5a3,3 0 0 1 3,-3z",
        "M15,10.5l6,-3v9l-6,-3")
    val Send = icon("send", filled = true, paths = arrayOf("M3,11.5L21,3l-8.5,18 -2.3,-7.2z"))
    val Plus = icon("plus", "M12,5v14M5,12h14")
    val Chats = icon("chats",
        "M12,4c4.4,0 8,3 8,6.8S16.4,17.6 12,17.6c-1,0 -2,-0.1 -2.8,-0.4L5,19l1,-3.3C4.7,14.6 4,12.8 4,10.8 4,7 7.6,4 12,4z")
    val Call = icon("call",
        "M6.5,4h3l1.5,4 -2,1.3a10,10 0 0 0 5.7,5.7L16,13l4,1.5v3c0,1 -1,2 -2,2C10.8,19.5 4.5,13.2 4.5,6c0,-1 1,-2 2,-2z")
    val Updates = icon("updates",
        "M9,12a3,3 0 1,0 6,0a3,3 0 1,0 -6,0",
        "M19.5,12A7.5,7.5 0 0 1 18.929,14.87", "M17.303,17.303A7.5,7.5 0 0 1 14.87,18.929",
        "M12,19.5A7.5,7.5 0 0 1 9.13,18.929", "M6.697,17.303A7.5,7.5 0 0 1 5.071,14.87",
        "M4.5,12A7.5,7.5 0 0 1 5.071,9.13", "M6.697,6.697A7.5,7.5 0 0 1 9.13,5.071",
        "M12,4.5A7.5,7.5 0 0 1 14.87,5.071", "M17.303,6.697A7.5,7.5 0 0 1 18.929,9.13")
    val Profile = icon("profile",
        "M8.5,9a3.5,3.5 0 1,0 7,0a3.5,3.5 0 1,0 -7,0", "M5,20c1,-4 4,-5.5 7,-5.5s6,1.5 7,5.5")
    val Files = icon("files", "M7,3h7l5,5v13H7z", "M14,3v5h5")
    val Image = icon("image",
        "M6,5h12a3,3 0 0 1 3,3v8a3,3 0 0 1 -3,3H6a3,3 0 0 1 -3,-3V8a3,3 0 0 1 3,-3z",
        "M7.4,10a1.6,1.6 0 1,0 3.2,0a1.6,1.6 0 1,0 -3.2,0",
        "M4,17l5,-4 4,3 3,-2 4,3")
    val Audio = icon("audio", "M5,10v4M9,7v10M13,4v16M17,8v8M21,11v2")
    val Clip = icon("clip",
        "M6,6.5h7a3,3 0 0 1 3,3v5a3,3 0 0 1 -3,3H6a3,3 0 0 1 -3,-3v-5a3,3 0 0 1 3,-3z",
        "M16,10.5l5,-2.5v7l-5,-2.5")
}
