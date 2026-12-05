package com.chati.mobile

import androidx.activity.ComponentActivity
import android.os.Bundle
import android.content.Intent
import android.os.Handler
import android.os.Looper
import android.view.View
import android.widget.Button
import android.widget.Toast
import androidx.lifecycle.lifecycleScope
import com.clerk.api.Clerk
import com.clerk.api.auth.HostedAuthMode
import com.clerk.api.network.serialization.onFailure
import com.clerk.api.network.serialization.onSuccess
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {

    private val handler = Handler(Looper.getMainLooper())

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        window.statusBarColor = android.graphics.Color.rgb(8, 13, 27)
        window.navigationBarColor = android.graphics.Color.rgb(8, 13, 27)

        setContentView(R.layout.activity_main)

        val logo = findViewById<View>(R.id.chatiLogo)
        val appName = findViewById<View>(R.id.appName)
        val tagline = findViewById<View>(R.id.tagline)
        val loader = findViewById<View>(R.id.loadingIndicator)
        val loadingText = findViewById<View>(R.id.loadingText)

        logo.alpha = 0f
        logo.scaleX = 0.6f
        logo.scaleY = 0.6f
        appName.alpha = 0f
        tagline.alpha = 0f
        loader.alpha = 0f
        loadingText.alpha = 0f

        logo.animate().alpha(1f).scaleX(1f).scaleY(1f)
            .setDuration(900).start()

        appName.animate().alpha(1f)
            .setStartDelay(350).setDuration(800).start()

        tagline.animate().alpha(1f)
            .setStartDelay(650).setDuration(800).start()

        loader.animate().alpha(1f)
            .setStartDelay(1000).setDuration(700).start()

        loadingText.animate().alpha(1f)
            .setStartDelay(1100).setDuration(700).start()

        handler.postDelayed({
            showWelcomeScreen()
        }, 2800)
    }

    private fun showWelcomeScreen() {
        setContentView(R.layout.activity_welcome)

        val createAccount = findViewById<Button>(R.id.createAccountButton)
        val signIn = findViewById<Button>(R.id.signInButton)

        createAccount.setOnClickListener {
            openClerkAuthentication(HostedAuthMode.SIGN_UP)
        }

        signIn.setOnClickListener {
            openClerkAuthentication(HostedAuthMode.SIGN_IN)
        }
    }

    private fun openClerkAuthentication(mode: HostedAuthMode) {
        lifecycleScope.launch {
            try {
                val result = Clerk.auth.startHostedAuth(mode = mode)

                result.onFailure {
                    Toast.makeText(
                        this@MainActivity,
                        "Authentication could not be completed. Please try again.",
                        Toast.LENGTH_LONG
                    ).show()
                }

                result.onSuccess {
                    openHome()
                }
            } catch (error: Exception) {
                Toast.makeText(
                    this@MainActivity,
                    error.message ?: "Authentication failed.",
                    Toast.LENGTH_LONG
                ).show()
            }
        }
    }

    private fun openHome() {
        startActivity(Intent(this@MainActivity, HomeActivity::class.java))
        finish()
    }

    override fun onDestroy() {
        handler.removeCallbacksAndMessages(null)
        super.onDestroy()
    }
}
