package com.chati.mobile.ui.screens.home

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.chati.mobile.ui.theme.ChatiColors
import com.clerk.ui.userbutton.UserButton

@Composable
private fun Avatar(name: String, size: Int) {
    Box(
        Modifier.size(size.dp).clip(CircleShape).background(ChatiColors.SurfaceHigh),
        contentAlignment = Alignment.Center
    ) {
        Text(
            name.take(1).uppercase(),
            color = ChatiColors.Accent,
            fontSize = (size / 2.5f).sp,
            fontWeight = FontWeight.SemiBold
        )
    }
}

@Composable
private fun YourStory() {
    Column(
        horizontalAlignment = Alignment.CenterHorizontally,
        modifier = Modifier.width(68.dp)
    ) {
        Box(
            Modifier
                .size(64.dp)
                .border(2.dp, ChatiColors.Accent, CircleShape)
                .padding(4.dp),
            contentAlignment = Alignment.Center
        ) {
            Box(
                Modifier.fillMaxSize().clip(CircleShape).background(ChatiColors.SurfaceHigh),
                contentAlignment = Alignment.Center
            ) {
                Text("+", color = ChatiColors.Accent, fontSize = 26.sp)
            }
        }
        Spacer(Modifier.height(6.dp))
        Text("Your story", fontSize = 12.sp, color = ChatiColors.TextSecondary, maxLines = 1)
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
                    .background(if (active) ChatiColors.Accent else ChatiColors.Surface)
                    .clickable { onSelect(label) }
                    .padding(horizontal = 16.dp, vertical = 8.dp)
            ) {
                Text(
                    label,
                    color = if (active) ChatiColors.OnAccent else ChatiColors.TextSecondary,
                    fontSize = 13.sp,
                    fontWeight = FontWeight.Medium
                )
            }
        }
    }
}

@Composable
private fun ChatRow(chat: ChatItem) {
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
                chat.lastMessage,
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
                color = if (chat.unread > 0) ChatiColors.Accent else ChatiColors.TextSecondary
            )
            Spacer(Modifier.height(6.dp))
            if (chat.unread > 0) {
                Box(
                    Modifier.size(20.dp).clip(CircleShape).background(ChatiColors.Accent),
                    contentAlignment = Alignment.Center
                ) {
                    Text("${chat.unread}", color = ChatiColors.OnAccent, fontSize = 11.sp)
                }
            } else {
                Spacer(Modifier.height(20.dp))
            }
        }
    }
}

@Composable
private fun ChatsContent(state: HomeUiState) {
    var filter by remember { mutableStateOf("All") }

    Column(Modifier.fillMaxSize()) {
        Text(
            "Chats",
            fontSize = 28.sp,
            fontWeight = FontWeight.Bold,
            color = ChatiColors.TextPrimary,
            modifier = Modifier.padding(horizontal = 16.dp, vertical = 12.dp)
        )
        LazyRow(contentPadding = PaddingValues(horizontal = 16.dp)) {
            item { YourStory() }
        }
        Spacer(Modifier.height(12.dp))
        FilterPills(filter) { filter = it }
        Spacer(Modifier.height(8.dp))

        when (state) {
            HomeUiState.Loading -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                CircularProgressIndicator(color = ChatiColors.Accent)
            }

            is HomeUiState.Error -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                Text(state.message, color = ChatiColors.TextSecondary)
            }

            is HomeUiState.Data -> {
                val chats = when (filter) {
                    "Unread" -> state.chats.filter { it.unread > 0 }
                    "Groups" -> state.chats.filter { it.isGroup }
                    else -> state.chats
                }
                if (chats.isEmpty()) {
                    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text("No chats yet", color = ChatiColors.TextPrimary, fontSize = 16.sp)
                            Spacer(Modifier.height(4.dp))
                            Text("Tap + to start a new chat", color = ChatiColors.TextSecondary, fontSize = 13.sp)
                        }
                    }
                } else {
                    LazyColumn(contentPadding = PaddingValues(bottom = 110.dp)) {
                        items(chats, key = { it.id }) { ChatRow(it) }
                    }
                }
            }
        }
    }
}

@Composable
private fun FloatingNav(
    modifier: Modifier,
    selected: String,
    onSelect: (String) -> Unit,
    onAdd: () -> Unit
) {
    Row(
        modifier
            .fillMaxWidth()
            .navigationBarsPadding()
            .padding(horizontal = 16.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Row(
            Modifier
                .weight(1f)
                .clip(RoundedCornerShape(32.dp))
                .background(ChatiColors.SurfaceHigh)
                .padding(horizontal = 8.dp, vertical = 8.dp),
            horizontalArrangement = Arrangement.SpaceAround
        ) {
            listOf("💬" to "Chats", "📞" to "Call", "◎" to "Updates", "👤" to "Profile")
                .forEach { (icon, label) ->
                    val active = label == selected
                    Column(
                        horizontalAlignment = Alignment.CenterHorizontally,
                        modifier = Modifier
                            .clip(RoundedCornerShape(20.dp))
                            .background(if (active) ChatiColors.Accent else ChatiColors.SurfaceHigh)
                            .clickable { onSelect(label) }
                            .padding(horizontal = 10.dp, vertical = 6.dp)
                    ) {
                        Text(icon, fontSize = 18.sp)
                        Text(
                            label,
                            fontSize = 10.sp,
                            color = if (active) ChatiColors.OnAccent else ChatiColors.TextSecondary,
                            fontWeight = FontWeight.Medium
                        )
                    }
                }
        }
        Box(
            Modifier
                .size(56.dp)
                .clip(CircleShape)
                .background(ChatiColors.Accent)
                .clickable { onAdd() },
            contentAlignment = Alignment.Center
        ) {
            Text("+", color = ChatiColors.OnAccent, fontSize = 28.sp, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
fun HomeScreen(viewModel: HomeViewModel = viewModel()) {
    val state by viewModel.uiState.collectAsState()
    var tab by remember { mutableStateOf("Chats") }

    Box(
        Modifier
            .fillMaxSize()
            .background(ChatiColors.Background)
    ) {
        Box(Modifier.fillMaxSize().statusBarsPadding()) {
            when (tab) {
                "Chats" -> ChatsContent(state)
                "Profile" -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    UserButton()
                }
                else -> Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Text("$tab is coming soon", color = ChatiColors.TextSecondary)
                }
            }
        }
        FloatingNav(
            modifier = Modifier.align(Alignment.BottomCenter),
            selected = tab,
            onSelect = { tab = it },
            onAdd = { }
        )
    }
}
