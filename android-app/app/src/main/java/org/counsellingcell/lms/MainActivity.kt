package org.counsellingcell.lms

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import org.counsellingcell.lms.ui.LmsNavHost
import org.counsellingcell.lms.ui.theme.LmsTheme

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { LmsTheme { LmsNavHost() } }
    }
}
