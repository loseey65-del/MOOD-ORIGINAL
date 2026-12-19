package com.moodoriginal.admin

import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.DataOutputStream
import java.io.OutputStreamWriter
import java.net.CookieHandler
import java.net.CookieManager
import java.net.CookiePolicy
import java.net.HttpURLConnection
import java.net.URL
import java.util.UUID

object AdminApi {

    init {
        CookieHandler.setDefault(CookieManager(null, CookiePolicy.ACCEPT_ALL))
    }

    private fun request(method: String, path: String, body: JSONObject? = null): JSONObject {
        val conn = (URL("${BuildConfig.STORE_URL}$path").openConnection() as HttpURLConnection).apply {
            requestMethod = method
            connectTimeout = 15000
            readTimeout = 15000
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
            ?.bufferedReader()?.use { it.readText() } ?: ""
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

    fun changePassword(currentPassword: String, newPassword: String) {
        request(
            "POST",
            "/api/admin/session",
            JSONObject()
                .put("currentPassword", currentPassword)
                .put("newPassword", newPassword)
        )
    }

    fun getOrders(): JSONArray = request("GET", "/api/orders").optJSONArray("orders") ?: JSONArray()

    fun updateOrderStatus(id: String, status: String) {
        request("PATCH", "/api/orders/$id", JSONObject().put("status", status))
    }

    fun deleteOrder(id: String) {
        request("DELETE", "/api/orders/$id")
    }

    fun getCustomRequests(): JSONArray =
        request("GET", "/api/custom-requests").optJSONArray("requests") ?: JSONArray()

    fun updateCustomRequest(id: String, status: String, adminNote: String?) {
        val body = JSONObject().put("status", status)
        if (adminNote != null) body.put("adminNote", adminNote)
        request("PATCH", "/api/custom-requests/$id", body)
    }

    fun deleteCustomRequest(id: String) {
        request("DELETE", "/api/custom-requests/$id")
    }

    fun getPerfumes(): JSONArray =
        request("GET", "/api/admin/perfumes").optJSONArray("perfumes") ?: JSONArray()

    fun createPerfume(body: JSONObject) {
        request("POST", "/api/admin/perfumes", body)
    }

    fun updatePerfume(id: String, body: JSONObject) {
        request("PATCH", "/api/admin/perfumes/$id", body)
    }

    fun deletePerfume(id: String) {
        request("DELETE", "/api/admin/perfumes/$id")
    }

    fun getSettings(): JSONObject = request("GET", "/api/admin/settings").getJSONObject("settings")

    fun saveSettings(settings: JSONObject): JSONObject =
        request("PUT", "/api/admin/settings", JSONObject().put("settings", settings)).getJSONObject("settings")

    fun resolveImageUrl(path: String): String {
        if (path.isBlank()) return ""
        if (path.startsWith("http://") || path.startsWith("https://")) return path
        val clean = if (path.startsWith("/")) path else "/$path"
        return "${BuildConfig.STORE_URL}$clean"
    }

    fun uploadImage(bytes: ByteArray, filename: String, mimeType: String = "image/jpeg"): String {
        val boundary = "----MoodBoundary${UUID.randomUUID().toString().replace("-", "")}"
        val conn = (URL("${BuildConfig.STORE_URL}/api/admin/upload").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            doOutput = true
            connectTimeout = 25000
            readTimeout = 25000
            setRequestProperty("Content-Type", "multipart/form-data; boundary=$boundary")
        }

        DataOutputStream(conn.outputStream).use { out ->
            out.writeBytes("--$boundary\r\n")
            out.writeBytes("Content-Disposition: form-data; name=\"file\"; filename=\"$filename\"\r\n")
            out.writeBytes("Content-Type: $mimeType\r\n\r\n")
            out.write(bytes)
            out.writeBytes("\r\n--$boundary--\r\n")
            out.flush()
        }

        val code = conn.responseCode
        val text = (if (code in 200..299) conn.inputStream else conn.errorStream)
            ?.bufferedReader()?.use { it.readText() } ?: ""
        conn.disconnect()
        val json = if (text.isNotEmpty()) JSONObject(text) else JSONObject()
        if (code !in 200..299) {
            throw RuntimeException(json.optString("error", "تعذر رفع الصورة ($code)"))
        }
        return json.getString("url")
    }

    fun fetchReleaseInfo(): JSONObject? {
        val conn = (URL("${BuildConfig.STORE_URL}/api/app-release?app=admin&build=${BuildConfig.VERSION_CODE}").openConnection() as HttpURLConnection).apply {
            connectTimeout = 9000
            readTimeout = 9000
        }
        if (conn.responseCode != 200) {
            conn.disconnect()
            return null
        }
        val text = conn.inputStream.bufferedReader().use { it.readText() }
        conn.disconnect()
        return JSONObject(text)
    }
}
