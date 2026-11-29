package com.example.game

import android.content.Context
import android.content.SharedPreferences

class GameStorageRepository(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)

    fun loadGameState(): String {
        return prefs.getString(KEY_SAVE_DATA, "") ?: ""
    }

    fun saveGameState(json: String) {
        prefs.edit().putString(KEY_SAVE_DATA, json).apply()
    }

    fun clearGameState() {
        prefs.edit().remove(KEY_SAVE_DATA).apply()
    }

    companion object {
        private const val PREFS_NAME = "dragon_realm_3d_prefs"
        private const val KEY_SAVE_DATA = "save_state_json_v1"
    }
}
