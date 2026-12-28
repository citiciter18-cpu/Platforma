package com.example.game

import android.content.Context
import android.content.SharedPreferences
import org.json.JSONObject
import java.security.SecureRandom

class GameStorageRepository(context: Context) {
    private val prefs: SharedPreferences =
        context.applicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    private val idRegex = Regex("^[a-zA-Z0-9_-]{6,48}$")
    private val random = SecureRandom()

    fun getOrCreatePermanentPlayerId(): String {
        val existing = prefs.getString(KEY_PERMANENT_PLAYER_ID, "")?.trim().orEmpty()
        if (idRegex.matches(existing)) {
            return existing
        }

        // Preserve any pre-existing playerId from save JSON if present so prior online progress stays linked
        val saveRaw = loadGameState()
        if (saveRaw.isNotEmpty()) {
            val savedId = runCatching {
                JSONObject(saveRaw).optString("playerId", "").trim()
            }.getOrNull().orEmpty()
            if (idRegex.matches(savedId)) {
                prefs.edit().putString(KEY_PERMANENT_PLAYER_ID, savedId).apply()
                return savedId
            }
        }

        // Clean, readable, permanent numeric-tagged ID that cannot be edited by the user
        val num = 1000000 + random.nextInt(9000000)
        val newId = "ID_$num"
        prefs.edit().putString(KEY_PERMANENT_PLAYER_ID, newId).apply()
        return newId
    }

    fun loadGameState(): String {
        return prefs.getString(KEY_SAVE_DATA, "") ?: ""
    }

    fun saveGameState(json: String) {
        prefs.edit().putString(KEY_SAVE_DATA, json).apply()
    }

    fun clearGameState() {
        // Deliberately preserves KEY_PERMANENT_PLAYER_ID so player ID can never be changed or reset
        prefs.edit().remove(KEY_SAVE_DATA).apply()
    }

    fun saveSupabaseConfig(url: String, anonKey: String) {
        prefs.edit()
            .putString(KEY_SUPABASE_URL, url)
            .putString(KEY_SUPABASE_ANON_KEY, anonKey)
            .apply()
    }

    fun loadSupabaseUrl(): String {
        return prefs.getString(KEY_SUPABASE_URL, "")?.trim().orEmpty()
    }

    fun loadSupabaseAnonKey(): String {
        return prefs.getString(KEY_SUPABASE_ANON_KEY, "")?.trim().orEmpty()
    }

    fun clearSupabaseConfig() {
        prefs.edit()
            .remove(KEY_SUPABASE_URL)
            .remove(KEY_SUPABASE_ANON_KEY)
            .apply()
    }

    companion object {
        private const val PREFS_NAME = "dragon_realm_3d_prefs"
        private const val KEY_SAVE_DATA = "save_state_json_v1"
        private const val KEY_PERMANENT_PLAYER_ID = "permanent_player_id_v1"
        private const val KEY_SUPABASE_URL = "supabase_url_override_v1"
        private const val KEY_SUPABASE_ANON_KEY = "supabase_anon_key_override_v1"
    }
}

