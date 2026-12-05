import android.os.Bundle
import android.content.Intent
import android.view.View
import android.widget.Toast
import android.widget.ImageView
import android.widget.TextView
import android.widget.EditText
import android.widget.Button
import androidx.activity.ComponentActivity
import androidx.core.content.ContextCompat
import androidx.recyclerview.widget.RecyclerView
import androidx.recyclerview.widget.LinearLayoutManager

class HomeActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        setContentView(R.layout.activity_home)

    }

}
private fun openHome() {
    val intent = Intent(this, HomeActivity::class.java)
    startActivity(intent)
    finish()
}