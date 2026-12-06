package com.chati.mobile.data.auth

import com.clerk.api.Clerk
import kotlinx.coroutines.flow.first

/**
 * The ONLY file that talks to the Clerk Android SDK. Its API is still in beta and changes
 * between versions, so any build error from Clerk will be in here.
 */
object ClerkAuthSource {
    suspend fun awaitReady() { Clerk.isInitialized.first { it } }

    fun isSignedIn(): Boolean = Clerk.session != null

    suspend fun signIn(email: String, password: String): Result<Unit> {
        var out: Result<Unit> = Result.success(Unit)
        Clerk.auth.signInWithPassword {
            identifier = email
            this.password = password
        }.onFailure {
            out = Result.failure(Exception("Could not sign in. Check your email and password."))
        }
        return out
    }

    /** Creates the account and emails a verification code. */
    suspend fun startSignUp(fullName: String, email: String, password: String): Result<Unit> {
        val parts = fullName.trim().split(" ", limit = 2)
        var out: Result<Unit> = Result.success(Unit)
        Clerk.auth.signUp {
            this.email = email
            this.password = password
            firstName = parts.firstOrNull().orEmpty()
            lastName = parts.getOrNull(1).orEmpty()
        }.onFailure {
            out = Result.failure(Exception("Could not create the account. Try another email or a stronger password."))
        }
        if (out.isFailure) return out
        Clerk.auth.currentSignUp?.sendEmailCode()?.onFailure {
            out = Result.failure(Exception("Could not send the verification code."))
        }
        return out
    }

    suspend fun verifySignUp(code: String): Result<Unit> {
        var out: Result<Unit> = Result.success(Unit)
        Clerk.auth.currentSignUp?.verifyCode(code)?.onFailure {
            out = Result.failure(Exception("That code is not correct."))
        }
        return out
    }

    suspend fun signOut() { Clerk.auth.signOut() }

    suspend fun token(): String? {
        var token: String? = null
        Clerk.auth.getToken().onSuccess { token = it }
        return token
    }
}
