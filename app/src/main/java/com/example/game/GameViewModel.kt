package com.example.game

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update

data class GameUiState(
    val isEngineReady: Boolean = false,
    val loadProgress: Int = 0,
    val currentScreen: String = "MENU",
    val loadError: String? = null
)

class GameViewModel(application: Application) : AndroidViewModel(application) {
    val storageRepository = GameStorageRepository(application)
    val supabaseClient = SupabaseOnlineClient(storageRepository)

    private val _uiState = MutableStateFlow(GameUiState())
    val uiState: StateFlow<GameUiState> = _uiState.asStateFlow()

    fun onProgressChanged(progress: Int) {
        _uiState.update { it.copy(loadProgress = progress.coerceIn(0, 100)) }
    }

    fun onEngineReady() {
        _uiState.update { it.copy(isEngineReady = true, loadProgress = 100, loadError = null) }
    }

    fun onScreenChanged(screen: String) {
        _uiState.update { it.copy(currentScreen = screen) }
    }

    fun onLoadError(message: String) {
        _uiState.update { it.copy(loadError = message, isEngineReady = true) }
    }

    fun onReloadRequested() {
        _uiState.update { it.copy(isEngineReady = false, loadProgress = 0, loadError = null) }
    }
}
