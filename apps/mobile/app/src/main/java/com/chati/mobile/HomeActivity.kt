package com.chati.mobile

import android.os.Bundle
import androidx.activity.ComponentActivity
import com.clerk.api.network.serialization.onSuccess
import android.content.Intent
class HomeActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_home)
    }
}
