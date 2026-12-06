package com.chati.mobile.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.chati.mobile.ServiceLocator
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class AuthStage { Loading, SignedOut, SignedIn }

data class AuthUiState(val stage: AuthStage = AuthStage.Loading)

class AuthViewModel : ViewModel() {
    private val repo = ServiceLocator.authRepository
    private val _state = MutableStateFlow(AuthUiState())
    val state: StateFlow<AuthUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            repo.awaitReady()
            while (true) {
                val signedIn = repo.isSignedIn()
                val current = _state.value.stage
                if (signedIn && current != AuthStage.SignedIn) {
                    repo.loadMe()
                    _state.update { it.copy(stage = AuthStage.SignedIn) }
                } else if (!signedIn && current != AuthStage.SignedOut) {
                    _state.update { it.copy(stage = AuthStage.SignedOut) }
                }
                delay(500)
            }
        }
    }

    fun signOut() {
        viewModelScope.launch { repo.signOut() }
    }
}
