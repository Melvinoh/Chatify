package com.chati.mobile.ui.auth

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.chati.mobile.ui.components.ChatiIcons
import com.chati.mobile.ui.theme.ChatiColors

@Composable
fun AuthScreen(vm: AuthViewModel) {
    val state by vm.state.collectAsState()
    var isSignUp by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var email by remember { mutableStateOf("") }
    var password by remember { mutableStateOf("") }
    var code by remember { mutableStateOf("") }

    Box(
        Modifier.fillMaxSize().background(ChatiColors.Page).statusBarsPadding().imePadding(),
        contentAlignment = Alignment.Center
    ) {
        Column(
            Modifier
                .widthIn(max = 430.dp).fillMaxWidth().padding(16.dp)
                .clip(RoundedCornerShape(24.dp)).background(ChatiColors.Bg)
                .padding(24.dp).verticalScroll(rememberScrollState()),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(Modifier.size(56.dp).clip(CircleShape).background(ChatiColors.Blue), contentAlignment = Alignment.Center) {
                Icon(ChatiIcons.Chats, null, tint = Color.White, modifier = Modifier.size(26.dp))
            }
            Text("CHATI", fontSize = 26.sp, fontWeight = FontWeight.Bold, color = ChatiColors.Text)
            Text(
                when {
                    state.awaitingCode -> "Enter the code we emailed you"
                    isSignUp -> "Create your account"
                    else -> "Connect instantly"
                },
                fontSize = 13.sp, color = ChatiColors.Muted, textAlign = TextAlign.Center
            )
            Spacer(Modifier.height(4.dp))

            if (state.awaitingCode) {
                ChatiField(code, { code = it }, "Verification code", keyboard = KeyboardType.Number)
                PrimaryButton("Verify", state.busy) { vm.verify(code) }
                TextLink("Back") { vm.backToForm() }
            } else {
                if (isSignUp) ChatiField(name, { name = it }, "Full name")
                ChatiField(email, { email = it }, "Email", keyboard = KeyboardType.Email)
                ChatiField(password, { password = it }, "Password", keyboard = KeyboardType.Password, password = true)
                PrimaryButton(if (isSignUp) "Sign up" else "Log in", state.busy) {
                    if (isSignUp) vm.signUp(name, email, password) else vm.signIn(email, password)
                }
                TextLink(if (isSignUp) "Already have an account? Log in" else "New here? Create an account") {
                    isSignUp = !isSignUp; vm.clearError()
                }
            }

            state.error?.let {
                Text(it, color = ChatiColors.Danger, fontSize = 12.5.sp, textAlign = TextAlign.Center)
            }
        }
    }
}

@Composable
private fun ChatiField(
    value: String, onChange: (String) -> Unit, placeholder: String,
    keyboard: KeyboardType = KeyboardType.Text, password: Boolean = false
) {
    TextField(
        value = value, onValueChange = onChange,
        placeholder = { Text(placeholder, color = ChatiColors.Muted) },
        singleLine = true,
        visualTransformation = if (password) PasswordVisualTransformation() else VisualTransformation.None,
        keyboardOptions = KeyboardOptions(keyboardType = keyboard),
        shape = RoundedCornerShape(14.dp),
        colors = TextFieldDefaults.colors(
            focusedContainerColor = ChatiColors.Soft, unfocusedContainerColor = ChatiColors.Soft,
            focusedIndicatorColor = Color.Transparent, unfocusedIndicatorColor = Color.Transparent,
            cursorColor = ChatiColors.Blue, focusedTextColor = ChatiColors.Text, unfocusedTextColor = ChatiColors.Text
        ),
        modifier = Modifier.fillMaxWidth()
    )
}

@Composable
private fun PrimaryButton(label: String, busy: Boolean, onClick: () -> Unit) {
    Button(
        onClick = onClick, enabled = !busy,
        shape = RoundedCornerShape(14.dp),
        colors = ButtonDefaults.buttonColors(containerColor = ChatiColors.Blue, contentColor = Color.White),
        modifier = Modifier.fillMaxWidth().height(50.dp)
    ) {
        if (busy) CircularProgressIndicator(Modifier.size(20.dp), color = Color.White, strokeWidth = 2.dp)
        else Text(label, fontWeight = FontWeight.SemiBold)
    }
}

@Composable
private fun TextLink(label: String, onClick: () -> Unit) {
    Text(label, color = ChatiColors.Blue, fontSize = 13.sp, fontWeight = FontWeight.SemiBold,
        modifier = Modifier.clickable { onClick() }.padding(8.dp))
}
