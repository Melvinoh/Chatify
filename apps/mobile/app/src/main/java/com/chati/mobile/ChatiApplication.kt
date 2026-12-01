package com.chati.mobile

import android.app.Application
import com.clerk.api.Clerk

class ChatiApplication : Application() {

    override fun onCreate() {
        super.onCreate()

        Clerk.initialize(
            this,
            publishableKey = getString(R.string.clerk_publishable_key)
        )
    }
}
