package org.counsellingcell.lms.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val Petrol = Color(0xFF0B4F6C)
val PetrolDark = Color(0xFF073A50)
val Paper = Color(0xFFF7FAFB)
val Coral = Color(0xFFE2553A)
val Sky = Color(0xFF8FD0EC)
val Peach = Color(0xFFFFB3A1)
val Ink = Color(0xFF14232B)
val Success = Color(0xFF2E7D4F)

private val Colors = lightColorScheme(
    primary = Petrol,
    onPrimary = Color.White,
    primaryContainer = Color(0xFFD6ECF5),
    onPrimaryContainer = PetrolDark,
    secondary = Coral,
    onSecondary = Color.White,
    secondaryContainer = Color(0xFFFFE3DC),
    onSecondaryContainer = Color(0xFF5A1A0D),
    tertiary = Success,
    background = Paper,
    onBackground = Ink,
    surface = Color.White,
    onSurface = Ink,
    surfaceVariant = Color(0xFFE8F1F4),
    onSurfaceVariant = Color(0xFF41535B),
    error = Color(0xFFB3261E),
)

@Composable
fun LmsTheme(content: @Composable () -> Unit) {
    MaterialTheme(colorScheme = Colors, typography = Typography(), content = content)
}
