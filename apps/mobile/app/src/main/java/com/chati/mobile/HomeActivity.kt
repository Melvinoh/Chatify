package com.chati.mobile

import android.app.AlertDialog
import android.os.Bundle
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.view.Gravity
import android.view.View
import android.widget.*
import android.content.Context
import androidx.activity.ComponentActivity

class HomeActivity : ComponentActivity() {

    private val blue = Color.rgb(30, 136, 255)
    private var darkMode = false

    private lateinit var root: LinearLayout
    private lateinit var content: LinearLayout
    private lateinit var headerTitle: TextView
    private lateinit var headerSubtitle: TextView
    private lateinit var bottomBar: LinearLayout

    private val tabs = listOf("Chats", "Updates", "Calls", "Profile")
    private val icons = listOf("▤", "◉", "☎", "●")

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        darkMode = getSharedPreferences("chati_settings", Context.MODE_PRIVATE)
            .getBoolean("dark_mode", false)

        showHome("Chats")
    }

    private fun bg(): Int =
        if (darkMode) Color.rgb(10, 16, 30) else Color.rgb(248, 250, 253)

    private fun surface(): Int =
        if (darkMode) Color.rgb(19, 29, 47) else Color.WHITE

    private fun primary(): Int =
        if (darkMode) Color.WHITE else Color.rgb(24, 34, 51)

    private fun secondary(): Int =
        if (darkMode) Color.rgb(155, 169, 190) else Color.rgb(120, 132, 150)

    private fun dp(value: Int): Int =
        (value * resources.displayMetrics.density).toInt()

    private fun makeText(
        value: String,
        size: Float,
        color: Int,
        bold: Boolean = false
    ): TextView {
        return TextView(this).apply {
            text = value
            textSize = size
            setTextColor(color)
            if (bold) setTypeface(null, Typeface.BOLD)
            gravity = Gravity.CENTER_VERTICAL
        }
    }

    private fun rounded(color: Int, radius: Int = 18): GradientDrawable {
        return GradientDrawable().apply {
            setColor(color)
            cornerRadius = dp(radius).toFloat()
        }
    }

    private fun showHome(selected: String) {
        window.statusBarColor = bg()
        window.navigationBarColor = surface()
        window.decorView.systemUiVisibility =
            if (!darkMode) View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR else 0

        root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(bg())
        }

        val header = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(12), dp(16), dp(12))
            setBackgroundColor(surface())
        }

        val headerRow = LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            orientation = LinearLayout.HORIZONTAL
        }

        val brand = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
        }

        headerTitle = makeText("CHATI", 27f, blue, true)
        headerSubtitle = makeText(
            "Connect. Communicate. Together.",
            11f, secondary()
        )

        brand.addView(headerTitle)
        brand.addView(headerSubtitle)

        headerRow.addView(
            brand,
            LinearLayout.LayoutParams(0, dp(55), 1f)
        )

        val search = makeText("⌕", 30f, primary()).apply {
            gravity = Gravity.CENTER
            setOnClickListener { openSearch() }
        }

        val camera = makeText("▣", 25f, primary()).apply {
            gravity = Gravity.CENTER
            setOnClickListener {
                Toast.makeText(
                    this@HomeActivity,
                    "Camera integration is coming next.",
                    Toast.LENGTH_SHORT
                ).show()
            }
        }

        headerRow.addView(search, LinearLayout.LayoutParams(dp(45), dp(48)))
        headerRow.addView(camera, LinearLayout.LayoutParams(dp(40), dp(48)))

        header.addView(headerRow)
        root.addView(header)

        val pageHeading = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(18), dp(20), dp(12))
        }

        pageHeading.addView(
            makeText(selected, 25f, primary(), true)
        )

        when (selected) {
            "Chats" -> pageHeading.addView(
                makeText("Your messages, all in one place", 12f, secondary())
            )
            "Updates" -> pageHeading.addView(
                makeText("See what's happening", 12f, secondary())
            )
            "Calls" -> pageHeading.addView(
                makeText("Stay connected with calls", 12f, secondary())
            )
            "Profile" -> pageHeading.addView(
                makeText("Manage your CHATI account", 12f, secondary())
            )
        }

        root.addView(pageHeading)

        val scroll = ScrollView(this).apply {
            isFillViewport = true
        }

        content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(4), dp(16), dp(20))
        }

        when (selected) {
            "Chats" -> showChats()
            "Updates" -> showUpdates()
            "Calls" -> showCalls()
            "Profile" -> showProfile()
        }

        scroll.addView(content)
        root.addView(
            scroll,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, 0, 1f
            )
        )

        bottomBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding(dp(5), dp(7), dp(5), dp(7))
            setBackgroundColor(surface())
            elevation = dp(12).toFloat()
        }

        tabs.forEachIndexed { index, tab ->
            val active = selected == tab

            val item = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER
                setPadding(0, dp(5), 0, dp(5))
                setOnClickListener { showHome(tab) }
            }

            val icon = makeText(
                icons[index],
                23f,
                if (active) blue else secondary(),
                true
            )
            icon.gravity = Gravity.CENTER

            val label = makeText(
                tab,
                11f,
                if (active) blue else secondary(),
                active
            )
            label.gravity = Gravity.CENTER

            item.addView(icon)
            item.addView(label)

            bottomBar.addView(
                item,
                LinearLayout.LayoutParams(0, dp(53), 1f)
            )
        }

        root.addView(bottomBar)
        setContentView(root)
    }

    private fun addChat(
        name: String,
        message: String,
        time: String,
        initials: String,
        unread: String = ""
    ) {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(10), dp(12), dp(10), dp(12))
            background = rounded(surface(), 18)
        }

        val avatar = TextView(this).apply {
            text = initials
            textSize = 17f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            background = rounded(blue, 50)
        }

        row.addView(avatar, LinearLayout.LayoutParams(dp(49), dp(49)))

        val details = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(12), 0, 0, 0)
        }

        details.addView(makeText(name, 15f, primary(), true))
        details.addView(
            makeText(message, 12f, secondary())
        )

        row.addView(details, LinearLayout.LayoutParams(0, dp(49), 1f))

        val right = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
        }

        right.addView(makeText(time, 10f, secondary()))

        if (unread.isNotEmpty()) {
            val badge = TextView(this).apply {
                text = unread
                textSize = 10f
                gravity = Gravity.CENTER
                setTextColor(Color.WHITE)
                background = rounded(blue, 30)
            }
            right.addView(
                badge,
                LinearLayout.LayoutParams(dp(22), dp(22)).apply {
                    topMargin = dp(5)
                }
            )
        }

        row.addView(right)

        val params = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, dp(73)
        )
        params.bottomMargin = dp(9)
        content.addView(row, params)
    }

    private fun showChats() {
        addChat("Alex Morgan", "Hey! How are you doing?", "10:42", "AM", "2")
        addChat("Sarah Johnson", "That sounds great!", "09:35", "SJ", "1")
        addChat("David Kim", "Sent you the photos", "Yesterday", "DK")
        addChat("Emily Rose", "See you tomorrow 👋", "Yesterday", "ER")
        addChat("Michael Lee", "Thanks for your help!", "Monday", "ML")
        addChat("Jessica Brown", "Let's talk later", "Sunday", "JB")
    }

    private fun showUpdates() {
        content.addView(makeText("Recent updates", 17f, primary(), true))

        val names = listOf("My Status", "Sarah Johnson", "Alex Morgan", "Emily Rose")
        val initials = listOf("+", "SJ", "AM", "ER")

        names.forEachIndexed { index, name ->
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(10), dp(10), dp(10), dp(10))
                background = rounded(surface(), 18)
            }

            val avatar = TextView(this).apply {
                text = initials[index]
                textSize = 17f
                gravity = Gravity.CENTER
                setTextColor(Color.WHITE)
                background = rounded(
                    if (index == 0) blue else Color.rgb(90, 170, 130),
                    50
                )
            }

            row.addView(avatar, LinearLayout.LayoutParams(dp(48), dp(48)))

            val details = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(dp(12), 0, 0, 0)
            }

            details.addView(makeText(name, 15f, primary(), true))
            details.addView(
                makeText(
                    if (index == 0) "Tap to add a status" else "Tap to view update",
                    12f, secondary()
                )
            )

            row.addView(details)

            val params = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(72)
            )
            params.bottomMargin = dp(9)
            content.addView(row, params)
        }
    }

    private fun showCalls() {
        val entries = listOf(
            Triple("Alex Morgan", "Outgoing voice call", "10:20"),
            Triple("Sarah Johnson", "Incoming video call", "Yesterday"),
            Triple("David Kim", "Missed voice call", "Monday"),
            Triple("Emily Rose", "Outgoing video call", "Sunday")
        )

        entries.forEach { entry ->
            val row = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(dp(12), dp(12), dp(12), dp(12))
                background = rounded(surface(), 18)
            }

            val avatar = TextView(this).apply {
                text = entry.first.take(1)
                textSize = 19f
                gravity = Gravity.CENTER
                setTextColor(Color.WHITE)
                background = rounded(blue, 50)
            }

            row.addView(avatar, LinearLayout.LayoutParams(dp(48), dp(48)))

            val details = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(dp(12), 0, 0, 0)
            }

            details.addView(makeText(entry.first, 15f, primary(), true))
            details.addView(makeText(entry.second, 12f, secondary()))

            row.addView(details, LinearLayout.LayoutParams(0, dp(48), 1f))
            row.addView(makeText(entry.third, 11f, secondary()))

            val params = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT, dp(72)
            )
            params.bottomMargin = dp(9)
            content.addView(row, params)
        }
    }

    private fun showProfile() {
        val avatar = TextView(this).apply {
            text = "C"
            textSize = 34f
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            background = rounded(blue, 60)
        }

        val avatarParams = LinearLayout.LayoutParams(dp(85), dp(85))
        avatarParams.gravity = Gravity.CENTER
        avatarParams.bottomMargin = dp(12)
        content.addView(avatar, avatarParams)

        val name = makeText("Your CHATI Profile", 20f, primary(), true)
        name.gravity = Gravity.CENTER
        content.addView(name)

        val subtitle = makeText("Manage your personal account", 13f, secondary())
        subtitle.gravity = Gravity.CENTER
        content.addView(subtitle)

        val themeRow = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(16), dp(16), dp(16))
            background = rounded(surface(), 18)
        }

        themeRow.addView(
            makeText("Appearance", 16f, primary(), true)
        )

        val themeDescription = makeText(
            if (darkMode) "Dark mode is enabled" else "Light mode is enabled",
            13f, secondary()
        )
        themeRow.addView(themeDescription)

        val toggle = TextView(this).apply {
            text = if (darkMode) "Switch to Light Mode  ☀" else "Switch to Dark Mode  ☾"
            textSize = 14f
            typeface = Typeface.DEFAULT_BOLD
            setTextColor(blue)
            setPadding(0, dp(16), 0, dp(4))
            setOnClickListener {
                darkMode = !darkMode
                getSharedPreferences("chati_settings", Context.MODE_PRIVATE)
                    .edit()
                    .putBoolean("dark_mode", darkMode)
                    .apply()
                showHome("Profile")
            }
        }

        themeRow.addView(toggle)

        val params = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        )
        params.topMargin = dp(28)
        content.addView(themeRow, params)

        addProfileOption("Account", "Manage your account settings")
        addProfileOption("Privacy", "Control your privacy")
        addProfileOption("Notifications", "Manage notification settings")
        addProfileOption("About CHATI", "Version 1.0")
    }

    private fun addProfileOption(title: String, subtitle: String) {
        val row = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(13), dp(16), dp(13))
            background = rounded(surface(), 16)
        }

        row.addView(makeText(title, 15f, primary(), true))
        row.addView(makeText(subtitle, 12f, secondary()))

        val params = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT, dp(68)
        )
        params.topMargin = dp(9)
        content.addView(row, params)
    }

    private fun openSearch() {
        val input = EditText(this).apply {
            hint = "Search CHATI"
            setSingleLine(true)
        }

        AlertDialog.Builder(this)
            .setTitle("Search")
            .setView(input)
            .setNegativeButton("Cancel", null)
            .setPositiveButton("Search") { _, _ ->
                Toast.makeText(
                    this,
                    "Search integration will be connected next.",
                    Toast.LENGTH_SHORT
                ).show()
            }
            .show()
    }
}
