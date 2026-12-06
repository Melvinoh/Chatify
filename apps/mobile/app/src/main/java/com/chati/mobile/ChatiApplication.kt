package com.chati.mobile

import android.app.Application
import com.clerk.api.Clerk

class ChatiApp : Application() {
    override fun onCreate() {
        super.onCreate()
              val old = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { t, e ->
            getSharedPreferences("crash", MODE_PRIVATE).edit()
                .putString("trace", android.util.Log.getStackTraceString(e))
                .commit()
            old?.uncaughtException(t, e)
        }
        Clerk.initialize(this, "pk_test_a25vd24tdnVsdHVyZS04MzkxLmNsZXJrLmFjY291bnRzLmRldiQ")
    }
}