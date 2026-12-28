package com.example.game

import android.os.Handler
import android.os.Looper
import android.view.HapticFeedbackConstants
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebView
import org.json.JSONObject
import java.util.concurrent.Executors

class GameWebViewBridge(
    private val storageRepository: GameStorageRepository,
    private val supabaseClient: SupabaseOnlineClient,
    private val hostViewProvider: () -> View?,
    private val webViewProvider: () -> WebView?,
    private val onReady: () -> Unit,
    private val onScreenUpdate: (String) -> Unit
) {
    private val mainHandler = Handler(Looper.getMainLooper())
    private val netExecutor = Executors.newFixedThreadPool(4)

    @JavascriptInterface
    fun getPermanentPlayerId(): String {
        return storageRepository.getOrCreatePermanentPlayerId()
    }

    @JavascriptInterface
    fun loadState(): String {
        return storageRepository.loadGameState()
    }

    @JavascriptInterface
    fun saveState(json: String) {
        if (json.length <= 512_000) {
            storageRepository.saveGameState(json)
        }
    }

    @JavascriptInterface
    fun clearState() {
        storageRepository.clearGameState()
    }

    @JavascriptInterface
    fun onGameReady() {
        mainHandler.post { onReady() }
    }

    @JavascriptInterface
    fun onScreenChanged(screen: String) {
        mainHandler.post { onScreenUpdate(screen) }
    }

    @JavascriptInterface
    fun triggerHaptic(kind: String) {
        mainHandler.post {
            val view = hostViewProvider() ?: return@post
            val feedback = when (kind) {
                "heavy" -> HapticFeedbackConstants.LONG_PRESS
                "confirm" -> HapticFeedbackConstants.CONFIRM
                else -> HapticFeedbackConstants.VIRTUAL_KEY
            }
            view.performHapticFeedback(feedback)
        }
    }

    @JavascriptInterface
    fun isSupabaseConfigured(): Boolean {
        return supabaseClient.isConfigured()
    }

    @JavascriptInterface
    fun getSupabaseDiagnostic(): String {
        return supabaseClient.getDiagnosticJson()
    }

    @JavascriptInterface
    fun setSupabaseConfig(url: String, key: String): String {
        return supabaseClient.setRuntimeConfig(url, key)
    }

    @JavascriptInterface
    fun clearSupabaseConfig() {
        supabaseClient.clearRuntimeConfig()
    }

    @JavascriptInterface
    fun getSavedSupabaseUrl(): String {
        return supabaseClient.getSavedRuntimeUrl()
    }

    @JavascriptInterface
    fun supabaseSyncPresence(payloadJson: String) {
        netExecutor.execute {
            val res = supabaseClient.syncPresence(payloadJson)
            dispatchOnlineEvent("presence", res)
        }
    }

    @JavascriptInterface
    fun supabaseFetchLeaderboard() {
        netExecutor.execute {
            val res = supabaseClient.fetchLeaderboard()
            dispatchOnlineEvent("leaderboard", res)
        }
    }

    @JavascriptInterface
    fun supabaseFetchChat() {
        netExecutor.execute {
            val res = supabaseClient.fetchChat()
            dispatchOnlineEvent("chat", res)
        }
    }

    @JavascriptInterface
    fun supabaseSendChat(playerId: String, nickname: String, gameMode: String, message: String) {
        netExecutor.execute {
            val res = supabaseClient.sendChat(playerId, nickname, gameMode, message)
            dispatchOnlineEvent("chatSent", res)
            if (res.contains("\"ok\":true")) {
                val chatRes = supabaseClient.fetchChat()
                dispatchOnlineEvent("chat", chatRes)
            }
        }
    }

    @JavascriptInterface
    fun supabasePushCloudSave(playerId: String, saveJson: String) {
        netExecutor.execute {
            val res = supabaseClient.pushCloudSave(playerId, saveJson)
            dispatchOnlineEvent("cloudSave", res)
        }
    }

    @JavascriptInterface
    fun supabaseFetchAllPlayers() {
        netExecutor.execute {
            val res = supabaseClient.fetchAllPlayers()
            dispatchOnlineEvent("allPlayers", res)
        }
    }

    @JavascriptInterface
    fun supabaseSendAdminGrant(targetPlayerId: String, grantType: String, payloadJson: String, grantedBy: String) {
        netExecutor.execute {
            val res = supabaseClient.sendAdminGrant(targetPlayerId, grantType, payloadJson, grantedBy)
            dispatchOnlineEvent("grantSent", res)
        }
    }

    @JavascriptInterface
    fun supabaseFetchPendingGrants(playerId: String) {
        netExecutor.execute {
            val res = supabaseClient.fetchPendingGrants(playerId)
            dispatchOnlineEvent("grants", res)
        }
    }

    @JavascriptInterface
    fun supabaseMarkGrantClaimed(grantId: Long) {
        netExecutor.execute {
            supabaseClient.markGrantClaimed(grantId)
        }
    }

    @JavascriptInterface
    fun supabaseCheckNicknameAvailable(playerId: String, nickname: String) {
        netExecutor.execute {
            val res = supabaseClient.checkNicknameAvailable(playerId, nickname)
            dispatchOnlineEvent("nickCheck", res)
        }
    }

    @JavascriptInterface
    fun supabaseFetchFriends(playerId: String) {
        netExecutor.execute {
            val res = supabaseClient.fetchFriends(playerId)
            dispatchOnlineEvent("friends", res)
        }
    }

    @JavascriptInterface
    fun supabaseSendFriendRequest(requesterId: String, requesterNick: String, query: String) {
        netExecutor.execute {
            val res = supabaseClient.sendFriendRequest(requesterId, requesterNick, query)
            dispatchOnlineEvent("friendAction", res)
            if (res.contains("\"ok\":true")) {
                val frRes = supabaseClient.fetchFriends(requesterId)
                dispatchOnlineEvent("friends", frRes)
            }
        }
    }

    @JavascriptInterface
    fun supabaseRespondFriendRequest(requestId: Long, playerId: String, accept: Boolean) {
        netExecutor.execute {
            val res = supabaseClient.respondFriendRequest(requestId, playerId, accept)
            dispatchOnlineEvent("friendAction", res)
            if (res.contains("\"ok\":true")) {
                val frRes = supabaseClient.fetchFriends(playerId)
                dispatchOnlineEvent("friends", frRes)
            }
        }
    }

    @JavascriptInterface
    fun supabaseFetchPrivateMessages(playerId: String, friendId: String) {
        netExecutor.execute {
            val res = supabaseClient.fetchPrivateMessages(playerId, friendId)
            dispatchOnlineEvent("dmMessages", res)
        }
    }

    @JavascriptInterface
    fun supabaseSendPrivateMessage(senderId: String, senderNick: String, receiverId: String, message: String) {
        netExecutor.execute {
            val res = supabaseClient.sendPrivateMessage(senderId, senderNick, receiverId, message)
            dispatchOnlineEvent("dmSent", res)
            if (res.contains("\"ok\":true")) {
                val dmRes = supabaseClient.fetchPrivateMessages(senderId, receiverId)
                dispatchOnlineEvent("dmMessages", dmRes)
            }
        }
    }

    @JavascriptInterface
    fun supabaseFetchMarket(playerId: String) {
        netExecutor.execute {
            val res = supabaseClient.fetchMarketListings(playerId)
            dispatchOnlineEvent("marketListings", res)
        }
    }

    @JavascriptInterface
    fun supabaseCreateMarketListing(
        sellerId: String,
        sellerNick: String,
        itemKind: String,
        itemId: String,
        extraId: String,
        priceAisiki: Int
    ) {
        netExecutor.execute {
            val res = supabaseClient.createMarketListing(sellerId, sellerNick, itemKind, itemId, extraId, priceAisiki)
            dispatchOnlineEvent("marketAction", res)
            if (res.contains("\"ok\":true")) {
                val listRes = supabaseClient.fetchMarketListings(sellerId)
                dispatchOnlineEvent("marketListings", listRes)
            }
        }
    }

    @JavascriptInterface
    fun supabaseBuyMarketListing(listingId: Long, buyerId: String, buyerNick: String) {
        netExecutor.execute {
            val res = supabaseClient.buyMarketListing(listingId, buyerId, buyerNick)
            dispatchOnlineEvent("marketAction", res)
            val listRes = supabaseClient.fetchMarketListings(buyerId)
            dispatchOnlineEvent("marketListings", listRes)
        }
    }

    @JavascriptInterface
    fun supabaseCancelMarketListing(listingId: Long, sellerId: String) {
        netExecutor.execute {
            val res = supabaseClient.cancelMarketListing(listingId, sellerId)
            dispatchOnlineEvent("marketAction", res)
            val listRes = supabaseClient.fetchMarketListings(sellerId)
            dispatchOnlineEvent("marketListings", listRes)
        }
    }

    @JavascriptInterface
    fun supabaseClaimMarketPayouts(sellerId: String) {
        netExecutor.execute {
            val res = supabaseClient.claimMarketPayouts(sellerId)
            dispatchOnlineEvent("marketPayouts", res)
        }
    }

    private fun dispatchOnlineEvent(eventType: String, payloadJson: String) {
        val safeType = JSONObject.quote(eventType)
        val safeJson = JSONObject.quote(payloadJson)
        mainHandler.post {
            val wv = webViewProvider() ?: return@post
            wv.evaluateJavascript(
                "if (window.SupabaseOnline && window.SupabaseOnline._onNativeEvent) { " +
                    "window.SupabaseOnline._onNativeEvent($safeType, $safeJson); " +
                    "}",
                null
            )
        }
    }
}
