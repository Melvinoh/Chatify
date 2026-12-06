package com.chati.mobile.data.repository

import com.chati.mobile.data.auth.ClerkAuthSource
import com.chati.mobile.data.model.User
import com.chati.mobile.data.remote.ApiService
import com.chati.mobile.data.remote.friendlyMessage
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow

class AuthRepository(private val api: ApiService) {
    private val _me = MutableStateFlow<User?>(null)
    val me: StateFlow<User?> = _me

    suspend fun restoreSession(): Boolean {
        ClerkAuthSource.awaitReady()
        if (!ClerkAuthSource.isSignedIn()) return false
        runCatching { _me.value = api.me() }
        return true
    }

    suspend fun signIn(email: String, password: String): Result<Unit> =
        ClerkAuthSource.signIn(email, password).mapCatching { _me.value = api.me() }
            .recoverCatching { throw Exception(it.friendlyMessage()) }

    suspend fun startSignUp(name: String, email: String, password: String) =
        ClerkAuthSource.startSignUp(name, email, password)

    suspend fun verifySignUp(code: String): Result<Unit> =
        ClerkAuthSource.verifySignUp(code).mapCatching { _me.value = api.me() }
            .recoverCatching { throw Exception(it.friendlyMessage()) }

    suspend fun signOut() {
        ClerkAuthSource.signOut()
        _me.value = null
    }
}
