package com.moodoriginal.store

import org.json.JSONArray
import org.json.JSONObject
import java.io.OutputStreamWriter
import java.net.HttpURLConnection
import java.net.URL

object ApiClient {

    private val BUNDLED_ASSETS = setOf(
        "app-icon.jpg",
        "app-icon.png",
        "hero-noir.jpg",
        "perfume-gold.jpg",
        "perfume-sage.jpg",
        "perfume-velvet.jpg",
        "royal-crest.jpg",
        "velvet-edition.jpg"
    )

    fun resolveImageUrl(path: String): String {
        if (path.isBlank()) return "file:///android_asset/brand/hero-noir.jpg"
        if (path.startsWith("http://") || path.startsWith("https://")) return path
        val clean = if (path.startsWith("/")) path else "/$path"
        if (clean.startsWith("/images/")) {
            val fileName = clean.removePrefix("/images/")
            if (BUNDLED_ASSETS.contains(fileName)) {
                return "file:///android_asset/brand/$fileName"
            }
        }
        return "${BuildConfig.STORE_URL}$clean"
    }

    fun fetchStorefront(): Pair<SiteSettings, List<Perfume>> {
        val conn = (URL("${BuildConfig.STORE_URL}/api/storefront").openConnection() as HttpURLConnection).apply {
            connectTimeout = 10000
            readTimeout = 10000
        }
        val code = conn.responseCode
        if (code != 200) throw RuntimeException("HTTP $code")
        val body = conn.inputStream.bufferedReader().use { it.readText() }
        conn.disconnect()

        val root = JSONObject(body)
        val sJson = root.getJSONObject("settings")
        val moodsArr = sJson.optJSONArray("moods") ?: JSONArray()
        val moods = mutableListOf<String>()
        for (i in 0 until moodsArr.length()) {
            moods.add(moodsArr.optString(i))
        }

        val settings = SiteSettings(
            brandName = sJson.optString("brandName", "MOOD | ORIGINAL"),
            brandTagline = sJson.optString("brandTagline", "ثقة وجودة"),
            currency = sJson.optString("currency", "ج.م"),
            whatsappNumber = sJson.optString("whatsappNumber", "201000000000"),
            heroTitle = sJson.optString("heroTitle", "حضورٌ يُحكى في كل"),
            heroHighlight = sJson.optString("heroHighlight", "نفحة"),
            heroSubtitle = sJson.optString("heroSubtitle", ""),
            heroImageUrl = resolveImageUrl(sJson.optString("heroImageUrl", "/images/hero-noir.jpg")),
            packagingTitle = sJson.optString("packagingTitle", "صناديق مخملية بلمسة ذهبية"),
            packagingDescription = sJson.optString("packagingDescription", ""),
            packagingImageUrl = resolveImageUrl(sJson.optString("packagingImageUrl", "/images/velvet-edition.jpg")),
            whatsappGreeting = sJson.optString("whatsappGreeting", "مرحباً MOOD | ORIGINAL، أرغب في تأكيد طلبي:"),
            moods = moods
        )

        val pArr = root.getJSONArray("perfumes")
        val perfumes = mutableListOf<Perfume>()
        for (i in 0 until pArr.length()) {
            val o = pArr.getJSONObject(i)
            perfumes.add(
                Perfume(
                    id = o.getString("id"),
                    name = o.getString("name"),
                    englishName = o.optString("englishName", ""),
                    tagline = o.optString("tagline", ""),
                    description = o.optString("description", ""),
                    mood = o.optString("mood", "هادئ"),
                    category = o.optString("category", "للجنسين"),
                    price30ml = o.optInt("price30ml", 450),
                    price50ml = o.optInt("price50ml", 750),
                    available30ml = o.optBoolean("available30ml", true),
                    available50ml = o.optBoolean("available50ml", true),
                    topNote = o.optString("topNote", ""),
                    heartNote = o.optString("heartNote", ""),
                    baseNote = o.optString("baseNote", ""),
                    concentration = o.optString("concentration", "Extrait"),
                    longevity = o.optString("longevity", "10 - 12 ساعة"),
                    sillage = o.optString("sillage", "فوحان قوي"),
                    imageUrl = resolveImageUrl(o.optString("imageUrl", "/images/hero-noir.jpg")),
                    isBestseller = o.optBoolean("isBestseller", false),
                    inStock = o.optBoolean("inStock", true)
                )
            )
        }
        return settings to perfumes
    }

    fun fetchReleaseInfo(): AppReleaseInfo? {
        val conn = (URL("${BuildConfig.STORE_URL}/api/app-release?app=customer&build=${BuildConfig.VERSION_CODE}").openConnection() as HttpURLConnection).apply {
            connectTimeout = 9000
            readTimeout = 9000
        }
        if (conn.responseCode != 200) {
            conn.disconnect()
            return null
        }
        val text = conn.inputStream.bufferedReader().use { it.readText() }
        conn.disconnect()
        val j = JSONObject(text)
        return AppReleaseInfo(
            version = j.optString("version", BuildConfig.VERSION_NAME),
            buildNumber = j.optInt("buildNumber", BuildConfig.VERSION_CODE),
            apkUrl = j.optString("apkUrl", ""),
            releaseNotes = j.optString("releaseNotes", ""),
            hasUpdate = j.optBoolean("hasUpdate", false),
            forceBanner = j.optBoolean("forceBanner", false)
        )
    }

    fun submitOrder(
        customerName: String,
        customerPhone: String,
        customerCity: String,
        customerAddress: String,
        giftBoxRequested: Boolean,
        giftNote: String,
        items: List<CartItem>
    ): String {
        val payload = JSONObject().apply {
            put("customerName", customerName)
            put("customerPhone", customerPhone)
            put("customerCity", customerCity)
            put("customerAddress", customerAddress)
            put("giftBoxRequested", giftBoxRequested)
            put("giftNote", giftNote)
            val arr = JSONArray()
            items.forEach {
                arr.put(JSONObject().apply {
                    put("perfumeId", it.perfume.id)
                    put("size", it.size)
                    put("qty", it.qty)
                })
            }
            put("items", arr)
        }

        val conn = (URL("${BuildConfig.STORE_URL}/api/orders").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            doOutput = true
            setRequestProperty("Content-Type", "application/json; charset=utf-8")
            connectTimeout = 10000
            readTimeout = 10000
        }
        OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { it.write(payload.toString()) }
        val code = conn.responseCode
        val text = (if (code in 200..299) conn.inputStream else conn.errorStream)
            .bufferedReader().use { it.readText() }
        conn.disconnect()
        val json = JSONObject(text)
        if (code !in 200..299) throw RuntimeException(json.optString("error", "تعذر تسجيل الطلب"))
        return json.getJSONObject("order").getString("orderCode")
    }

    fun submitCustomScentRequest(
        scentName: String,
        inspirationBrand: String,
        scentNotes: String,
        preferredSize: String,
        giftBoxRequested: Boolean,
        customerName: String,
        customerPhone: String,
        customerCity: String
    ): String {
        val payload = JSONObject().apply {
            put("scentName", scentName)
            put("inspirationBrand", inspirationBrand)
            put("scentNotes", scentNotes)
            put("preferredSize", preferredSize)
            put("giftBoxRequested", giftBoxRequested)
            put("customerName", customerName)
            put("customerPhone", customerPhone)
            put("customerCity", customerCity)
        }

        val conn = (URL("${BuildConfig.STORE_URL}/api/custom-requests").openConnection() as HttpURLConnection).apply {
            requestMethod = "POST"
            doOutput = true
            setRequestProperty("Content-Type", "application/json; charset=utf-8")
            connectTimeout = 10000
            readTimeout = 10000
        }
        OutputStreamWriter(conn.outputStream, Charsets.UTF_8).use { it.write(payload.toString()) }
        val code = conn.responseCode
        val text = (if (code in 200..299) conn.inputStream else conn.errorStream)
            .bufferedReader().use { it.readText() }
        conn.disconnect()
        val json = JSONObject(text)
        if (code !in 200..299) throw RuntimeException(json.optString("error", "تعذر إرسال الطلب"))
        return json.getJSONObject("request").getString("requestCode")
    }

    fun trackByCode(code: String): String {
        val conn = (URL("${BuildConfig.STORE_URL}/api/track?code=${android.net.Uri.encode(code)}").openConnection() as HttpURLConnection).apply {
            connectTimeout = 9000
            readTimeout = 9000
        }
        val status = conn.responseCode
        val text = (if (status in 200..299) conn.inputStream else conn.errorStream)
            .bufferedReader().use { it.readText() }
        conn.disconnect()
        val json = JSONObject(text)
        if (status !in 200..299) throw RuntimeException(json.optString("error", "لم يتم العثور على الطلب"))
        val r = json.getJSONObject("result")
        val label = when (r.optString("status")) {
            "new" -> "قيد المراجعة"
            "confirmed" -> "تم التأكيد"
            "shipping" -> "في الطريق للتوصيل"
            "delivered" -> "تم التسليم بنجاح"
            "sourcing" -> "جاري تجهيز التركيبة الخاصة"
            "ready" -> "العطر الخاص جاهز للتوصيل"
            "contacted" -> "تم التواصل عبر واتساب"
            "completed" -> "مكتمل"
            "cancelled" -> "ملغي"
            else -> r.optString("status")
        }
        val note = r.optString("adminNote", "")
        return buildString {
            append("الكود: ${r.optString("code")}\n")
            append("الحالة: $label\n")
            append("العميل: ${r.optString("customerName")}\n")
            append("التفاصيل: ${r.optString("summary")}")
            if (note.isNotEmpty()) append("\nملاحظة الإدارة: $note")
        }
    }
}
