package com.moodoriginal.admin

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.google.android.material.bottomnavigation.BottomNavigationView
import org.json.JSONArray
import org.json.JSONObject
import kotlin.concurrent.thread

class AdminMainActivity : AppCompatActivity() {

    private lateinit var safeRoot: FrameLayout
    private lateinit var loginContainer: View
    private lateinit var dashboardContainer: View
    private lateinit var bottomNav: BottomNavigationView

    private lateinit var tabDash: View
    private lateinit var rvOrders: RecyclerView
    private lateinit var rvCustom: RecyclerView
    private lateinit var tabCatalog: View
    private lateinit var tabSettings: View

    private lateinit var ordersAdapter: AdminListAdapter
    private lateinit var customAdapter: AdminListAdapter
    private lateinit var perfumesAdapter: AdminListAdapter

    private var currentSettings: JSONObject? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        WindowCompat.setDecorFitsSystemWindows(window, true)
        @Suppress("DEPRECATION")
        window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS)
        window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS)
        window.statusBarColor = ContextCompat.getColor(this, R.color.obsidian)
        window.navigationBarColor = ContextCompat.getColor(this, R.color.obsidian)
        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }

        setContentView(R.layout.activity_admin)
        safeRoot = findViewById(R.id.adminSafeRoot)
        ViewCompat.setOnApplyWindowInsetsListener(safeRoot) { view, windowInsets ->
            val insets = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars())
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            WindowInsetsCompat.CONSUMED
        }

        bindViews()
        setupAdapters()
        setupLoginAndActions()
        checkExistingSession()
    }

    private fun bindViews() {
        loginContainer = findViewById(R.id.loginContainer)
        dashboardContainer = findViewById(R.id.dashboardContainer)
        bottomNav = findViewById(R.id.adminBottomNav)

        tabDash = findViewById(R.id.tabDash)
        rvOrders = findViewById(R.id.rvAdminOrders)
        rvCustom = findViewById(R.id.rvAdminCustom)
        tabCatalog = findViewById(R.id.tabCatalog)
        tabSettings = findViewById(R.id.tabSettings)
    }

    private fun setupAdapters() {
        ordersAdapter = AdminListAdapter(
            onPrimary = { item -> showOrderStatusDialog(item) },
            onSecondary = { item ->
                openWhatsapp(item.rawPhone, "أهلاً أ/ ${item.title}، معك إدارة MOOD | PARFUMS بخصوص طلبك (${item.code}).")
            }
        )
        rvOrders.layoutManager = LinearLayoutManager(this)
        rvOrders.adapter = ordersAdapter

        customAdapter = AdminListAdapter(
            onPrimary = { item -> showCustomRequestDialog(item) },
            onSecondary = { item ->
                openWhatsapp(item.rawPhone, "أهلاً أ/ ${item.extraText}، معك إدارة MOOD | PARFUMS بخصوص طلب العطر الخاص (${item.code}): ${item.title}")
            }
        )
        rvCustom.layoutManager = LinearLayoutManager(this)
        rvCustom.adapter = customAdapter

        perfumesAdapter = AdminListAdapter(
            onPrimary = { item -> showEditPerfumeDialog(item) },
            onSecondary = { item ->
                AlertDialog.Builder(this)
                    .setTitle("حذف العطر")
                    .setMessage("هل أنت متأكد من حذف ${item.title}؟")
                    .setPositiveButton("حذف") { _, _ ->
                        thread {
                            AdminApi.deletePerfume(item.id)
                            loadAllData()
                        }
                    }
                    .setNegativeButton("إلغاء", null)
                    .show()
            }
        )
        val rvPerfumes: RecyclerView = findViewById(R.id.rvAdminPerfumes)
        rvPerfumes.layoutManager = LinearLayoutManager(this)
        rvPerfumes.adapter = perfumesAdapter
    }

    private fun setupLoginAndActions() {
        val etPass: EditText = findViewById(R.id.etAdminPassword)
        val btnLogin: TextView = findViewById(R.id.btnAdminLogin)

        btnLogin.setOnClickListener {
            val pwd = etPass.text.toString()
            if (pwd.isEmpty()) {
                Toast.makeText(this, "أدخل كلمة مرور الإدارة", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            btnLogin.isEnabled = false
            btnLogin.text = "جاري الدخول..."
            thread {
                try {
                    AdminApi.login(pwd)
                    runOnUiThread {
                        btnLogin.isEnabled = true
                        btnLogin.text = "تسجيل الدخول"
                        etPass.text.clear()
                        showDashboard()
                    }
                } catch (e: Exception) {
                    runOnUiThread {
                        btnLogin.isEnabled = true
                        btnLogin.text = "تسجيل الدخول"
                        Toast.makeText(this, e.message ?: "كلمة المرور غير صحيحة", Toast.LENGTH_LONG).show()
                    }
                }
            }
        }

        findViewById<View>(R.id.btnAdminRefresh).setOnClickListener { loadAllData() }
        findViewById<View>(R.id.btnAdminLogout).setOnClickListener {
            thread { AdminApi.logout() }
            dashboardContainer.visibility = View.GONE
            loginContainer.visibility = View.VISIBLE
        }

        findViewById<View>(R.id.kpiOrdersCard).setOnClickListener { bottomNav.selectedItemId = R.id.admin_nav_orders }
        findViewById<View>(R.id.kpiCustomCard).setOnClickListener { bottomNav.selectedItemId = R.id.admin_nav_custom }
        findViewById<View>(R.id.kpiPerfumesCard).setOnClickListener { bottomNav.selectedItemId = R.id.admin_nav_catalog }

        findViewById<View>(R.id.btnAddPerfumeQuick).setOnClickListener { showAddPerfumeDialog() }
        findViewById<View>(R.id.btnSaveAdminSettings).setOnClickListener { saveQuickSettings() }
        findViewById<View>(R.id.btnOpenFullWebAdmin).setOnClickListener {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("${BuildConfig.STORE_URL}/admin")))
        }

        bottomNav.setOnItemSelectedListener { item ->
            tabDash.visibility = View.GONE
            rvOrders.visibility = View.GONE
            rvCustom.visibility = View.GONE
            tabCatalog.visibility = View.GONE
            tabSettings.visibility = View.GONE

            when (item.itemId) {
                R.id.admin_nav_dash -> tabDash.visibility = View.VISIBLE
                R.id.admin_nav_orders -> rvOrders.visibility = View.VISIBLE
                R.id.admin_nav_custom -> rvCustom.visibility = View.VISIBLE
                R.id.admin_nav_catalog -> tabCatalog.visibility = View.VISIBLE
                R.id.admin_nav_settings -> tabSettings.visibility = View.VISIBLE
            }
            true
        }
    }

    private fun checkExistingSession() {
        thread {
            val ok = AdminApi.checkSession()
            runOnUiThread {
                if (ok) showDashboard()
            }
        }
    }

    private fun showDashboard() {
        loginContainer.visibility = View.GONE
        dashboardContainer.visibility = View.VISIBLE
        loadAllData()
    }

    private fun loadAllData() {
        thread {
            try {
                val settings = AdminApi.getSettings()
                val orders = AdminApi.getOrders()
                val custom = AdminApi.getCustomRequests()
                val perfumes = AdminApi.getPerfumes()

                runOnUiThread {
                    currentSettings = settings
                    bindKpisAndLists(settings, orders, custom, perfumes)
                }
            } catch (e: Exception) {
                runOnUiThread {
                    Toast.makeText(this, e.message ?: "تعذر تحميل البيانات", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }

    private fun bindKpisAndLists(
        settings: JSONObject,
        orders: JSONArray,
        custom: JSONArray,
        perfumes: JSONArray
    ) {
        val currency = settings.optString("currency", "ج.م")
        var totalRev = 0
        var newOrd = 0
        val orderCards = mutableListOf<AdminCardItem>()

        for (i in 0 until orders.length()) {
            val o = orders.getJSONObject(i)
            val status = o.optString("status", "new")
            val sub = o.optInt("subtotal", 0)
            if (status != "cancelled") totalRev += sub
            if (status == "new") newOrd++

            val itemsArr = o.optJSONArray("items") ?: JSONArray()
            val summary = buildString {
                for (j in 0 until itemsArr.length()) {
                    val it = itemsArr.getJSONObject(j)
                    append("• ${it.optString("name")} (${it.optString("sizeLabel")}) × ${it.optInt("qty")}\n")
                }
                append("المحافظة: ${o.optString("customerCity")} • الإجمالي: $sub $currency")
            }

            orderCards.add(
                AdminCardItem(
                    id = o.getString("id"),
                    code = o.optString("orderCode"),
                    badge = translateOrderStatus(status),
                    title = o.optString("customerName"),
                    body = summary,
                    primaryLabel = "تغيير الحالة",
                    secondaryLabel = "واتساب العميل",
                    rawPhone = o.optString("customerPhone")
                )
            )
        }

        var newCustom = 0
        val customCards = mutableListOf<AdminCardItem>()
        for (i in 0 until custom.length()) {
            val c = custom.getJSONObject(i)
            val st = c.optString("status", "new")
            if (st == "new") newCustom++
            val sizeText = when (c.optString("preferredSize")) {
                "30ml" -> "30 مل"
                "both" -> "30 + 50 مل"
                else -> "50 مل"
            }
            val body = buildString {
                if (c.optString("inspirationBrand").isNotEmpty()) append("شبيه: ${c.optString("inspirationBrand")}\n")
                if (c.optString("scentNotes").isNotEmpty()) append("النوتات: ${c.optString("scentNotes")}\n")
                append("العميل: ${c.optString("customerName")} (${c.optString("customerCity")}) • الحجم: $sizeText")
                if (c.optString("adminNote").isNotEmpty()) append("\nملاحظتك: ${c.optString("adminNote")}")
            }
            customCards.add(
                AdminCardItem(
                    id = c.getString("id"),
                    code = c.optString("requestCode"),
                    badge = translateCustomStatus(st),
                    title = c.optString("scentName"),
                    body = body,
                    primaryLabel = "تجهيز / ملاحظة",
                    secondaryLabel = "واتساب العميل",
                    rawPhone = c.optString("customerPhone"),
                    extraText = c.optString("customerName")
                )
            )
        }

        val perfumeCards = mutableListOf<AdminCardItem>()
        for (i in 0 until perfumes.length()) {
            val p = perfumes.getJSONObject(i)
            perfumeCards.add(
                AdminCardItem(
                    id = p.getString("id"),
                    code = p.optString("mood"),
                    badge = if (p.optBoolean("inStock", true)) "متوفر" else "غير متوفر",
                    title = p.optString("name"),
                    body = "30 مل: ${p.optInt("price30ml")} $currency  |  50 مل: ${p.optInt("price50ml")} $currency\n${p.optString("category")}",
                    primaryLabel = "تعديل الأسعار",
                    secondaryLabel = "حذف",
                    extraText = "${p.optInt("price30ml")}:${p.optInt("price50ml")}:${p.optBoolean("inStock", true)}"
                )
            )
        }

        findViewById<TextView>(R.id.tvKpiRevenue).text = "$totalRev $currency"
        findViewById<TextView>(R.id.tvKpiOrders).text = orders.length().toString()
        findViewById<TextView>(R.id.tvKpiOrdersSub).text = "+ $newOrd طلب جديد بانتظار التأكيد"
        findViewById<TextView>(R.id.tvKpiCustom).text = custom.length().toString()
        findViewById<TextView>(R.id.tvKpiCustomSub).text = "$newCustom طلب رائحة خاصة جديد"
        findViewById<TextView>(R.id.tvKpiPerfumes).text = perfumes.length().toString()

        findViewById<EditText>(R.id.etSetWhatsapp).setText(settings.optString("whatsappNumber"))
        findViewById<EditText>(R.id.etSetHeroTitle).setText(settings.optString("heroTitle"))
        findViewById<EditText>(R.id.etSetAppVersion).setText(settings.optString("appVersion"))
        findViewById<EditText>(R.id.etSetAppBuild).setText(settings.optInt("appBuildNumber", 4).toString())
        findViewById<EditText>(R.id.etSetReleaseNotes).setText(settings.optString("appReleaseNotes"))

        ordersAdapter.submitList(orderCards)
        customAdapter.submitList(customCards)
        perfumesAdapter.submitList(perfumeCards)
    }

    private fun showOrderStatusDialog(item: AdminCardItem) {
        val labels = arrayOf("طلب جديد", "تم التأكيد", "قيد الشحن", "تم التسليم", "ملغي")
        val values = arrayOf("new", "confirmed", "shipping", "delivered", "cancelled")
        AlertDialog.Builder(this)
            .setTitle("تحديث حالة الطلب ${item.code}")
            .setItems(labels) { _, which ->
                thread {
                    AdminApi.updateOrderStatus(item.id, values[which])
                    loadAllData()
                }
            }
            .show()
    }

    private fun showCustomRequestDialog(item: AdminCardItem) {
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 32, 48, 16)
        }
        val etNote = EditText(this).apply {
            hint = "اكتب السعر المقترح أو ملاحظة للعميل..."
        }
        layout.addView(etNote)
        val labels = arrayOf("طلب جديد", "جاري التجهيز", "تم التوفير / جاهز", "تم التواصل", "مكتمل", "غير متاح")
        val values = arrayOf("new", "sourcing", "ready", "contacted", "completed", "unavailable")
        var selectedIdx = 2

        AlertDialog.Builder(this)
            .setTitle("طلب عطر خاص (${item.code})")
            .setView(layout)
            .setSingleChoiceItems(labels, selectedIdx) { _, which -> selectedIdx = which }
            .setPositiveButton("حفظ") { _, _ ->
                val note = etNote.text.toString().trim()
                thread {
                    AdminApi.updateCustomRequest(item.id, values[selectedIdx], if (note.isEmpty()) null else note)
                    loadAllData()
                }
            }
            .setNegativeButton("إلغاء", null)
            .show()
    }

    private fun showEditPerfumeDialog(item: AdminCardItem) {
        val parts = item.extraText.split(":")
        val p30 = parts.getOrNull(0)?.toIntOrNull() ?: 500
        val p50 = parts.getOrNull(1)?.toIntOrNull() ?: 800
        val inStock = parts.getOrNull(2)?.toBooleanStrictOrNull() ?: true

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 32, 48, 16)
        }
        val et30 = EditText(this).apply {
            hint = "سعر 30 مل"
            inputType = android.text.InputType.TYPE_CLASS_NUMBER
            setText(p30.toString())
        }
        val et50 = EditText(this).apply {
            hint = "سعر 50 مل"
            inputType = android.text.InputType.TYPE_CLASS_NUMBER
            setText(p50.toString())
        }
        layout.addView(et30)
        layout.addView(et50)

        AlertDialog.Builder(this)
            .setTitle("تعديل ${item.title}")
            .setView(layout)
            .setPositiveButton("حفظ الأسعار") { _, _ ->
                val n30 = et30.text.toString().toIntOrNull() ?: p30
                val n50 = et50.text.toString().toIntOrNull() ?: p50
                thread {
                    AdminApi.updatePerfumePrices(item.id, n30, n50, inStock)
                    loadAllData()
                }
            }
            .setNeutralButton(if (inStock) "إيقاف التوفر" else "تفعيل التوفر") { _, _ ->
                thread {
                    AdminApi.updatePerfumePrices(item.id, p30, p50, !inStock)
                    loadAllData()
                }
            }
            .setNegativeButton("إلغاء", null)
            .show()
    }

    private fun showAddPerfumeDialog() {
        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(48, 28, 48, 12)
        }
        val etName = EditText(this).apply { hint = "اسم العطر بالعربية *" }
        val etEn = EditText(this).apply { hint = "الاسم بالإنجليزية" }
        val et30 = EditText(this).apply {
            hint = "سعر 30 مل (مثال: 500)"
            inputType = android.text.InputType.TYPE_CLASS_NUMBER
            setText("500")
        }
        val et50 = EditText(this).apply {
            hint = "سعر 50 مل (مثال: 800)"
            inputType = android.text.InputType.TYPE_CLASS_NUMBER
            setText("800")
        }
        val etNotes = EditText(this).apply { hint = "المكونات الرئيسية (عود، فانيليا، مسك)" }
        layout.addView(etName)
        layout.addView(etEn)
        layout.addView(et30)
        layout.addView(et50)
        layout.addView(etNotes)

        AlertDialog.Builder(this)
            .setTitle("إضافة عطر جديد")
            .setView(layout)
            .setPositiveButton("إضافة للمتجر") { _, _ ->
                val name = etName.text.toString().trim()
                if (name.isEmpty()) return@setPositiveButton
                val p30 = et30.text.toString().toIntOrNull() ?: 500
                val p50 = et50.text.toString().toIntOrNull() ?: 800
                val notes = etNotes.text.toString().trim().ifEmpty { "عود، عنبر، مسك" }
                thread {
                    AdminApi.createPerfume(
                        name = name,
                        englishName = etEn.text.toString().trim(),
                        mood = "مسائي",
                        category = "للجنسين",
                        price30 = p30,
                        price50 = p50,
                        topNote = notes,
                        heartNote = notes,
                        baseNote = notes
                    )
                    loadAllData()
                }
            }
            .setNegativeButton("إلغاء", null)
            .show()
    }

    private fun saveQuickSettings() {
        val base = currentSettings ?: return
        val updated = JSONObject(base.toString()).apply {
            put("whatsappNumber", findViewById<EditText>(R.id.etSetWhatsapp).text.toString().filter { it.isDigit() })
            put("heroTitle", findViewById<EditText>(R.id.etSetHeroTitle).text.toString().trim())
            put("appVersion", findViewById<EditText>(R.id.etSetAppVersion).text.toString().trim())
            put("appBuildNumber", findViewById<EditText>(R.id.etSetAppBuild).text.toString().toIntOrNull() ?: 4)
            put("appReleaseNotes", findViewById<EditText>(R.id.etSetReleaseNotes).text.toString().trim())
        }
        thread {
            try {
                val saved = AdminApi.saveSettings(updated)
                runOnUiThread {
                    currentSettings = saved
                    Toast.makeText(this, "تم حفظ التعديلات ونشرها على الموقع والتطبيق!", Toast.LENGTH_LONG).show()
                }
            } catch (e: Exception) {
                runOnUiThread {
                    Toast.makeText(this, e.message ?: "تعذر الحفظ", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    private fun openWhatsapp(phone: String, msg: String) {
        val digits = phone.filter { it.isDigit() }
        val normalized = if (digits.startsWith("0")) "2$digits" else digits
        val url = "https://wa.me/$normalized?text=${Uri.encode(msg)}"
        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
    }

    private fun translateOrderStatus(st: String) = when (st) {
        "new" -> "جديد"
        "confirmed" -> "مؤكد"
        "shipping" -> "قيد الشحن"
        "delivered" -> "تم التسليم"
        "cancelled" -> "ملغي"
        else -> st
    }

    private fun translateCustomStatus(st: String) = when (st) {
        "new" -> "جديد"
        "sourcing" -> "قيد التجهيز"
        "ready" -> "جاهز"
        "contacted" -> "تم التواصل"
        "completed" -> "مكتمل"
        "unavailable" -> "غير متاح"
        else -> st
    }
}
