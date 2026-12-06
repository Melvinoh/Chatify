package com.chati.mobile.data.remote

import com.chati.mobile.BuildConfig
import com.google.gson.JsonParser
import kotlinx.coroutines.runBlocking
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.logging.HttpLoggingInterceptor
import retrofit2.HttpException
import retrofit2.Retrofit
import retrofit2.converter.gson.GsonConverterFactory
import java.util.concurrent.TimeUnit

object ApiClient {
    fun create(tokenProvider: suspend () -> String?): ApiService {
        val auth = Interceptor { chain ->
            val token = runBlocking { tokenProvider() }
            val request = chain.request().newBuilder().apply {
                if (token != null) header("Authorization", "Bearer $token")
            }.build()
            chain.proceed(request)
        }
        val client = OkHttpClient.Builder()
            .addInterceptor(auth)
            .addInterceptor(HttpLoggingInterceptor().apply { level = HttpLoggingInterceptor.Level.BASIC })
            .connectTimeout(20, TimeUnit.SECONDS)
            .readTimeout(30, TimeUnit.SECONDS)
            .build()
        return Retrofit.Builder()
            .baseUrl(BuildConfig.API_BASE_URL.trimEnd('/') + "/")
            .client(client)
            .addConverterFactory(GsonConverterFactory.create())
            .build()
            .create(ApiService::class.java)
    }
}

/** Turns any exception into the same kind of message the web shows in its toast. */
fun Throwable.friendlyMessage(): String {
    if (this is HttpException) {
        val body = response()?.errorBody()?.string()
        val serverMessage = runCatching {
            JsonParser.parseString(body).asJsonObject.get("error").asString
        }.getOrNull()
        return serverMessage ?: "Request failed (${code()})"
    }
    return message ?: "Something went wrong"
}
