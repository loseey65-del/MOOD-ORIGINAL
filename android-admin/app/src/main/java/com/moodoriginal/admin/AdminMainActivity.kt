package com.moodoriginal.admin

import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.os.Bundle
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.widget.CheckBox
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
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
import com.google.android.material.bottomsheet.BottomSheetDialog
import org.json.JSONArray
import org.json.JSONObject
import kotlin.concurrent.thread

class AdminMainActivity : AppCompatActivity() {

    private lateinit var safeRoot: FrameLayout
    private lateinit var loginContainer: View
    private lateinit var dashboardContainer: View
    private lateinit var bottomNav: BottomNavigationView

    private lateinit var tabDash: View
    private lateinit var tabOrders: View
    private lateinit var tabCustom: View
    private lateinit var tabCatalog: View
    private lateinit var tabSettings: View

    private lateinit var rvOrders: RecyclerView
    private lateinit var rvCustom: RecyclerView
    private lateinit var orderFilterChips: LinearLayout
    private lateinit var customFilterChips: LinearLayout
    private lateinit var tvOrdersSummary: TextView
    private lateinit var tvCustomSummary: TextView

    private lateinit var ordersAdapter: AdminListAdapter
    private lateinit var customAdapter: AdminListAdapter
    private lateinit var perfumesAdapter: AdminListAdapter
    private lateinit var cmsEditor: AdminCmsEditor
    private lateinit var mediaHelper: AdminMediaHelper
    private lateinit var appUpdater: AppUpdater
    private var pendingGalleryCallback: ((Uri) -> Unit)? = null

    private val galleryLauncher =
        registerForActivityResult(ActivityResultContracts.GetContent()) { uri ->
            val cb = pendingGalleryCallback
            pendingGalleryCallback = null
            if (uri != null && cb != null) cb(uri)
        }

    private var currentSettings: JSONObject? = null
    private var rawOrders: JSONArray = JSONArray()
    private var rawCustomRequests: JSONArray = JSONArray()
    private var rawPerfumes: JSONArray = JSONArray()

    private var orderStatusFilter: String = "all"
    private var customStatusFilter: String = "all"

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
        appUpdater.checkForUpdates(manualCheck = false)
    }

    override fun onResume() {
        super.onResume()
        appUpdater.resumePendingInstallIfPermitted()
    }

    private fun bindViews() {
        loginContainer = findViewById(R.id.loginContainer)
        dashboardContainer = findViewById(R.id.dashboardContainer)
        bottomNav = findViewById(R.id.adminBottomNav)

        tabDash = findViewById(R.id.tabDash)
        tabOrders = findViewById(R.id.tabOrders)
        tabCustom = findViewById(R.id.tabCustom)
        tabCatalog = findViewById(R.id.tabCatalog)
        tabSettings = findViewById(R.id.tabSettings)

        rvOrders = findViewById(R.id.rvAdminOrders)
        rvCustom = findViewById(R.id.rvAdminCustom)
        orderFilterChips = findViewById(R.id.orderFilterChips)
        customFilterChips = findViewById(R.id.customFilterChips)
        tvOrdersSummary = findViewById(R.id.tvOrdersSummary)
        tvCustomSummary = findViewById(R.id.tvCustomSummary)

        mediaHelper = AdminMediaHelper(this) { callback ->
            pendingGalleryCallback = callback
            galleryLauncher.launch("image/*")
        }
        appUpdater = AppUpdater(this)

        cmsEditor = AdminCmsEditor(
            context = this,
            mediaHelper = mediaHelper,
            chipsContainer = findViewById(R.id.cmsSectionChips),
            formContainer = findViewById(R.id.cmsFormContainer),
            onSettingsSaved = { saved -> currentSettings = saved }
        )
    }

    private fun setupAdapters() {
        ordersAdapter = AdminListAdapter(
            onCardClick = { item -> item.rawJson?.let { showOrderDetailsSheet(it) } },
            onPrimary = { item -> showOrderStatusDialog(item) },
            onSecondary = { item ->
                openWhatsapp(
                    item.rawPhone,
                    "أهلاً أ/ ${item.title}، معك إدارة MOOD | PARFUMS بخصوص طلبك (${item.code})."
                )
            }
        )
        rvOrders.layoutManager = LinearLayoutManager(this)
        rvOrders.adapter = ordersAdapter

        customAdapter = AdminListAdapter(
            onCardClick = { item -> item.rawJson?.let { showCustomDetailsSheet(it) } },
            onPrimary = { item -> showCustomRequestDialog(item) },
            onSecondary = { item ->
                openWhatsapp(
                    item.rawPhone,
                    "أهلاً أ/ ${item.extraText}، معك إدارة MOOD | PARFUMS بخصوص طلب العطر الخاص (${item.code}): ${item.title}"
                )
            }
        )
        rvCustom.layoutManager = LinearLayoutManager(this)
        rvCustom.adapter = customAdapter

        perfumesAdapter = AdminListAdapter(
            onCardClick = { item -> item.rawJson?.let { showPerfumeFormDialog(it) } },
            onPrimary = { item -> item.rawJson?.let { showPerfumeFormDialog(it) } },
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

        findViewById<View>(R.id.kpiRevenueCard).setOnClickListener { bottomNav.selectedItemId = R.id.admin_nav_orders }
        findViewById<View>(R.id.kpiOrdersCard).setOnClickListener { bottomNav.selectedItemId = R.id.admin_nav_orders }
        findViewById<View>(R.id.kpiCustomCard).setOnClickListener { bottomNav.selectedItemId = R.id.admin_nav_custom }
        findViewById<View>(R.id.kpiPerfumesCard).setOnClickListener { bottomNav.selectedItemId = R.id.admin_nav_catalog }

        findViewById<View>(R.id.btnAddPerfumeQuick).setOnClickListener { showPerfumeFormDialog(null) }
        findViewById<View>(R.id.btnSaveAllCms).setOnClickListener { saveAllCmsChanges() }

        bottomNav.setOnItemSelectedListener { item ->
            tabDash.visibility = View.GONE
            tabOrders.visibility = View.GONE
            tabCustom.visibility = View.GONE
            tabCatalog.visibility = View.GONE
            tabSettings.visibility = View.GONE

            when (item.itemId) {
                R.id.admin_nav_dash -> tabDash.visibility = View.VISIBLE
                R.id.admin_nav_orders -> tabOrders.visibility = View.VISIBLE
                R.id.admin_nav_custom -> tabCustom.visibility = View.VISIBLE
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
                    rawOrders = orders
                    rawCustomRequests = custom
                    rawPerfumes = perfumes

                    bindDashboardAndPerfumes(settings, orders, custom, perfumes)
                    renderOrderFilterChips()
                    renderFilteredOrders()
                    renderCustomFilterChips()
                    renderFilteredCustomRequests()
                    cmsEditor.bind(settings)
                }
            } catch (e: Exception) {
                runOnUiThread {
                    Toast.makeText(this, e.message ?: "تعذر تحميل البيانات", Toast.LENGTH_SHORT).show()
                }
            }
        }
    }

    private fun bindDashboardAndPerfumes(
        settings: JSONObject,
        orders: JSONArray,
        custom: JSONArray,
        perfumes: JSONArray
    ) {
        val currency = settings.optString("currency", "ج.م")
        var totalRev = 0
        var newOrd = 0
        for (i in 0 until orders.length()) {
            val o = orders.getJSONObject(i)
            val st = o.optString("status", "new")
            if (st != "cancelled") totalRev += o.optInt("subtotal", 0)
            if (st == "new") newOrd++
        }

        var newCustom = 0
        for (i in 0 until custom.length()) {
            if (custom.getJSONObject(i).optString("status", "new") == "new") newCustom++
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
                    body = "30 مل: ${p.optInt("price30ml")} $currency  |  50 مل: ${p.optInt("price50ml")} $currency\n${p.optString("category")} • ${p.optString("concentration")}",
                    primaryLabel = "تعديل كامل",
                    secondaryLabel = "حذف",
                    rawJson = p
                )
            )
        }

        findViewById<TextView>(R.id.tvKpiRevenue).text = "$totalRev $currency"
        findViewById<TextView>(R.id.tvKpiOrders).text = orders.length().toString()
        findViewById<TextView>(R.id.tvKpiOrdersSub).text = "+ $newOrd طلب جديد بانتظار التأكيد"
        findViewById<TextView>(R.id.tvKpiCustom).text = custom.length().toString()
        findViewById<TextView>(R.id.tvKpiCustomSub).text = "$newCustom طلب رائحة خاصة جديد"
        findViewById<TextView>(R.id.tvKpiPerfumes).text = perfumes.length().toString()

        tvOrdersSummary.text = "إجمالي الطلبات: ${orders.length()}  •  المبيعات: $totalRev $currency"
        tvCustomSummary.text = "إجمالي الطلبات الخاصة: ${custom.length()}  •  جديد: $newCustom"

        perfumesAdapter.submitList(perfumeCards)
    }

    private fun renderOrderFilterChips() {
        val tabs = listOf(
            "all" to "الكل",
            "new" to "جديد",
            "confirmed" to "تم التأكيد",
            "shipping" to "قيد الشحن",
            "delivered" to "تم التسليم",
            "cancelled" to "ملغي"
        )
        orderFilterChips.removeAllViews()
        tabs.forEach { (key, label) ->
            val tv = makeFilterChip(label, orderStatusFilter == key) {
                orderStatusFilter = key
                renderOrderFilterChips()
                renderFilteredOrders()
            }
            orderFilterChips.addView(tv)
        }
    }

    private fun renderFilteredOrders() {
        val currency = currentSettings?.optString("currency", "ج.م") ?: "ج.م"
        val orderCards = mutableListOf<AdminCardItem>()
        for (i in 0 until rawOrders.length()) {
            val o = rawOrders.getJSONObject(i)
            val status = o.optString("status", "new")
            if (orderStatusFilter != "all" && status != orderStatusFilter) continue

            val sub = o.optInt("subtotal", 0)
            val itemsArr = o.optJSONArray("items") ?: JSONArray()
            val summary = buildString {
                for (j in 0 until itemsArr.length()) {
                    val it = itemsArr.getJSONObject(j)
                    append("• ${it.optString("name")} (${it.optString("sizeLabel")}) × ${it.optInt("qty")}\n")
                }
                append("الهاتف: ${o.optString("customerPhone")} • ${o.optString("customerCity")} • $sub $currency")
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
                    rawPhone = o.optString("customerPhone"),
                    rawJson = o
                )
            )
        }
        ordersAdapter.submitList(orderCards)
    }

    private fun renderCustomFilterChips() {
        val tabs = listOf(
            "all" to "الكل",
            "new" to "جديد",
            "sourcing" to "جاري التجهيز",
            "ready" to "جاهز",
            "contacted" to "تم التواصل",
            "completed" to "مكتمل",
            "unavailable" to "غير متاح"
        )
        customFilterChips.removeAllViews()
        tabs.forEach { (key, label) ->
            val tv = makeFilterChip(label, customStatusFilter == key) {
                customStatusFilter = key
                renderCustomFilterChips()
                renderFilteredCustomRequests()
            }
            customFilterChips.addView(tv)
        }
    }

    private fun renderFilteredCustomRequests() {
        val cards = mutableListOf<AdminCardItem>()
        for (i in 0 until rawCustomRequests.length()) {
            val c = rawCustomRequests.getJSONObject(i)
            val st = c.optString("status", "new")
            if (customStatusFilter != "all" && st != customStatusFilter) continue

            val sizeText = when (c.optString("preferredSize")) {
                "30ml" -> "30 مل"
                "both" -> "30 + 50 مل"
                else -> "50 مل"
            }
            val body = buildString {
                if (c.optString("inspirationBrand").isNotEmpty()) append("شبيه: ${c.optString("inspirationBrand")}\n")
                if (c.optString("scentNotes").isNotEmpty()) append("النوتات: ${c.optString("scentNotes")}\n")
                append("العميل: ${c.optString("customerName")} • ${c.optString("customerPhone")} • $sizeText")
            }
            cards.add(
                AdminCardItem(
                    id = c.getString("id"),
                    code = c.optString("requestCode"),
                    badge = translateCustomStatus(st),
                    title = c.optString("scentName"),
                    body = body,
                    primaryLabel = "تجهيز / ملاحظة",
                    secondaryLabel = "واتساب العميل",
                    rawPhone = c.optString("customerPhone"),
                    extraText = c.optString("customerName"),
                    rawJson = c
                )
            )
        }
        customAdapter.submitList(cards)
    }

    // ---- FULL ORDER DETAILS BOTTOM SHEET (matches Web /admin completely) ----
    private fun showOrderDetailsSheet(o: JSONObject) {
        val sheet = BottomSheetDialog(this)
        val currency = currentSettings?.optString("currency", "ج.م") ?: "ج.م"
        val id = o.getString("id")
        val code = o.optString("orderCode")
        val status = o.optString("status", "new")
        val name = o.optString("customerName")
        val phone = o.optString("customerPhone")
        val city = o.optString("customerCity")
        val address = o.optString("customerAddress")
        val giftBox = o.optBoolean("giftBoxRequested", false)
        val giftNote = o.optString("giftNote")
        val subtotal = o.optInt("subtotal", 0)
        val createdAt = o.optString("createdAt").replace("T", " ").take(16)
        val itemsArr = o.optJSONArray("items") ?: JSONArray()

        val scroll = ScrollView(this).apply {
            setBackgroundColor(ContextCompat.getColor(context, R.color.surface_dark))
        }
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(20), dp(20), dp(28))
        }

        // Top Code & Status
        root.addView(makeSheetHeading("تفاصيل الطلب $code", "الحالة: ${translateOrderStatus(status)} • التاريخ: $createdAt"))

        // Customer Full Info Box
        val custCard = makeDetailBox()
        custCard.addView(makeDetailRow("العميل:", name))
        custCard.addView(makeDetailRow("رقم الهاتف:", phone))
        custCard.addView(makeDetailRow("المحافظة:", city))
        custCard.addView(makeDetailRow("العنوان التفصيلي:", address.ifEmpty { "لم يُذكر عنوان إضافي" }))
        if (giftBox) custCard.addView(makeDetailRow("التغليف:", "🎁 مطلوب الصندوق المخملي الفاخر"))
        if (giftNote.isNotEmpty()) custCard.addView(makeDetailRow("رسالة الإهداء:", giftNote))
        root.addView(custCard)

        // Itemized Breakdown
        val itemsCard = makeDetailBox()
        itemsCard.addView(TextView(this).apply {
            text = "المنتجات المطلوبة"
            setTextColor(ContextCompat.getColor(context, R.color.gold_light))
            textSize = 13f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            setPadding(0, 0, 0, dp(8))
        })
        for (i in 0 until itemsArr.length()) {
            val it = itemsArr.getJSONObject(i)
            val qty = it.optInt("qty", 1)
            val unit = it.optInt("unitPrice", 0)
            itemsCard.addView(
                makeDetailRow(
                    "${it.optString("name")} (${it.optString("sizeLabel")}) × $qty",
                    "${unit * qty} $currency"
                )
            )
        }
        itemsCard.addView(View(this).apply {
            setBackgroundColor(Color.parseColor("#33FFFFFF"))
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, 1).apply {
                setMargins(0, dp(8), 0, dp(8))
            }
        })
        itemsCard.addView(makeDetailRow("الإجمالي الكلي:", "$subtotal $currency"))
        root.addView(itemsCard)

        // Actions
        root.addView(makeSheetBtn("تغيير حالة الطلب", R.drawable.bg_pill_gold) {
            sheet.dismiss()
            showOrderStatusDialog(
                AdminCardItem(id, code, "", name, "", "", "", phone, "", o)
            )
        })
        root.addView(makeSheetBtn("مراسلة العميل عبر واتساب", R.drawable.bg_pill_dark) {
            openWhatsapp(phone, "أهلاً أ/ $name، معك إدارة MOOD | PARFUMS بخصوص طلبك ($code).")
        })
        root.addView(makeSheetBtn("الاتصال هاتفياً بالعميل", R.drawable.bg_size_unselected) {
            startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:$phone")))
        })
        root.addView(makeSheetBtn("حذف الطلب نهائياً", R.drawable.bg_pill_velvet) {
            AlertDialog.Builder(this)
                .setTitle("تأكيد الحذف")
                .setMessage("هل تريد حذف الطلب $code نهائياً؟")
                .setPositiveButton("حذف") { _, _ ->
                    sheet.dismiss()
                    thread {
                        AdminApi.deleteOrder(id)
                        loadAllData()
                    }
                }
                .setNegativeButton("إلغاء", null)
                .show()
        })

        scroll.addView(root)
        sheet.setContentView(scroll)
        sheet.show()
    }

    // ---- FULL CUSTOM SCENT REQUEST DETAILS BOTTOM SHEET ----
    private fun showCustomDetailsSheet(c: JSONObject) {
        val sheet = BottomSheetDialog(this)
        val id = c.getString("id")
        val code = c.optString("requestCode")
        val status = c.optString("status", "new")
        val scentName = c.optString("scentName")
        val brand = c.optString("inspirationBrand")
        val notes = c.optString("scentNotes")
        val mood = c.optString("moodPreference")
        val size = when (c.optString("preferredSize")) {
            "30ml" -> "30 مل"
            "both" -> "30 مل + 50 مل"
            else -> "50 مل"
        }
        val giftBox = c.optBoolean("giftBoxRequested", false)
        val custName = c.optString("customerName")
        val phone = c.optString("customerPhone")
        val city = c.optString("customerCity")
        val custNotes = c.optString("notes")
        val adminNote = c.optString("adminNote")
        val createdAt = c.optString("createdAt").replace("T", " ").take(16)

        val scroll = ScrollView(this).apply {
            setBackgroundColor(ContextCompat.getColor(context, R.color.surface_dark))
        }
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(20), dp(20), dp(28))
        }

        root.addView(makeSheetHeading("طلب عطر خاص $code", "الحالة: ${translateCustomStatus(status)} • $createdAt"))

        val scentBox = makeDetailBox()
        scentBox.addView(makeDetailRow("العطر / الوصف:", scentName))
        if (brand.isNotEmpty()) scentBox.addView(makeDetailRow("عطر عالمي شبيه:", brand))
        if (notes.isNotEmpty()) scentBox.addView(makeDetailRow("النوتات المطلوبة:", notes))
        scentBox.addView(makeDetailRow("المزاج المفضل:", mood))
        scentBox.addView(makeDetailRow("الحجم المطلوب:", size))
        if (giftBox) scentBox.addView(makeDetailRow("التغليف:", "🎁 مطلوب الصندوق المخملي الفاخر"))
        if (custNotes.isNotEmpty()) scentBox.addView(makeDetailRow("ملاحظات العميل:", custNotes))
        root.addView(scentBox)

        val custBox = makeDetailBox()
        custBox.addView(makeDetailRow("العميل:", custName))
        custBox.addView(makeDetailRow("رقم الواتساب:", phone))
        custBox.addView(makeDetailRow("المحافظة:", city))
        if (adminNote.isNotEmpty()) custBox.addView(makeDetailRow("ملاحظة الإدارة:", adminNote))
        root.addView(custBox)

        root.addView(makeSheetBtn("تحديث الحالة وإضافة ملاحظة / سعر", R.drawable.bg_pill_gold) {
            sheet.dismiss()
            showCustomRequestDialog(
                AdminCardItem(id, code, "", scentName, "", "", "", phone, custName, c)
            )
        })
        root.addView(makeSheetBtn("تواصل واتساب مع العميل", R.drawable.bg_pill_dark) {
            val msg = "أهلاً أ/ $custName، معك فريق MOOD | PARFUMS بخصوص طلب العطر الخاص ($code): $scentName ($size)"
            openWhatsapp(phone, msg)
        })
        root.addView(makeSheetBtn("حذف الطلب الخاص", R.drawable.bg_pill_velvet) {
            AlertDialog.Builder(this)
                .setTitle("حذف الطلب الخاص")
                .setMessage("هل تريد حذف الطلب $code؟")
                .setPositiveButton("حذف") { _, _ ->
                    sheet.dismiss()
                    thread {
                        AdminApi.deleteCustomRequest(id)
                        loadAllData()
                    }
                }
                .setNegativeButton("إلغاء", null)
                .show()
        })

        scroll.addView(root)
        sheet.setContentView(scroll)
        sheet.show()
    }

    // ---- FULL PERFUME ADD / EDIT SHEET (All fields matching Web) ----
    private fun showPerfumeFormDialog(existing: JSONObject?) {
        val sheet = BottomSheetDialog(this)
        val scroll = ScrollView(this).apply {
            setBackgroundColor(ContextCompat.getColor(context, R.color.surface_dark))
        }
        val root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(20), dp(20), dp(20), dp(28))
        }

        val isEdit = existing != null
        root.addView(
            makeSheetHeading(
                if (isEdit) "تعديل ${existing?.optString("name")}" else "إضافة عطر جديد",
                "تحكم كامل في الاسم والأسعار والهرم العطري والصورة"
            )
        )

        fun field(label: String, valStr: String, type: Int = InputType.TYPE_CLASS_TEXT): EditText {
            root.addView(TextView(this).apply {
                text = label
                setTextColor(Color.parseColor("#CBD5E1"))
                textSize = 12f
                setPadding(4, 10, 4, 6)
            })
            return EditText(this).apply {
                setText(valStr)
                inputType = type
                setBackgroundResource(R.drawable.bg_input)
                setTextColor(Color.WHITE)
                textSize = 13f
                setPadding(dp(14), dp(10), dp(14), dp(10))
                root.addView(this)
            }
        }

        val etName = field("الاسم بالعربية *", existing?.optString("name") ?: "")
        val etEn = field("الاسم بالإنجليزية", existing?.optString("englishName") ?: "")
        val etMood = field("المزاج (هادئ / جريء / مسائي / يومي)", existing?.optString("mood") ?: "مسائي")
        val etCat = field("الفئة (للجنسين / شرقي خشبي / زهري ناعم / حمضي منعش)", existing?.optString("category") ?: "للجنسين")
        val etP30 = field("سعر 30 مل", (existing?.optInt("price30ml", 500) ?: 500).toString(), InputType.TYPE_CLASS_NUMBER)
        val etP50 = field("سعر 50 مل", (existing?.optInt("price50ml", 800) ?: 800).toString(), InputType.TYPE_CLASS_NUMBER)
        val etTag = field("جملة تسويقية مختصرة", existing?.optString("tagline") ?: "")
        val etDesc = field("وصف العطر", existing?.optString("description") ?: "", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE)
        val etTop = field("الافتتاحية", existing?.optString("topNote") ?: "البرغموت، الهيل")
        val etHeart = field("قلب العطر", existing?.optString("heartNote") ?: "الورد، العود")
        val etBase = field("القاعدة", existing?.optString("baseNote") ?: "العنبر، المسك، الفانيليا")
        val etConc = field("التركيز", existing?.optString("concentration") ?: "Extrait de Parfum 30%")
        val etLong = field("الثبات", existing?.optString("longevity") ?: "10 - 12 ساعة")
        val etSill = field("الفوحان", existing?.optString("sillage") ?: "فوحان قوي")

        var selectedImageUrl = existing?.optString("imageUrl") ?: "/images/hero-noir.jpg"
        root.addView(
            mediaHelper.createImagePickerWidget(
                label = "صورة العطر (معاينة، رفع من المعرض، حفظ، أو إزالة)",
                initialUrl = selectedImageUrl
            ) { nextUrl ->
                selectedImageUrl = nextUrl
            }
        )

        val cb30 = CheckBox(this).apply {
            text = "تفعيل حجم 30 مل"
            isChecked = existing?.optBoolean("available30ml", true) ?: true
            setTextColor(Color.WHITE)
        }
        val cb50 = CheckBox(this).apply {
            text = "تفعيل حجم 50 مل"
            isChecked = existing?.optBoolean("available50ml", true) ?: true
            setTextColor(Color.WHITE)
        }
        val cbStock = CheckBox(this).apply {
            text = "متوفر للبيع (In Stock)"
            isChecked = existing?.optBoolean("inStock", true) ?: true
            setTextColor(Color.WHITE)
        }
        val cbBest = CheckBox(this).apply {
            text = "شارة الأكثر مبيعاً"
            isChecked = existing?.optBoolean("isBestseller", false) ?: false
            setTextColor(Color.WHITE)
        }
        root.addView(cb30); root.addView(cb50); root.addView(cbStock); root.addView(cbBest)

        root.addView(makeSheetBtn(if (isEdit) "حفظ التعديلات" else "إضافة العطر للمتجر", R.drawable.bg_pill_gold) {
            val name = etName.text.toString().trim()
            if (name.isEmpty()) {
                Toast.makeText(this, "اسم العطر مطلوب", Toast.LENGTH_SHORT).show()
                return@makeSheetBtn
            }
            val payload = JSONObject().apply {
                put("name", name)
                put("englishName", etEn.text.toString().trim())
                put("mood", etMood.text.toString().trim().ifEmpty { "مسائي" })
                put("category", etCat.text.toString().trim().ifEmpty { "للجنسين" })
                put("price30ml", etP30.text.toString().toIntOrNull() ?: 500)
                put("price50ml", etP50.text.toString().toIntOrNull() ?: 800)
                put("tagline", etTag.text.toString().trim())
                put("description", etDesc.text.toString().trim())
                put("topNote", etTop.text.toString().trim())
                put("heartNote", etHeart.text.toString().trim())
                put("baseNote", etBase.text.toString().trim())
                put("concentration", etConc.text.toString().trim())
                put("longevity", etLong.text.toString().trim())
                put("sillage", etSill.text.toString().trim())
                put("imageUrl", selectedImageUrl.trim().ifEmpty { "/images/hero-noir.jpg" })
                put("available30ml", cb30.isChecked)
                put("available50ml", cb50.isChecked)
                put("inStock", cbStock.isChecked)
                put("isBestseller", cbBest.isChecked)
            }
            sheet.dismiss()
            thread {
                if (isEdit && existing != null) {
                    AdminApi.updatePerfume(existing.getString("id"), payload)
                } else {
                    AdminApi.createPerfume(payload)
                }
                loadAllData()
            }
        })

        scroll.addView(root)
        sheet.setContentView(scroll)
        sheet.show()
    }

    fun triggerManualUpdateCheck() {
        appUpdater.checkForUpdates(manualCheck = true)
    }

    private fun saveAllCmsChanges() {
        val draft = cmsEditor.getDraft()
        val btn: TextView = findViewById(R.id.btnSaveAllCms)
        btn.isEnabled = false
        btn.text = "جاري الحفظ..."
        thread {
            try {
                val saved = AdminApi.saveSettings(draft)
                runOnUiThread {
                    currentSettings = saved
                    cmsEditor.bind(saved)
                    btn.isEnabled = true
                    btn.text = "حفظ التعديلات"
                    Toast.makeText(this, "تم حفظ جميع تعديلات الموقع بنجاح!", Toast.LENGTH_LONG).show()
                }
            } catch (e: Exception) {
                runOnUiThread {
                    btn.isEnabled = true
                    btn.text = "حفظ التعديلات"
                    Toast.makeText(this, e.message ?: "تعذر الحفظ", Toast.LENGTH_LONG).show()
                }
            }
        }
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
        val existingNote = item.rawJson?.optString("adminNote") ?: ""
        val etNote = EditText(this).apply {
            hint = "اكتب السعر المقترح أو ملاحظة للعميل..."
            setText(existingNote)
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
                    AdminApi.updateCustomRequest(item.id, values[selectedIdx], note)
                    loadAllData()
                }
            }
            .setNegativeButton("إلغاء", null)
            .show()
    }

    // ---- UI Helpers ----
    private fun makeFilterChip(label: String, selected: Boolean, onClick: () -> Unit): TextView =
        TextView(this).apply {
            text = label
            textSize = 12f
            setPadding(32, 16, 32, 16)
            val lp = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
            lp.marginEnd = 12
            layoutParams = lp
            if (selected) {
                setBackgroundResource(R.drawable.bg_pill_gold)
                setTextColor(Color.WHITE)
            } else {
                setBackgroundResource(R.drawable.bg_size_unselected)
                setTextColor(ContextCompat.getColor(context, R.color.gold_light))
            }
            setOnClickListener { onClick() }
        }

    private fun makeSheetHeading(title: String, subtitle: String): LinearLayout =
        LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, 0, 0, dp(14))
            addView(TextView(context).apply {
                text = title
                setTextColor(Color.WHITE)
                textSize = 20f
                setTypeface(typeface, android.graphics.Typeface.BOLD)
            })
            addView(TextView(context).apply {
                text = subtitle
                setTextColor(ContextCompat.getColor(context, R.color.gold_light))
                textSize = 12f
                setPadding(0, dp(4), 0, 0)
            })
        }

    private fun makeDetailBox(): LinearLayout = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setBackgroundResource(R.drawable.bg_card_luxury)
        setPadding(dp(14), dp(14), dp(14), dp(14))
        layoutParams = LinearLayout.LayoutParams(
            LinearLayout.LayoutParams.MATCH_PARENT,
            LinearLayout.LayoutParams.WRAP_CONTENT
        ).apply { setMargins(0, 0, 0, dp(12)) }
    }

    private fun makeDetailRow(label: String, value: String): LinearLayout =
        LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            setPadding(0, dp(4), 0, dp(4))
            addView(TextView(context).apply {
                text = label
                setTextColor(ContextCompat.getColor(context, R.color.muted))
                textSize = 12f
                layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f)
            })
            addView(TextView(context).apply {
                text = value
                setTextColor(Color.WHITE)
                textSize = 12f
                setTypeface(typeface, android.graphics.Typeface.BOLD)
                gravity = Gravity.END
            })
        }

    private fun makeSheetBtn(label: String, bgRes: Int, onClick: () -> Unit): TextView =
        TextView(this).apply {
            text = label
            setBackgroundResource(bgRes)
            setTextColor(Color.WHITE)
            gravity = Gravity.CENTER
            textSize = 13f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            setPadding(dp(16), dp(13), dp(16), dp(13))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { setMargins(0, dp(8), 0, 0) }
            setOnClickListener { onClick() }
        }

    private fun dp(v: Int): Int = (v * resources.displayMetrics.density).toInt()

    private fun openWhatsapp(phone: String, msg: String) {
        val digits = phone.filter { it.isDigit() }
        val normalized = if (digits.startsWith("0")) "2$digits" else digits
        val url = "https://wa.me/$normalized?text=${Uri.encode(msg)}"
        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
    }

    private fun translateOrderStatus(st: String) = when (st) {
        "new" -> "جديد"
        "confirmed" -> "تم التأكيد"
        "shipping" -> "قيد الشحن"
        "delivered" -> "تم التسليم"
        "cancelled" -> "ملغي"
        else -> st
    }

    private fun translateCustomStatus(st: String) = when (st) {
        "new" -> "جديد"
        "sourcing" -> "جاري التجهيز"
        "ready" -> "جاهز"
        "contacted" -> "تم التواصل"
        "completed" -> "مكتمل"
        "unavailable" -> "غير متاح"
        else -> st
    }
}
