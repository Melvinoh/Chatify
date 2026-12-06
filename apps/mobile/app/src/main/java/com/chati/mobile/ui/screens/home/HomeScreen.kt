package com.chati.mobile.ui.screens.home

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.chati.mobile.ui.theme.ChatiColors
import com.clerk.ui.userbutton.UserButton

private data class Chat(
    val name: String,
    val last: String,
    val time: String,
    val unread: Int,
    val group: Boolean = false
)

private val sampleStories = listOf("Your story", "Amina", "Brian", "Faith", "Kevin", "Wanjiru")

private val sampleChats = listOf(
    Chat("Amina Otieno", "Are we still meeting today?", "10:42", 2),
    Chat("Design Team", "Brian: New mockups are ready", "09:15", 5, true),
    Chat("Brian Kamau", "Sent you the files", "Yesterday", 0),
    Chat("Faith Njeri", "Haha that was funny", "Yesterday", 1),
    Chat("Study Group", "Kevin: Exam is on Friday", "Mon", 0, true),
    Chat("Wanjiru Mwangi", "Thanks a lot!", "Sun", 0),
    Chat("Kevin Mutua", "Call me when you are free", "Sat", 3)
)

private val avatarColors = listOf(
    Color(0xFF0636C9), Color(0xFF12C8FF), Color(0xFF7C3AED),
    Color(0xFFF59E0B), Color(0xFF10B981), Color(0xFFEF4444)
)

@Composable
private fun Avatar(name: String, size: Int) {
    val color = avatarColors[(name.hashCode() and 0x7fffffff) % avatarColors.size]
    Box(
        Modifier.size(size.dp).clip(CircleShape).background(color),
        contentAlignment = Alignment.Center
    ) {
        Text(
            name.take(1).uppercase(),
            color = Color.White,
            fontSize = (size / 2.5f).sp,
            fontWeight = FontWeight.SemiBold
        )
    }
}

@Composable
private fun StoryItem(name: String, isYou: Boolean) {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.width(68.dp)
    ) {
        Box(
            Modifier
                .size(64.dp)
                .border(
                    BorderStroke(2.dp, if (isYou) ChatiColors.Divider else ChatiColors.StoryRing),
                    CircleShape
                )
                .padding(4.dp),
            contentAlignment = Alignment.Center
        ) {
            Avatar(name, 52)
            if (isYou) PlusBadge()
        }
        Spacer(Modifier.height(6.dp))
        Text(
            name,
            fontSize = 12.sp,
            color = ChatiColors.TextSecondary,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis
        )
    }
}

@Composable
private fun BoxScope.PlusBadge() {
    Box(
        Modifier
            .align(Alignment.BottomEnd)
            .size(20.dp)
            .clip(CircleShape)
            .background(ChatiColors.Primary),
        contentAlignment = Alignment.Center
    ) {
        Text("+", color = Color.White, fontSize = 14.sp, fontWeight = FontWeight.Bold)
    }
}

@Composable
private fun FilterPills(selected: String, onSelect: (String) -> Unit) {
    Row(
        Modifier.padding(horizontal = 16.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp)
    ) {
        listOf("All", "Unread", "Groups").forEach { label ->
            val active = label == selected
            Box(
                Modifier
                    .clip(RoundedCornerShape(20.dp))
                    .background(if (active) ChatiColors.Primary else ChatiColors.Surface)
                    .clickable { onSelect(label) }
                    .padding(horizontal = 16.dp, vertical = 8.dp)
            ) {
                Text(
                    label,
                    color = if (active) Color.White else ChatiColors.TextSecondary,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Medium
                )
            }
        }
    }
}

@Composable
private fun ChatRow(chat: Chat) {
    Row(
        Modifier
            .fillMaxWidth()
            .clickable { }
            .padding(horizontal = 16.dp, vertical = 10.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Avatar(chat.name, 52)
        Spacer(Modifier.width(12.dp))
        Column(Modifier.weight(1f)) {
            Text(
                chat.name,
                fontSize = 16.sp,
                fontWeight = FontWeight.SemiBold,
                color = ChatiColors.TextPrimary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Spacer(Modifier.height(2.dp))
            Text(
                chat.last,
                fontSize = 14.sp,
                color = ChatiColors.TextSecondary,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
        }
        Spacer(Modifier.width(8.dp))
        Column(horizontalAlignment = Alignment.End) {
            Text(
                chat.time,
                fontSize = 12.sp,
                color = if (chat.unread > 0) ChatiColors.Primary else ChatiColors.TextSecondary
            )
            Spacer(Modifier.height(6.dp))
            if (chat.unread > 0) {
                Box(
                    Modifier.size(20.dp).clip(CircleShape).background(ChatiColors.Badge),
                    contentAlignment = Alignment.Center
                ) {
                    Text("${chat.unread}", color = Color.White, fontSize = 11.sp)
                }
            } else {
                Spacer(Modifier.height(20.dp))
            }
        }
    }
}

@Composable
private fun BottomNav(selected: String, onSelect: (String) -> Unit) {
    Column(Modifier.fillMaxWidth().background(ChatiColors.Background)) {
        Box(Modifier.fillMaxWidth().height(1.dp).background(ChatiColors.Divider))
        Row(
            Modifier.fillMaxWidth().navigationBarsPadding().padding(vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceAround
        ) {
            listOf("💬" to "Chats", "📞" to "Calls", "👥" to "Groups", "⚙️" to "Settings")
                .forEach { (icon, label) ->
                    val active = label == selected
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier
                            .clickable { onSelect(label) }
                            .padding(horizontal = 12.dp, vertical = 4.dp)
                    ) {
                        Text(icon, fontSize = 20.sp)
                        Text(
                            label,
                            fontSize = 11.sp,
                            color = if (active) ChatiColors.Primary else ChatiColors.TextSecondary,
                            fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal
                        )
                    }
                }
        }
    }
}

@Composable
fun HomeScreen() {
    var filter by remember { mutableStateOf("All") }
    var tab by remember { mutableStateOf("Chats") }

    val chats = when (filter) {
        "Unread" -> sampleChats.filter { it.unread > 0 }
        "Groups" -> sampleChats.filter { it.group }
        else -> sampleChats
    }

    Column(
        Modifier
            .fillMaxSize()
            .background(ChatiColors.Background)
            .statusBarsPadding()
    ) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 16.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                "Chats",
                fontSize = 28.sp,
                fontWeight = FontWeight.Bold,
                color = ChatiColors.TextPrimary,
                modifier = Modifier.weight(1f)
            )
            Box(Modifier.size(40.dp)) { UserButton() }
        }

        LazyRow(
            contentPadding = PaddingValues(horizontal = 16.dp),
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            items(sampleStories) { StoryItem(it, it == "Your story") }
        }

        Spacer(Modifier.height(12.dp))
        FilterPills(filter) { filter = it }
        Spacer(Modifier.height(8.dp))

        LazyColumn(Modifier.weight(1f)) {
            items(chats) { ChatRow(it) }
        }

        BottomNav(tab) { tab = it }
    }
}
