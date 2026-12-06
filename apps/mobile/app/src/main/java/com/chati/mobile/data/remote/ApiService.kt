package com.chati.mobile.data.remote

import com.chati.mobile.data.model.*
import okhttp3.MultipartBody
import retrofit2.http.*

interface ApiService {
    @GET("api/me") suspend fun me(): User

    @GET("api/chats") suspend fun chats(): List<Chat>
    @POST("api/chats") suspend fun openChat(@Body body: OpenChatBody): Chat
    @GET("api/chats/{id}/messages") suspend fun messages(@Path("id") id: String): List<Message>
    @POST("api/chats/{id}/messages") suspend fun sendMessage(@Path("id") id: String, @Body body: SendMessageBody): Message

    @GET("api/users/search") suspend fun searchUsers(@Query("email") email: String): List<User>
    @PUT("api/users/profile") suspend fun updateProfile(@Body body: ProfileBody): User

    @Multipart @POST("api/media/upload") suspend fun upload(@Part file: MultipartBody.Part): UploadResult

    @POST("api/groups") suspend fun createGroup(@Body body: CreateGroupBody): Chat
    @GET("api/groups/{id}") suspend fun group(@Path("id") id: String): Chat
    @PATCH("api/groups/{id}") suspend fun patchGroup(@Path("id") id: String, @Body body: GroupPatchBody): Chat
    @POST("api/groups/{id}/leave") suspend fun leaveGroup(@Path("id") id: String): Any

    @GET("api/status") suspend fun statuses(): List<StatusItem>
    @POST("api/status") suspend fun postStatus(@Body body: StatusBody): StatusItem
    @POST("api/status/{id}/view") suspend fun viewStatus(@Path("id") id: String): Any
    @DELETE("api/status/{id}") suspend fun deleteStatus(@Path("id") id: String): Any
}
