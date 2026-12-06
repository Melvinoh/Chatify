package com.chati.mobile.data.model

import com.google.gson.annotations.SerializedName

data class User(
    @SerializedName("_id") val uid: String? = null,
    val id: String? = null,
    val name: String? = null,
    val email: String? = null,
    val avatar: String? = null,
    val phone: String? = null,
    val about: String? = null,
    val lastSeen: String? = null
) {
    val key: String get() = uid ?: id ?: ""
    val displayName: String get() = name?.takeIf { it.isNotBlank() } ?: email ?: "Unknown"
}

data class LastMessage(val text: String? = null, val type: String? = null, val createdAt: String? = null)

data class Chat(
    @SerializedName("_id") val id: String? = null,
    val isGroup: Boolean? = null,
    val name: String? = null,
    val avatar: String? = null,
    @SerializedName("members") val memberList: List<User>? = null,
    val lastMessage: LastMessage? = null,
    val unreadCount: Int? = null,
    val updatedAt: String? = null
) {
    val key: String get() = id ?: ""
    val group: Boolean get() = isGroup == true
    val members: List<User> get() = memberList.orEmpty()
    val unread: Int get() = unreadCount ?: 0
}

data class Message(
    @SerializedName("_id") val id: String? = null,
    val sender: User? = null,
    val text: String? = null,
    val type: String? = null,
    val mediaUrl: String? = null,
    val fileName: String? = null,
    val fileSize: Long? = null,
    val createdAt: String? = null,
    val deliveredAt: String? = null,
    val readAt: String? = null
)

data class StatusViewer(val user: User? = null, val viewedAt: String? = null)

data class StatusItem(
    @SerializedName("_id") val id: String? = null,
    val user: User? = null,
    val type: String? = null,
    val text: String? = null,
    val mediaUrl: String? = null,
    val fileName: String? = null,
    val createdAt: String? = null,
    @SerializedName("viewers") val viewerList: List<StatusViewer>? = null
) {
    val viewers: List<StatusViewer> get() = viewerList.orEmpty()
}

data class UploadResult(val url: String? = null, val kind: String? = null, val name: String? = null, val size: Long? = null)

data class OpenChatBody(val userId: String)
data class SendMessageBody(
    val text: String? = null, val type: String? = null, val mediaUrl: String? = null,
    val fileName: String? = null, val fileSize: Long? = null
)
data class ProfileBody(val name: String, val phone: String, val about: String, val avatar: String)
data class CreateGroupBody(val name: String, val memberIds: List<String>)
data class GroupPatchBody(val avatar: String)
data class StatusBody(val type: String, val text: String? = null, val mediaUrl: String? = null, val fileName: String? = null)
