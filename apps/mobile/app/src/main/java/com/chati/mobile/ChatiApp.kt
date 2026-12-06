package com.chati.mobile

import android.app.Application
import com.clerk.api.Clerk

class ChatiApp : Application() {
    override fun onCreate() {
        super.onCreate()
        Clerk.initialize(this, "pk_test_a25vd24tdnVsdHVyZS04MzkxLmNsZXJrLmFjY291bnRzLmRldiQ")
    }
}
