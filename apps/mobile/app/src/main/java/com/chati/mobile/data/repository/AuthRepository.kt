package com.chati.mobile.data.repository

import com.chati.mobile.data.auth.ClerkAuthSource
import com.chati.mobile.data.model.User
import com.chati.mobile.data.remote.ApiService
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

class AuthRepository(private val api: ApiService) {
    private val _me = MutableStateFlow<User?>(null)
    val me: StateFlow<User?> = _me

    suspend fun awaitReady() = ClerkAuthSource.awaitReady()
    fun isSignedIn(): Boolean = ClerkAuthSource.isSignedIn()

    /** Calling /api/me also makes the server create the user, like the web does on login. */
    suspend fun loadMe() { runCatching { _me.value = api.me() } }

    suspend fun signOut() {
        ClerkAuthSource.signOut()
        _me.value = null
    }
}
