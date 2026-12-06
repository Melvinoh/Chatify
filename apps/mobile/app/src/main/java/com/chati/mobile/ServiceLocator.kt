package com.chati.mobile

import com.chati.mobile.data.auth.ClerkAuthSource
import com.chati.mobile.data.remote.ApiClient
import com.chati.mobile.data.remote.ApiService
import com.chati.mobile.data.repository.AuthRepository

object ServiceLocator {
    val api: ApiService by lazy { ApiClient.create { ClerkAuthSource.token() } }
    val authRepository: AuthRepository by lazy { AuthRepository(api) }
}
