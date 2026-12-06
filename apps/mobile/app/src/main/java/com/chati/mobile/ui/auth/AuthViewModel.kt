package com.chati.mobile.ui.auth

import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.chati.mobile.ServiceLocator
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class AuthStage { Loading, SignedOut, SignedIn }

data class AuthUiState(
    val stage: AuthStage = AuthStage.Loading,
    val busy: Boolean = false,
    val error: String? = null,
    val awaitingCode: Boolean = false
)

class AuthViewModel : ViewModel() {
    private val repo = ServiceLocator.authRepository
    private val _state = MutableStateFlow(AuthUiState())
    val state: StateFlow<AuthUiState> = _state.asStateFlow()

    init {
        viewModelScope.launch {
            val signedIn = repo.restoreSession()
            _state.update { it.copy(stage = if (signedIn) AuthStage.SignedIn else AuthStage.SignedOut) }
        }
    }

    fun signIn(email: String, password: String) {
        if (email.isBlank() || password.isBlank()) return fail("Enter your email and password")
        run { repo.signIn(email.trim(), password).onSuccess { signedIn() } }
    }

    fun signUp(name: String, email: String, password: String) {
        if (name.isBlank() || email.isBlank() || password.length < 8)
            return fail("Enter your name, email and a password of at least 8 characters")
        run {
            repo.startSignUp(name, email.trim(), password)
                .onSuccess { _state.update { it.copy(awaitingCode = true) } }
        }
    }

    fun verify(code: String) {
        if (code.isBlank()) return fail("Enter the code from your email")
        run { repo.verifySignUp(code.trim()).onSuccess { signedIn() } }
    }

    fun signOut() = viewModelScope.launch {
        repo.signOut()
        _state.update { AuthUiState(stage = AuthStage.SignedOut) }
    }

    fun clearError() = _state.update { it.copy(error = null) }
    fun backToForm() = _state.update { it.copy(awaitingCode = false, error = null) }

    private fun signedIn() = _state.update { it.copy(stage = AuthStage.SignedIn, awaitingCode = false) }
    private fun fail(message: String) = _state.update { it.copy(error = message) }

    private fun run(block: suspend () -> Result<*>) {
        viewModelScope.launch {
            _state.update { it.copy(busy = true, error = null) }
            block().onFailure { e -> _state.update { it.copy(error = e.message ?: "Something went wrong") } }
            _state.update { it.copy(busy = false) }
        }
    }
}
