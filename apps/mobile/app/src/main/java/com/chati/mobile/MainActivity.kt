
package com.chati.mobile

import android.app.Activity
import android.os.Bundle
import android.view.View
import android.view.WindowManager

class MainActivity : Activity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Display our XML layout
        setContentView(R.layout.activity_main)

        // Set system bar colours
        window.statusBarColor =
            android.graphics.Color.rgb(8, 13, 27)

        window.navigationBarColor =
            android.graphics.Color.rgb(8, 13, 27)

        // Find our XML elements
        val logo = findViewById<View>(R.id.chatiLogo)
        val appName = findViewById<View>(R.id.appName)
        val tagline = findViewById<View>(R.id.tagline)
        val loader = findViewById<View>(R.id.loadingIndicator)
        val loadingText = findViewById<View>(R.id.loadingText)

        // Set initial animation states
        logo.alpha = 0f
        logo.scaleX = 0.6f
        logo.scaleY = 0.6f

        appName.alpha = 0f
        tagline.alpha = 0f
        loader.alpha = 0f
        loadingText.alpha = 0f

        // Animate the logo
        logo.animate()
            .alpha(1f)
            .scaleX(1f)
            .scaleY(1f)
            .setDuration(900)
            .start()

        // Animate the app name
        appName.animate()
            .alpha(1f)
            .setStartDelay(350)
            .setDuration(800)
            .start()

        // Animate the tagline
        tagline.animate()
            .alpha(1f)
            .setStartDelay(650)
            .setDuration(800)
            .start()

        // Animate loading elements
        loader.animate()
            .alpha(1f)
            .setStartDelay(1000)
            .setDuration(700)
            .start()

        loadingText.animate()
            .alpha(1f)
            .setStartDelay(1100)
            .setDuration(700)
            .start()
    }
}
