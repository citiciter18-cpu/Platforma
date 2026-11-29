package com.example.game

import com.example.BuildConfig
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import org.json.JSONArray
import org.json.JSONObject
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.TimeZone
import java.util.concurrent.TimeUnit

class SupabaseOnlineClient {

    private val client = OkHttpClient.Builder()
        .connectTimeout(6, TimeUnit.SECONDS)
        .readTimeout(8, TimeUnit.SECONDS)
        .writeTimeout(6, TimeUnit.SECONDS)
        .build()

    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()
    private val playerIdRegex = Regex("^[a-zA-Z0-9_-]{6,48}$")
    private val hexColorRegex = Regex("^#[0-9A-Fa-f]{6}$")
    private val allowedModes = setOf("hub", "adopt", "ps99", "gorilla", "drive")

    private fun stripQuotesAndSpaces(raw: String): String {
        return raw.trim().trim('"', '\'', ' ').trim()
    }

    private fun normalizedBaseUrl(): String {
        val raw = stripQuotesAndSpaces(BuildConfig.SUPABASE_URL).trimEnd('/')
        if (raw.isEmpty() || raw.contains("YOUR_SUPABASE_URL")) return ""
        val parsed = raw.toHttpUrlOrNull() ?: return ""
        if (parsed.scheme != "https") return ""
        return "https://${parsed.host}" + if (parsed.port != 443) ":${parsed.port}" else ""
    }

    private fun normalizedAnonKey(): String {
        val key = stripQuotesAndSpaces(BuildConfig.SUPABASE_ANON_KEY)
        if (key.isEmpty() || key.contains("YOUR_SUPABASE_ANON_KEY")) return ""
        return key
    }

    fun isConfigured(): Boolean {
        return normalizedBaseUrl().isNotEmpty() && normalizedAnonKey().isNotEmpty()
    }

    fun getDiagnosticJson(): String {
        val url = normalizedBaseUrl()
        val key = normalizedAnonKey()
        val keyKind = when {
            key.isEmpty() -> "empty"
            key.startsWith("sb_secret_") -> "secret"
            key.startsWith("sb_publishable_") -> "publishable"
            key.count { it == '.' } == 2 -> "jwt"
            else -> "opaque"
        }
        return JSONObject()
            .put("configured", url.isNotEmpty() && key.isNotEmpty())
            .put("hasUrl", url.isNotEmpty())
            .put("keyKind", keyKind)
            .toString()
    }

    private fun isoNow(offsetMs: Long = 0L): String {
        val fmt = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US)
        fmt.timeZone = TimeZone.getTimeZone("UTC")
        return fmt.format(Date(System.currentTimeMillis() + offsetMs))
    }

    private fun sanitizePlayerId(raw: String): String {
        val clean = raw.trim()
        return if (playerIdRegex.matches(clean)) clean else ""
    }

    private fun sanitizeText(raw: String, maxLen: Int, fallback: String): String {
        val cleaned = raw
            .replace(Regex("[\\u0000-\\u001F\\u007F<>]"), "")
            .trim()
            .take(maxLen)
        return cleaned.ifEmpty { fallback }
    }

    private fun buildBaseRequest(url: okhttp3.HttpUrl): Request.Builder {
        val anonKey = normalizedAnonKey()
        val builder = Request.Builder()
            .url(url)
            .header("apikey", anonKey)
            .header("Accept", "application/json")
        // Legacy JWT anon keys require Authorization: Bearer; new opaque sb_publishable_ keys must ONLY use apikey.
        if (!anonKey.startsWith("sb_publishable_") && anonKey.count { it == '.' } == 2) {
            builder.header("Authorization", "Bearer $anonKey")
        }
        return builder
    }

    /**
     * Upserts current player presence & returns active players from the last 25 seconds.
     */
    fun syncPresence(payloadJson: String): String {
        if (!isConfigured()) {
            return JSONObject()
                .put("configured", false)
                .put("ok", false)
                .put("players", JSONArray())
                .toString()
        }

        val base = normalizedBaseUrl()
        val input = runCatching { JSONObject(payloadJson) }.getOrNull() ?: return errorResult("invalid_payload")
        val playerId = sanitizePlayerId(input.optString("playerId", ""))
        if (playerId.isEmpty()) return errorResult("invalid_player_id")

        val nickname = sanitizeText(input.optString("nickname", "Игрок"), 20, "Игрок")
        val gameMode = input.optString("gameMode", "hub").let { if (it in allowedModes) it else "hub" }
        val x = input.optDouble("x", 0.0).let { if (it.isFinite()) it.coerceIn(-220.0, 220.0) else 0.0 }
        val y = input.optDouble("y", 0.25).let { if (it.isFinite()) it.coerceIn(-10.0, 120.0) else 0.25 }
        val z = input.optDouble("z", 22.0).let { if (it.isFinite()) it.coerceIn(-220.0, 220.0) else 22.0 }
        val yaw = input.optDouble("yaw", 0.0).let { if (it.isFinite()) it else 0.0 }
        val petId = sanitizeText(input.optString("petId", "starter_cat"), 32, "starter_cat")
        val petNeon = input.optInt("petNeon", 0).coerceIn(0, 2)
        val heroOutfit = input.optString("heroOutfit", "#38BDF8").let { if (hexColorRegex.matches(it)) it else "#38BDF8" }
        val heroHat = sanitizeText(input.optString("heroHat", "none"), 24, "none")
        val coins = input.optLong("coins", 0L).coerceAtLeast(0L)
        val ps99Power = input.optLong("ps99Power", 1L).coerceAtLeast(0L)
        val ps99Zone = input.optInt("ps99Zone", 1).coerceIn(1, 50)

        val upsertBody = JSONObject()
            .put("player_id", playerId)
            .put("nickname", nickname)
            .put("game_mode", gameMode)
            .put("x", x)
            .put("y", y)
            .put("z", z)
            .put("yaw", yaw)
            .put("pet_id", petId)
            .put("pet_neon", petNeon)
            .put("hero_outfit", heroOutfit)
            .put("hero_hat", heroHat)
            .put("coins", coins)
            .put("ps99_power", ps99Power)
            .put("ps99_zone", ps99Zone)
            .put("updated_at", isoNow())

        return try {
            val upsertUrl = "$base/rest/v1/online_players".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("on_conflict", "player_id")
                ?.build() ?: return errorResult("bad_url")

            val upsertReq = buildBaseRequest(upsertUrl)
                .header("Prefer", "resolution=merge-duplicates,return=minimal")
                .post(upsertBody.toString().toRequestBody(jsonMediaType))
                .build()

            client.newCall(upsertReq).execute().use { resp ->
                if (!resp.isSuccessful) {
                    val errBody = runCatching { resp.body?.string().orEmpty() }.getOrDefault("")
                    return errorResult(classifyHttpError(resp.code, errBody))
                }
            }

            // Fetch recently active players (last 25 seconds)
            val cutoffIso = isoNow(-25_000L)
            val selectUrl = "$base/rest/v1/online_players".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("select", "player_id,nickname,game_mode,x,y,z,yaw,pet_id,pet_neon,hero_outfit,hero_hat,coins,ps99_power,ps99_zone,updated_at")
                ?.addQueryParameter("updated_at", "gte.$cutoffIso")
                ?.addQueryParameter("order", "updated_at.desc")
                ?.addQueryParameter("limit", "30")
                ?.build() ?: return errorResult("bad_url")

            val selectReq = buildBaseRequest(selectUrl).get().build()
            client.newCall(selectReq).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult(classifyHttpError(resp.code, bodyStr))
                val arr = runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("players", arr)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Fetches global top-20 leaderboard ordered by PS99 Power then Coins.
     */
    fun fetchLeaderboard(): String {
        if (!isConfigured()) {
            return JSONObject().put("configured", false).put("ok", false).put("leaders", JSONArray()).toString()
        }
        val base = normalizedBaseUrl()
        return try {
            val url = "$base/rest/v1/online_players".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("select", "player_id,nickname,game_mode,coins,ps99_power,ps99_zone,updated_at")
                ?.addQueryParameter("order", "ps99_power.desc,coins.desc")
                ?.addQueryParameter("limit", "20")
                ?.build() ?: return errorResult("bad_url")

            val req = buildBaseRequest(url).get().build()
            client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                val arr = runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("leaders", arr)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Fetches latest 25 online chat messages.
     */
    fun fetchChat(): String {
        if (!isConfigured()) {
            return JSONObject().put("configured", false).put("ok", false).put("messages", JSONArray()).toString()
        }
        val base = normalizedBaseUrl()
        return try {
            val url = "$base/rest/v1/online_chat".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("select", "id,player_id,nickname,game_mode,message,created_at")
                ?.addQueryParameter("order", "created_at.desc")
                ?.addQueryParameter("limit", "25")
                ?.build() ?: return errorResult("bad_url")

            val req = buildBaseRequest(url).get().build()
            client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                val arr = runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("messages", arr)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Posts a validated online chat message to Supabase.
     */
    fun sendChat(playerIdRaw: String, nicknameRaw: String, gameModeRaw: String, messageRaw: String): String {
        if (!isConfigured()) return errorResult("not_configured")
        val playerId = sanitizePlayerId(playerIdRaw)
        if (playerId.isEmpty()) return errorResult("invalid_player_id")
        val nickname = sanitizeText(nicknameRaw, 20, "Игрок")
        val gameMode = if (gameModeRaw in allowedModes) gameModeRaw else "hub"
        val message = sanitizeText(messageRaw, 120, "")
        if (message.isEmpty()) return errorResult("empty_message")

        val base = normalizedBaseUrl()
        val body = JSONObject()
            .put("player_id", playerId)
            .put("nickname", nickname)
            .put("game_mode", gameMode)
            .put("message", message)

        return try {
            val url = "$base/rest/v1/online_chat".toHttpUrlOrNull() ?: return errorResult("bad_url")
            val req = buildBaseRequest(url)
                .header("Prefer", "return=minimal")
                .post(body.toString().toRequestBody(jsonMediaType))
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                JSONObject().put("configured", true).put("ok", true).toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Saves cloud backup JSON for a player in Supabase.
     */
    fun pushCloudSave(playerIdRaw: String, saveJson: String): String {
        if (!isConfigured()) return errorResult("not_configured")
        val playerId = sanitizePlayerId(playerIdRaw)
        if (playerId.isEmpty() || saveJson.length > 180_000) return errorResult("invalid_save")
        val parsedSave = runCatching { JSONObject(saveJson) }.getOrNull() ?: return errorResult("invalid_json")

        val base = normalizedBaseUrl()
        val body = JSONObject()
            .put("player_id", playerId)
            .put("save_json", parsedSave)
            .put("updated_at", isoNow())

        return try {
            val url = "$base/rest/v1/player_saves".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("on_conflict", "player_id")
                ?.build() ?: return errorResult("bad_url")

            val req = buildBaseRequest(url)
                .header("Prefer", "resolution=merge-duplicates,return=minimal")
                .post(body.toString().toRequestBody(jsonMediaType))
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                JSONObject().put("configured", true).put("ok", true).toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Fetches registry of all players who have ever logged into Supabase (not limited to 25s active window).
     */
    fun fetchAllPlayers(): String {
        if (!isConfigured()) {
            return JSONObject().put("configured", false).put("ok", false).put("players", JSONArray()).toString()
        }
        val base = normalizedBaseUrl()
        return try {
            val url = "$base/rest/v1/online_players".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("select", "player_id,nickname,game_mode,coins,ps99_power,ps99_zone,updated_at")
                ?.addQueryParameter("order", "updated_at.desc")
                ?.addQueryParameter("limit", "200")
                ?.build() ?: return errorResult("bad_url")

            val req = buildBaseRequest(url).get().build()
            client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                val arr = runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("players", arr)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Sends an admin grant targeted to any immutable player_id.
     */
    fun sendAdminGrant(targetPlayerIdRaw: String, grantTypeRaw: String, payloadJson: String, grantedByRaw: String): String {
        if (!isConfigured()) return errorResult("not_configured")
        val targetId = sanitizePlayerId(targetPlayerIdRaw)
        if (targetId.isEmpty()) return errorResult("invalid_target_id")
        val grantType = sanitizeText(grantTypeRaw, 40, "")
        if (grantType.isEmpty()) return errorResult("invalid_grant_type")
        val grantedBy = sanitizeText(grantedByRaw, 48, "admin")
        val parsedPayload = runCatching { JSONObject(payloadJson) }.getOrDefault(JSONObject())

        val base = normalizedBaseUrl()
        val body = JSONObject()
            .put("target_player_id", targetId)
            .put("grant_type", grantType)
            .put("grant_payload", parsedPayload)
            .put("granted_by", grantedBy)
            .put("claimed", false)

        return try {
            val url = "$base/rest/v1/player_grants".toHttpUrlOrNull() ?: return errorResult("bad_url")
            val req = buildBaseRequest(url)
                .header("Prefer", "return=minimal")
                .post(body.toString().toRequestBody(jsonMediaType))
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("targetPlayerId", targetId)
                    .put("grantType", grantType)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Fetches unclaimed admin grants addressed to the current player.
     */
    fun fetchPendingGrants(playerIdRaw: String): String {
        if (!isConfigured()) {
            return JSONObject().put("configured", false).put("ok", false).put("grants", JSONArray()).toString()
        }
        val playerId = sanitizePlayerId(playerIdRaw)
        if (playerId.isEmpty()) return errorResult("invalid_player_id")
        val base = normalizedBaseUrl()
        return try {
            val url = "$base/rest/v1/player_grants".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("select", "id,target_player_id,grant_type,grant_payload,granted_by,created_at")
                ?.addQueryParameter("target_player_id", "eq.$playerId")
                ?.addQueryParameter("claimed", "eq.false")
                ?.addQueryParameter("order", "created_at.asc")
                ?.addQueryParameter("limit", "25")
                ?.build() ?: return errorResult("bad_url")

            val req = buildBaseRequest(url).get().build()
            client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                val arr = runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("grants", arr)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Marks an admin grant as claimed after the recipient applies it locally.
     */
    fun markGrantClaimed(grantId: Long): String {
        if (!isConfigured() || grantId <= 0L) return errorResult("invalid_grant_id")
        val base = normalizedBaseUrl()
        val body = JSONObject().put("claimed", true)
        return try {
            val url = "$base/rest/v1/player_grants".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("id", "eq.$grantId")
                ?.build() ?: return errorResult("bad_url")
            val req = buildBaseRequest(url)
                .header("Prefer", "return=minimal")
                .patch(body.toString().toRequestBody(jsonMediaType))
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                JSONObject().put("configured", true).put("ok", true).put("id", grantId).toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    private fun classifyHttpError(code: Int, body: String): String {
        if ((code == 401 || code == 403) &&
            (body.contains("service_role", ignoreCase = true) || normalizedAnonKey().startsWith("sb_secret_"))
        ) {
            return "http_${code}_secret_key"
        }
        return "http_$code"
    }

    private fun errorResult(code: String): String {
        return JSONObject()
            .put("configured", isConfigured())
            .put("ok", false)
            .put("error", code)
            .toString()
    }
}
