package com.example.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable

private val ColorSurfaceVariant = androidx.compose.ui.graphics.Color(0xFF281D56)

private val DragonRealmColorScheme = darkColorScheme(
    primary = ElectricViolet,
    onPrimary = MistWhite,
    secondary = StarlightCyan,
    onSecondary = CosmicIndigo,
    tertiary = RoyalGold,
    onTertiary = CosmicIndigo,
    background = CosmicIndigo,
    onBackground = MistWhite,
    surface = NebulaSurface,
    onSurface = MistWhite,
    surfaceVariant = ColorSurfaceVariant,
    onSurfaceVariant = SoftLavender
)

@Composable
fun DragonRealmTheme(
    content: @Composable () -> Unit
) {
    MaterialTheme(
        colorScheme = DragonRealmColorScheme,
        typography = Typography,
        content = content
    )
}
