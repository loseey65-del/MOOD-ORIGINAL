package com.moodoriginal.admin

import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.CookieHandler
import java.net.CookieManager
import java.net.CookiePolicy
import java.net.HttpURLConnection
import java.net.URL

object AdminApi {

    init {
        CookieHandler.setDefault(CookieManager(null, CookiePolicy.ACCEPT_ALL))
    }

    private fun request(method: String, path: String, body: JSONObject? = null): JSONObject {
        val conn = (URL("${BuildConfig.STORE_URL}$path").openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 12000
            readTimeout = 12000
            if (body != null) {
                doOutput = true
                setRequestProperty("Content-Type", "application/json; charset=utf-8")
            }
        }
        if (body != null) {
            OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { it.write(body.toString()) }
        }
        val code = conn.responseCode
        val text = (if (code in 200..299) conn.inputStream else conn.errorStream)
            .bufferedReader().use { it.readText() }
        conn.disconnect()
        val json = if (text.isNotEmpty()) JSONObject(text) else JSONObject()
        if (code !in 200..299) {
            throw RuntimeException(json.optString("error", "خطأ رقم $code"))
        }
        return json
    }

    fun checkSession(): Boolean {
        return try {
            val j = request("GET", "/api/admin/session")
            j.optBoolean("authenticated", false)
        } catch (_: Exception) {
            false
        }
    }

    fun login(password: String) {
        request("POST", "/api/admin/login", JSONObject().put("password", password))
    }

    fun logout() {
        try {
            request("POST", "/api/admin/logout", JSONObject())
        } catch (_: Exception) {}
    }

    fun getOrders(): JSONArray = request("GET", "/api/orders").optJSONArray("orders") ?: JSONArray()

    fun updateOrderStatus(id: String, status: String) {
        request("PATCH", "/api/orders/$id", JSONObject().put("status", status))
    }

    fun getCustomRequests(): JSONArray =
        request("GET", "/api/custom-requests").optJSONArray("requests") ?: JSONArray()

    fun updateCustomRequest(id: String, status: String, adminNote: String?) {
        val body = JSONObject().put("status", status)
        if (adminNote != null) body.put("adminNote", adminNote)
        request("PATCH", "/api/custom-requests/$id", body)
    }

    fun getPerfumes(): JSONArray =
        request("GET", "/api/admin/perfumes").optJSONArray("perfumes") ?: JSONArray()

    fun createPerfume(
        name: String,
        englishName: String,
        mood: String,
        category: String,
        price30: Int,
        price50: Int,
        topNote: String,
        heartNote: String,
        baseNote: String
    ) {
        val body = JSONObject().apply {
            put("name", name)
            put("englishName", englishName)
            put("mood", mood)
            put("category", category)
            put("price30ml", price30)
            put("price50ml", price50)
            put("topNote", topNote)
            put("heartNote", heartNote)
            put("baseNote", baseNote)
            put("available30ml", true)
            put("available50ml", true)
            put("inStock", true)
        }
        request("POST", "/api/admin/perfumes", body)
    }

    fun updatePerfumePrices(id: String, price30: Int, price50: Int, inStock: Boolean) {
        val body = JSONObject().apply {
            put("price30ml", price30)
            put("price50ml", price50)
            put("inStock", inStock)
        }
        request("PATCH", "/api/admin/perfumes/$id", body)
    }

    fun deletePerfume(id: String) {
        request("DELETE", "/api/admin/perfumes/$id")
    }

    fun getSettings(): JSONObject = request("GET", "/api/admin/settings").getJSONObject("settings")

    fun saveSettings(settings: JSONObject): JSONObject =
        request("PUT", "/api/admin/settings", JSONObject().put("settings", settings)).getJSONObject("settings")
}
