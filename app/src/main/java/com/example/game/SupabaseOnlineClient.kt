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

class SupabaseOnlineClient(
    private val storageRepository: GameStorageRepository? = null
) {

    private val client = OkHttpClient.Builder()
        .connectTimeout(7, TimeUnit.SECONDS)
        .readTimeout(10, TimeUnit.SECONDS)
        .writeTimeout(7, TimeUnit.SECONDS)
        .build()

    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()
    private val playerIdRegex = Regex("^[a-zA-Z0-9_-]{6,48}$")
    private val hexColorRegex = Regex("^#[0-9A-Fa-f]{6}$")
    private val allowedModes = setOf("hub", "adopt", "ps99", "gorilla", "drive", "mmorpg", "acestrike", "minecraft")
    private val allowedMarketKinds = setOf("weaponSkin", "knife", "knifeFinish", "glove", "grenadeSkin", "char")
    private val itemIdRegex = Regex("^[a-zA-Z0-9_-]{1,48}$")

    private fun stripQuotesAndSpaces(raw: String): String {
        return raw.trim().trim('"', '\'', ' ').trim()
    }

    private fun isBlockedHost(hostRaw: String): Boolean {
        val host = hostRaw.lowercase(Locale.ROOT).trim().trim('[', ']')
        if (host.isEmpty()) return true
        if (host == "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true
        if (host == "::1" || host == "0.0.0.0") return true
        val ipv4 = Regex("^(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})\\.(\\d{1,3})$").matchEntire(host)
        if (ipv4 != null) {
            val a = ipv4.groupValues[1].toIntOrNull() ?: return true
            val b = ipv4.groupValues[2].toIntOrNull() ?: return true
            if (a == 127 || a == 10 || a == 0) return true
            if (a == 169 && b == 254) return true
            if (a == 192 && b == 168) return true
            if (a == 172 && b in 16..31) return true
            if (a == 100 && b in 64..127) return true
        }
        return !host.contains('.')
    }

    private fun normalizeUrlCandidate(rawInput: String): String {
        var raw = stripQuotesAndSpaces(rawInput).trimEnd('/')
        if (raw.isEmpty() || raw.contains("YOUR_SUPABASE_URL")) return ""
        if (!raw.startsWith("https://", ignoreCase = true) && !raw.startsWith("http://", ignoreCase = true)) {
            raw = "https://$raw"
        }
        val parsed = raw.toHttpUrlOrNull() ?: return ""
        if (parsed.scheme != "https") return ""
        if (isBlockedHost(parsed.host)) return ""
        return "https://${parsed.host}" + if (parsed.port != 443) ":${parsed.port}" else ""
    }

    private fun normalizeKeyCandidate(rawInput: String): String {
        val key = stripQuotesAndSpaces(rawInput)
        if (key.isEmpty() || key.contains("YOUR_SUPABASE_ANON_KEY") || key.length < 16) return ""
        return key
    }

    private fun hasBuildConfigCredentials(): Boolean {
        val u = normalizeUrlCandidate(BuildConfig.SUPABASE_URL)
        val k = normalizeKeyCandidate(BuildConfig.SUPABASE_ANON_KEY)
        return u.isNotEmpty() && k.isNotEmpty() && !k.startsWith("sb_secret_")
    }

    private fun hasRuntimeOverride(): Boolean {
        val repo = storageRepository ?: return false
        val u = normalizeUrlCandidate(repo.loadSupabaseUrl())
        val k = normalizeKeyCandidate(repo.loadSupabaseAnonKey())
        return u.isNotEmpty() && k.isNotEmpty() && !k.startsWith("sb_secret_")
    }

    private fun normalizedBaseUrl(): String {
        if (hasBuildConfigCredentials()) {
            return normalizeUrlCandidate(BuildConfig.SUPABASE_URL)
        }
        if (hasRuntimeOverride()) {
            return normalizeUrlCandidate(storageRepository?.loadSupabaseUrl().orEmpty())
        }
        return normalizeUrlCandidate(BuildConfig.SUPABASE_URL)
    }

    private fun normalizedAnonKey(): String {
        if (hasBuildConfigCredentials()) {
            return normalizeKeyCandidate(BuildConfig.SUPABASE_ANON_KEY)
        }
        if (hasRuntimeOverride()) {
            return normalizeKeyCandidate(storageRepository?.loadSupabaseAnonKey().orEmpty())
        }
        return normalizeKeyCandidate(BuildConfig.SUPABASE_ANON_KEY)
    }

    fun setRuntimeConfig(rawUrl: String, rawKey: String): String {
        val url = normalizeUrlCandidate(rawUrl)
        val key = normalizeKeyCandidate(rawKey)
        if (url.isEmpty()) {
            return JSONObject().put("ok", false).put("msg", "Укажите корректный https://...supabase.co URL").toString()
        }
        if (key.isEmpty()) {
            return JSONObject().put("ok", false).put("msg", "Укажите корректный Publishable / Anon ключ Supabase").toString()
        }
        if (key.startsWith("sb_secret_")) {
            return JSONObject().put("ok", false).put("msg", "Нужен Publishable (sb_publishable_...) или anon ключ, а не sb_secret_!").toString()
        }
        storageRepository?.saveSupabaseConfig(url, key)
        return JSONObject().put("ok", true).put("msg", "Подключаемся к Supabase...").toString()
    }

    fun clearRuntimeConfig() {
        storageRepository?.clearSupabaseConfig()
    }

    fun getSavedRuntimeUrl(): String {
        return normalizeUrlCandidate(storageRepository?.loadSupabaseUrl().orEmpty())
    }

    fun isConfigured(): Boolean {
        return normalizedBaseUrl().isNotEmpty() && normalizedAnonKey().isNotEmpty()
    }

    fun getDiagnosticJson(): String {
        val url = normalizedBaseUrl()
        val key = normalizedAnonKey()
        val source = when {
            hasBuildConfigCredentials() -> "build_config"
            hasRuntimeOverride() -> "runtime"
            else -> "empty"
        }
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
            .put("source", source)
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
        val x = input.optDouble("x", 0.0).let { if (it.isFinite()) it.coerceIn(-450.0, 450.0) else 0.0 }
        val y = input.optDouble("y", 0.25).let { if (it.isFinite()) it.coerceIn(-10.0, 140.0) else 0.25 }
        val z = input.optDouble("z", 22.0).let { if (it.isFinite()) it.coerceIn(-450.0, 450.0) else 22.0 }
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

            var needFallbackHub = false
            client.newCall(upsertReq).execute().use { resp ->
                if (!resp.isSuccessful) {
                    val errBody = runCatching { resp.body?.string().orEmpty() }.getOrDefault("")
                    if (resp.code == 400 && gameMode != "hub") {
                        needFallbackHub = true
                    } else {
                        return errorResult(classifyHttpError(resp.code, errBody))
                    }
                }
            }
            if (needFallbackHub) {
                upsertBody.put("game_mode", "hub")
                val retryReq = buildBaseRequest(upsertUrl)
                    .header("Prefer", "resolution=merge-duplicates,return=minimal")
                    .post(upsertBody.toString().toRequestBody(jsonMediaType))
                    .build()
                client.newCall(retryReq).execute().use { resp ->
                    if (!resp.isSuccessful) {
                        val errBody = runCatching { resp.body?.string().orEmpty() }.getOrDefault("")
                        return errorResult(classifyHttpError(resp.code, errBody))
                    }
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
            var needHubRetry = false
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) {
                    if (resp.code == 400 && gameMode != "hub") {
                        needHubRetry = true
                    } else {
                        val errBody = runCatching { resp.body?.string().orEmpty() }.getOrDefault("")
                        return errorResult(classifyHttpError(resp.code, errBody))
                    }
                }
            }
            if (needHubRetry) {
                body.put("game_mode", "hub")
                val retryReq = buildBaseRequest(url)
                    .header("Prefer", "return=minimal")
                    .post(body.toString().toRequestBody(jsonMediaType))
                    .build()
                client.newCall(retryReq).execute().use { resp ->
                    if (!resp.isSuccessful) {
                        val errBody = runCatching { resp.body?.string().orEmpty() }.getOrDefault("")
                        return errorResult(classifyHttpError(resp.code, errBody))
                    }
                }
            }
            JSONObject().put("configured", true).put("ok", true).toString()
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
        if (playerId.isEmpty() || saveJson.length > 512_000) return errorResult("invalid_save")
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

    /**
     * Checks case-insensitively whether a nickname is free (not claimed by another player_id).
     */
    fun checkNicknameAvailable(playerIdRaw: String, nicknameRaw: String): String {
        val playerId = sanitizePlayerId(playerIdRaw)
        val cleanNick = sanitizeText(nicknameRaw, 20, "")
        if (cleanNick.length < 2) {
            return JSONObject()
                .put("configured", isConfigured())
                .put("ok", false)
                .put("available", false)
                .put("error", "nick_too_short")
                .put("nickname", cleanNick)
                .toString()
        }
        if (!isConfigured()) {
            return JSONObject()
                .put("configured", false)
                .put("ok", false)
                .put("available", false)
                .put("error", "not_configured")
                .put("nickname", cleanNick)
                .toString()
        }
        val base = normalizedBaseUrl()
        val filterNick = cleanNick.replace("%", "").replace("*", "")
        return try {
            val url = "$base/rest/v1/online_players".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("select", "player_id,nickname")
                ?.addQueryParameter("nickname", "ilike.$filterNick")
                ?.addQueryParameter("limit", "25")
                ?.build() ?: return errorResult("bad_url")

            val req = buildBaseRequest(url).get().build()
            client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                val arr = runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
                val lowerTarget = cleanNick.lowercase(Locale.ROOT)
                var conflictId = ""
                for (i in 0 until arr.length()) {
                    val obj = arr.optJSONObject(i) ?: continue
                    val rowPid = obj.optString("player_id", "")
                    val rowNick = obj.optString("nickname", "").trim().lowercase(Locale.ROOT)
                    if (rowNick == lowerTarget && rowPid.isNotEmpty() && rowPid != playerId) {
                        conflictId = rowPid
                        break
                    }
                }
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("available", conflictId.isEmpty())
                    .put("conflictPlayerId", conflictId)
                    .put("nickname", cleanNick)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Fetches accepted friends & pending requests for the player, plus latest incoming DM senders.
     */
    fun fetchFriends(playerIdRaw: String): String {
        if (!isConfigured()) {
            return JSONObject().put("configured", false).put("ok", false).put("friends", JSONArray()).toString()
        }
        val playerId = sanitizePlayerId(playerIdRaw)
        if (playerId.isEmpty()) return errorResult("invalid_player_id")
        val base = normalizedBaseUrl()
        return try {
            val url = "$base/rest/v1/player_friends".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("select", "id,requester_id,target_id,requester_nick,target_nick,status,created_at,updated_at")
                ?.addQueryParameter("or", "(requester_id.eq.$playerId,target_id.eq.$playerId)")
                ?.addQueryParameter("order", "updated_at.desc")
                ?.addQueryParameter("limit", "100")
                ?.build() ?: return errorResult("bad_url")

            val req = buildBaseRequest(url).get().build()
            val arr = client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
            }

            // Also fetch latest incoming DMs to compute recent senders / badges
            val dmUrl = "$base/rest/v1/private_messages".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("select", "id,sender_id,sender_nick,created_at")
                ?.addQueryParameter("receiver_id", "eq.$playerId")
                ?.addQueryParameter("order", "created_at.desc")
                ?.addQueryParameter("limit", "30")
                ?.build()
            val recentIncoming = if (dmUrl != null) {
                runCatching {
                    client.newCall(buildBaseRequest(dmUrl).get().build()).execute().use { r ->
                        if (r.isSuccessful) JSONArray(r.body?.string().orEmpty()) else JSONArray()
                    }
                }.getOrDefault(JSONArray())
            } else JSONArray()

            JSONObject()
                .put("configured", true)
                .put("ok", true)
                .put("friends", arr)
                .put("recentIncomingDms", recentIncoming)
                .toString()
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Resolves target by ID or exact Nickname in online_players and creates/accepts friend request.
     */
    fun sendFriendRequest(requesterIdRaw: String, requesterNickRaw: String, queryRaw: String): String {
        if (!isConfigured()) return errorResult("not_configured")
        val reqId = sanitizePlayerId(requesterIdRaw)
        if (reqId.isEmpty()) return errorResult("invalid_player_id")
        val reqNick = sanitizeText(requesterNickRaw, 20, "Игрок")
        val query = sanitizeText(queryRaw, 48, "")
        if (query.length < 2) return errorResult("empty_query")
        val base = normalizedBaseUrl()

        return try {
            var targetId = ""
            var targetNick = ""

            val maybeId = sanitizePlayerId(query)
            if (maybeId.isNotEmpty()) {
                val idUrl = "$base/rest/v1/online_players".toHttpUrlOrNull()
                    ?.newBuilder()
                    ?.addQueryParameter("select", "player_id,nickname")
                    ?.addQueryParameter("player_id", "eq.$maybeId")
                    ?.addQueryParameter("limit", "1")
                    ?.build() ?: return errorResult("bad_url")
                client.newCall(buildBaseRequest(idUrl).get().build()).execute().use { resp ->
                    if (resp.isSuccessful) {
                        val arr = runCatching { JSONArray(resp.body?.string().orEmpty()) }.getOrDefault(JSONArray())
                        if (arr.length() > 0) {
                            val obj = arr.optJSONObject(0)
                            targetId = obj?.optString("player_id", "").orEmpty()
                            targetNick = obj?.optString("nickname", "Игрок").orEmpty()
                        }
                    }
                }
            }

            if (targetId.isEmpty()) {
                val cleanNick = query.take(20).replace("%", "").replace("*", "")
                val nickUrl = "$base/rest/v1/online_players".toHttpUrlOrNull()
                    ?.newBuilder()
                    ?.addQueryParameter("select", "player_id,nickname")
                    ?.addQueryParameter("nickname", "ilike.$cleanNick")
                    ?.addQueryParameter("limit", "20")
                    ?.build() ?: return errorResult("bad_url")
                client.newCall(buildBaseRequest(nickUrl).get().build()).execute().use { resp ->
                    if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                    val arr = runCatching { JSONArray(resp.body?.string().orEmpty()) }.getOrDefault(JSONArray())
                    val lowerQ = cleanNick.lowercase(Locale.ROOT)
                    for (i in 0 until arr.length()) {
                        val obj = arr.optJSONObject(i) ?: continue
                        val rn = obj.optString("nickname", "").trim()
                        if (rn.lowercase(Locale.ROOT) == lowerQ) {
                            targetId = obj.optString("player_id", "")
                            targetNick = rn
                            break
                        }
                    }
                }
            }

            if (targetId.isEmpty()) return errorResult("player_not_found")
            if (targetId == reqId) return errorResult("self_friend")

            val checkUrl = "$base/rest/v1/player_friends".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("select", "id,requester_id,target_id,status")
                ?.addQueryParameter("or", "(and(requester_id.eq.$reqId,target_id.eq.$targetId),and(requester_id.eq.$targetId,target_id.eq.$reqId))")
                ?.addQueryParameter("limit", "2")
                ?.build() ?: return errorResult("bad_url")

            val existing = client.newCall(buildBaseRequest(checkUrl).get().build()).execute().use { resp ->
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                runCatching { JSONArray(resp.body?.string().orEmpty()) }.getOrDefault(JSONArray())
            }

            if (existing.length() > 0) {
                val rel = existing.optJSONObject(0)
                val status = rel?.optString("status", "")
                val relId = rel?.optLong("id", 0L) ?: 0L
                val relReq = rel?.optString("requester_id", "")
                if (status == "accepted") return errorResult("already_friends")
                if (relReq == reqId) return errorResult("already_sent")
                if (relId > 0L && relReq == targetId) {
                    val patchUrl = "$base/rest/v1/player_friends".toHttpUrlOrNull()
                        ?.newBuilder()
                        ?.addQueryParameter("id", "eq.$relId")
                        ?.build() ?: return errorResult("bad_url")
                    val patchBody = JSONObject().put("status", "accepted").put("updated_at", isoNow())
                    client.newCall(
                        buildBaseRequest(patchUrl)
                            .header("Prefer", "return=minimal")
                            .patch(patchBody.toString().toRequestBody(jsonMediaType))
                            .build()
                    ).execute().use { pr ->
                        if (!pr.isSuccessful) return errorResult("http_${pr.code}")
                    }
                    return JSONObject()
                        .put("configured", true)
                        .put("ok", true)
                        .put("action", "accepted")
                        .put("targetId", targetId)
                        .put("targetNick", targetNick)
                        .toString()
                }
            }

            val insUrl = "$base/rest/v1/player_friends".toHttpUrlOrNull() ?: return errorResult("bad_url")
            val insBody = JSONObject()
                .put("requester_id", reqId)
                .put("target_id", targetId)
                .put("requester_nick", reqNick)
                .put("target_nick", targetNick.ifEmpty { "Игрок" })
                .put("status", "pending")
                .put("updated_at", isoNow())

            client.newCall(
                buildBaseRequest(insUrl)
                    .header("Prefer", "return=minimal")
                    .post(insBody.toString().toRequestBody(jsonMediaType))
                    .build()
            ).execute().use { resp ->
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("action", "sent")
                    .put("targetId", targetId)
                    .put("targetNick", targetNick)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Accepts a pending friend request or deletes/removes a friend/request row.
     */
    fun respondFriendRequest(requestId: Long, playerIdRaw: String, accept: Boolean): String {
        if (!isConfigured() || requestId <= 0L) return errorResult("invalid_request")
        val playerId = sanitizePlayerId(playerIdRaw)
        if (playerId.isEmpty()) return errorResult("invalid_player_id")
        val base = normalizedBaseUrl()
        return try {
            val urlBuilder = "$base/rest/v1/player_friends".toHttpUrlOrNull()?.newBuilder()
                ?.addQueryParameter("id", "eq.$requestId")
                ?.addQueryParameter("or", "(requester_id.eq.$playerId,target_id.eq.$playerId)")
            val url = urlBuilder?.build() ?: return errorResult("bad_url")

            val req = if (accept) {
                val body = JSONObject().put("status", "accepted").put("updated_at", isoNow())
                buildBaseRequest(url)
                    .header("Prefer", "return=minimal")
                    .patch(body.toString().toRequestBody(jsonMediaType))
                    .build()
            } else {
                buildBaseRequest(url)
                    .header("Prefer", "return=minimal")
                    .delete()
                    .build()
            }
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("action", if (accept) "accepted" else "removed")
                    .put("requestId", requestId)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Fetches 1-on-1 private direct messages between playerId and friendId.
     */
    fun fetchPrivateMessages(playerIdRaw: String, friendIdRaw: String): String {
        if (!isConfigured()) {
            return JSONObject().put("configured", false).put("ok", false).put("messages", JSONArray()).toString()
        }
        val playerId = sanitizePlayerId(playerIdRaw)
        val friendId = sanitizePlayerId(friendIdRaw)
        if (playerId.isEmpty() || friendId.isEmpty()) return errorResult("invalid_player_id")
        val base = normalizedBaseUrl()
        return try {
            val url = "$base/rest/v1/private_messages".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("select", "id,sender_id,receiver_id,sender_nick,message,created_at")
                ?.addQueryParameter("or", "(and(sender_id.eq.$playerId,receiver_id.eq.$friendId),and(sender_id.eq.$friendId,receiver_id.eq.$playerId))")
                ?.addQueryParameter("order", "created_at.desc")
                ?.addQueryParameter("limit", "60")
                ?.build() ?: return errorResult("bad_url")
            client.newCall(buildBaseRequest(url).get().build()).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                val arr = runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("friendId", friendId)
                    .put("messages", arr)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Sends a 1-on-1 private message to an accepted friend.
     */
    fun sendPrivateMessage(senderIdRaw: String, senderNickRaw: String, receiverIdRaw: String, messageRaw: String): String {
        if (!isConfigured()) return errorResult("not_configured")
        val senderId = sanitizePlayerId(senderIdRaw)
        val receiverId = sanitizePlayerId(receiverIdRaw)
        if (senderId.isEmpty() || receiverId.isEmpty()) return errorResult("invalid_player_id")
        val senderNick = sanitizeText(senderNickRaw, 20, "Игрок")
        val msg = sanitizeText(messageRaw, 200, "")
        if (msg.isEmpty()) return errorResult("empty_message")
        val base = normalizedBaseUrl()
        val body = JSONObject()
            .put("sender_id", senderId)
            .put("receiver_id", receiverId)
            .put("sender_nick", senderNick)
            .put("message", msg)

        return try {
            val url = "$base/rest/v1/private_messages".toHttpUrlOrNull() ?: return errorResult("bad_url")
            val req = buildBaseRequest(url)
                .header("Prefer", "return=minimal")
                .post(body.toString().toRequestBody(jsonMediaType))
                .build()
            client.newCall(req).execute().use { resp ->
                if (!resp.isSuccessful) return errorResult("http_${resp.code}")
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("friendId", receiverId)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Fetches active AceStrike player market listings + player's own active/sold/bought history.
     */
    fun fetchMarketListings(playerIdRaw: String): String {
        if (!isConfigured()) {
            return JSONObject()
                .put("configured", false)
                .put("ok", false)
                .put("listings", JSONArray())
                .put("myListings", JSONArray())
                .put("history", JSONArray())
                .toString()
        }
        val playerId = sanitizePlayerId(playerIdRaw)
        val base = normalizedBaseUrl()
        val cols = "id,seller_id,seller_nick,item_kind,item_id,extra_id,price_aisiki,status,buyer_id,buyer_nick,seller_claimed,created_at,sold_at"
        return try {
            val activeUrl = "$base/rest/v1/acestrike_market".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("select", cols)
                ?.addQueryParameter("status", "eq.active")
                ?.addQueryParameter("order", "created_at.desc")
                ?.addQueryParameter("limit", "120")
                ?.build() ?: return errorResult("bad_url")

            val activeArr = client.newCall(buildBaseRequest(activeUrl).get().build()).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult(classifyHttpError(resp.code, bodyStr))
                runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
            }

            val myListings = JSONArray()
            val history = JSONArray()
            if (playerId.isNotEmpty()) {
                val myUrl = "$base/rest/v1/acestrike_market".toHttpUrlOrNull()
                    ?.newBuilder()
                    ?.addQueryParameter("select", cols)
                    ?.addQueryParameter("or", "(seller_id.eq.$playerId,buyer_id.eq.$playerId)")
                    ?.addQueryParameter("order", "created_at.desc")
                    ?.addQueryParameter("limit", "80")
                    ?.build()
                if (myUrl != null) {
                    runCatching {
                        client.newCall(buildBaseRequest(myUrl).get().build()).execute().use { r ->
                            if (r.isSuccessful) {
                                val arr = JSONArray(r.body?.string().orEmpty())
                                for (i in 0 until arr.length()) {
                                    val row = arr.optJSONObject(i) ?: continue
                                    val st = row.optString("status", "")
                                    if (row.optString("seller_id", "") == playerId && st == "active") {
                                        myListings.put(row)
                                    } else if (st == "sold" || st == "cancelled") {
                                        history.put(row)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            JSONObject()
                .put("configured", true)
                .put("ok", true)
                .put("listings", activeArr)
                .put("myListings", myListings)
                .put("history", history)
                .toString()
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Lists an owned AceStrike cosmetic on the player-to-player market for Aisiki.
     */
    fun createMarketListing(
        sellerIdRaw: String,
        sellerNickRaw: String,
        itemKindRaw: String,
        itemIdRaw: String,
        extraIdRaw: String,
        priceAisiki: Int
    ): String {
        if (!isConfigured()) return errorResult("not_configured")
        val sellerId = sanitizePlayerId(sellerIdRaw)
        if (sellerId.isEmpty()) return errorResult("invalid_player_id")
        val sellerNick = sanitizeText(sellerNickRaw, 20, "Игрок")
        val kind = itemKindRaw.trim()
        if (kind !in allowedMarketKinds) return errorResult("invalid_item_kind")
        val itemId = itemIdRaw.trim()
        if (!itemIdRegex.matches(itemId)) return errorResult("invalid_item_id")
        val extraId = extraIdRaw.trim().let { if (it.isEmpty()) "" else if (itemIdRegex.matches(it)) it else "" }
        val price = priceAisiki.coerceIn(1, 1_000_000)

        val base = normalizedBaseUrl()
        val body = JSONObject()
            .put("seller_id", sellerId)
            .put("seller_nick", sellerNick)
            .put("item_kind", kind)
            .put("item_id", itemId)
            .put("extra_id", extraId)
            .put("price_aisiki", price)
            .put("status", "active")
            .put("seller_claimed", false)

        return try {
            val url = "$base/rest/v1/acestrike_market".toHttpUrlOrNull() ?: return errorResult("bad_url")
            val req = buildBaseRequest(url)
                .header("Prefer", "return=representation")
                .post(body.toString().toRequestBody(jsonMediaType))
                .build()
            client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult(classifyHttpError(resp.code, bodyStr))
                val arr = runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
                val row = if (arr.length() > 0) arr.optJSONObject(0) else body
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("action", "listed")
                    .put("listing", row)
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Atomically buys an active player market listing (only succeeds if status is still 'active' and seller != buyer).
     */
    fun buyMarketListing(listingId: Long, buyerIdRaw: String, buyerNickRaw: String): String {
        if (!isConfigured() || listingId <= 0L) return errorResult("invalid_listing")
        val buyerId = sanitizePlayerId(buyerIdRaw)
        if (buyerId.isEmpty()) return errorResult("invalid_player_id")
        val buyerNick = sanitizeText(buyerNickRaw, 20, "Игрок")
        val base = normalizedBaseUrl()

        val body = JSONObject()
            .put("status", "sold")
            .put("buyer_id", buyerId)
            .put("buyer_nick", buyerNick)
            .put("sold_at", isoNow())

        return try {
            val url = "$base/rest/v1/acestrike_market".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("id", "eq.$listingId")
                ?.addQueryParameter("status", "eq.active")
                ?.addQueryParameter("seller_id", "neq.$buyerId")
                ?.build() ?: return errorResult("bad_url")

            val req = buildBaseRequest(url)
                .header("Prefer", "return=representation")
                .patch(body.toString().toRequestBody(jsonMediaType))
                .build()
            client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult(classifyHttpError(resp.code, bodyStr))
                val arr = runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
                if (arr.length() == 0) {
                    return JSONObject()
                        .put("configured", true)
                        .put("ok", false)
                        .put("action", "buy")
                        .put("listingId", listingId)
                        .put("error", "already_sold")
                        .toString()
                }
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("action", "bought")
                    .put("listing", arr.optJSONObject(0))
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Cancels seller's own active listing atomically so they can reclaim their item back into inventory.
     */
    fun cancelMarketListing(listingId: Long, sellerIdRaw: String): String {
        if (!isConfigured() || listingId <= 0L) return errorResult("invalid_listing")
        val sellerId = sanitizePlayerId(sellerIdRaw)
        if (sellerId.isEmpty()) return errorResult("invalid_player_id")
        val base = normalizedBaseUrl()

        val body = JSONObject().put("status", "cancelled")
        return try {
            val url = "$base/rest/v1/acestrike_market".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("id", "eq.$listingId")
                ?.addQueryParameter("seller_id", "eq.$sellerId")
                ?.addQueryParameter("status", "eq.active")
                ?.build() ?: return errorResult("bad_url")

            val req = buildBaseRequest(url)
                .header("Prefer", "return=representation")
                .patch(body.toString().toRequestBody(jsonMediaType))
                .build()
            client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult(classifyHttpError(resp.code, bodyStr))
                val arr = runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
                if (arr.length() == 0) {
                    return JSONObject()
                        .put("configured", true)
                        .put("ok", false)
                        .put("action", "cancel")
                        .put("listingId", listingId)
                        .put("error", "not_active")
                        .toString()
                }
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("action", "cancelled")
                    .put("listing", arr.optJSONObject(0))
                    .toString()
            }
        } catch (_: Exception) {
            errorResult("network_error")
        }
    }

    /**
     * Atomically claims all sold, unclaimed market listings for the seller so Aisiki payouts are never double-credited.
     */
    fun claimMarketPayouts(sellerIdRaw: String): String {
        if (!isConfigured()) {
            return JSONObject().put("configured", false).put("ok", false).put("payouts", JSONArray()).toString()
        }
        val sellerId = sanitizePlayerId(sellerIdRaw)
        if (sellerId.isEmpty()) return errorResult("invalid_player_id")
        val base = normalizedBaseUrl()

        val body = JSONObject().put("seller_claimed", true)
        return try {
            val url = "$base/rest/v1/acestrike_market".toHttpUrlOrNull()
                ?.newBuilder()
                ?.addQueryParameter("seller_id", "eq.$sellerId")
                ?.addQueryParameter("status", "eq.sold")
                ?.addQueryParameter("seller_claimed", "eq.false")
                ?.build() ?: return errorResult("bad_url")

            val req = buildBaseRequest(url)
                .header("Prefer", "return=representation")
                .patch(body.toString().toRequestBody(jsonMediaType))
                .build()
            client.newCall(req).execute().use { resp ->
                val bodyStr = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) return errorResult(classifyHttpError(resp.code, bodyStr))
                val arr = runCatching { JSONArray(bodyStr) }.getOrDefault(JSONArray())
                JSONObject()
                    .put("configured", true)
                    .put("ok", true)
                    .put("payouts", arr)
                    .toString()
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
