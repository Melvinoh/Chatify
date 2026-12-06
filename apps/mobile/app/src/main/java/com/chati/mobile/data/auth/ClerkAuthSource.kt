package com.chati.mobile.data.auth

import com.clerk.api.Clerk
import com.clerk.api.network.serialization.onSuccess
import kotlinx.coroutines.flow.first

/** The ONLY file that talks to the Clerk SDK (besides the AuthView screen). */
object ClerkAuthSource {
    suspend fun awaitReady() { Clerk.isInitialized.first { it } }

    fun isSignedIn(): Boolean = Clerk.session != null

    suspend fun signOut() { Clerk.auth.signOut() }

    suspend fun token(): String? {
        var token: String? = null
        Clerk.auth.getToken().onSuccess { token = it }
        return token
    }
}
