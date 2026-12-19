package com.moodoriginal.store

import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.text.Editable
import android.text.TextWatcher
import android.view.LayoutInflater
import android.view.View
import android.view.WindowManager
import android.widget.CheckBox
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.RadioButton
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.recyclerview.widget.LinearLayoutManager
import androidx.recyclerview.widget.RecyclerView
import com.bumptech.glide.Glide
import com.bumptech.glide.load.engine.DiskCacheStrategy
import com.google.android.material.bottomnavigation.BottomNavigationView
import com.google.android.material.bottomsheet.BottomSheetDialog
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

class MainActivity : AppCompatActivity() {

    private var siteSettings: SiteSettings? = null
    private var allPerfumes: List<Perfume> = emptyList()
    private val cart = mutableListOf<CartItem>()
    private var activeMood = "الكل"
    private var searchQuery = ""
    private var latestRelease: AppReleaseInfo? = null
    private var pendingApkFile: File? = null

    private lateinit var rootSafeContainer: FrameLayout
    private lateinit var splashOverlay: LinearLayout
    private lateinit var bottomNav: BottomNavigationView
    private lateinit var screenHome: View
    private lateinit var screenStore: View
    private lateinit var screenCustom: View
    private lateinit var screenBag: View
    private lateinit var screenBrand: View

    private lateinit var tvTopBrand: TextView
    private lateinit var tvTopTagline: TextView
    private lateinit var tvTopBagBtn: TextView
    private lateinit var btnTopUpdatePill: TextView

    private lateinit var ivHeroBanner: ImageView
    private lateinit var tvHeroTitle: TextView
    private lateinit var tvHeroSubtitle: TextView
    private lateinit var tvHomeCatalogCount: TextView
    private lateinit var etSearch: EditText
    private lateinit var moodChipsContainer: LinearLayout
    private lateinit var pbLoading: ProgressBar
    private lateinit var rvPerfumes: RecyclerView
    private lateinit var tvEmptyCatalog: TextView

    private lateinit var tvEmptyBag: TextView
    private lateinit var rvCart: RecyclerView
    private lateinit var checkoutSection: View
    private lateinit var tvCartSubtotal: TextView

    private lateinit var ivPackagingBanner: ImageView
    private lateinit var tvPackagingTitle: TextView
    private lateinit var tvPackagingDesc: TextView
    private lateinit var tvAppVersionInfo: TextView

    private lateinit var perfumeAdapter: PerfumeAdapter
    private lateinit var cartAdapter: CartAdapter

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

        setContentView(R.layout.activity_main)
        rootSafeContainer = findViewById(R.id.rootSafeContainer)

        // Guarantee zero overlap with top status bar & bottom navigation bar on all Android / Xiaomi devices
        ViewCompat.setOnApplyWindowInsetsListener(rootSafeContainer) { view, windowInsets ->
            val insets = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars())
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            WindowInsetsCompat.CONSUMED
        }

        bindViews()
        setupLists()
        setupNavigation()
        setupCustomScentForm()
        setupCheckoutForm()
        setupBrandAndTrackScreen()
        loadStorefrontData()
        checkForUpdates(manualCheck = false)

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (bottomNav.selectedItemId != R.id.nav_home) {
                    bottomNav.selectedItemId = R.id.nav_home
                } else {
                    finish()
                }
            }
        })
    }

    override fun onResume() {
        super.onResume()
        val file = pendingApkFile
        if (file != null && file.exists()) {
            if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || packageManager.canRequestPackageInstalls()) {
                pendingApkFile = null
                launchPackageInstaller(file)
            }
        }
    }

    private fun bindViews() {
        splashOverlay = findViewById(R.id.splashOverlay)
        bottomNav = findViewById(R.id.bottomNav)
        screenHome = findViewById(R.id.screenHome)
        screenStore = findViewById(R.id.screenStore)
        screenCustom = findViewById(R.id.screenCustom)
        screenBag = findViewById(R.id.screenBag)
        screenBrand = findViewById(R.id.screenBrand)

        tvTopBrand = findViewById(R.id.tvTopBrand)
        tvTopTagline = findViewById(R.id.tvTopTagline)
        tvTopBagBtn = findViewById(R.id.tvTopBagBtn)
        btnTopUpdatePill = findViewById(R.id.btnTopUpdatePill)

        ivHeroBanner = findViewById(R.id.ivHeroBanner)
        tvHeroTitle = findViewById(R.id.tvHeroTitle)
        tvHeroSubtitle = findViewById(R.id.tvHeroSubtitle)
        tvHomeCatalogCount = findViewById(R.id.tvHomeCatalogCount)
        etSearch = findViewById(R.id.etSearch)
        moodChipsContainer = findViewById(R.id.moodChipsContainer)
        pbLoading = findViewById(R.id.pbLoading)
        rvPerfumes = findViewById(R.id.rvPerfumes)
        tvEmptyCatalog = findViewById(R.id.tvEmptyCatalog)

        tvEmptyBag = findViewById(R.id.tvEmptyBag)
        rvCart = findViewById(R.id.rvCart)
        checkoutSection = findViewById(R.id.checkoutSection)
        tvCartSubtotal = findViewById(R.id.tvCartSubtotal)

        ivPackagingBanner = findViewById(R.id.ivPackagingBanner)
        tvPackagingTitle = findViewById(R.id.tvPackagingTitle)
        tvPackagingDesc = findViewById(R.id.tvPackagingDesc)
        tvAppVersionInfo = findViewById(R.id.tvAppVersionInfo)
    }

    private fun setupLists() {
        perfumeAdapter = PerfumeAdapter(
            currency = { siteSettings?.currency ?: "ج.م" },
            onAddClick = { perfume, size -> addToCart(perfume, size, 1) },
            onDetailsClick = { perfume, size -> showPerfumeBottomSheet(perfume, size) }
        )
        rvPerfumes.layoutManager = LinearLayoutManager(this)
        rvPerfumes.adapter = perfumeAdapter

        cartAdapter = CartAdapter(
            currency = { siteSettings?.currency ?: "ج.م" },
            onQtyDelta = { item, delta ->
                item.qty += delta
                if (item.qty <= 0) cart.remove(item)
                refreshCartUI()
            },
            onRemove = { item ->
                cart.remove(item)
                refreshCartUI()
            }
        )
        rvCart.layoutManager = LinearLayoutManager(this)
        rvCart.adapter = cartAdapter

        etSearch.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, start: Int, count: Int, after: Int) {}
            override fun onTextChanged(s: CharSequence?, start: Int, before: Int, count: Int) {
                searchQuery = s?.toString() ?: ""
                applyCatalogFilter()
            }
            override fun afterTextChanged(s: Editable?) {}
        })
    }

    private fun setupNavigation() {
        tvTopBagBtn.setOnClickListener { bottomNav.selectedItemId = R.id.nav_bag }
        btnTopUpdatePill.setOnClickListener { latestRelease?.let { showUpdateDialog(it) } }

        findViewById<View>(R.id.cardGoCatalog).setOnClickListener { bottomNav.selectedItemId = R.id.nav_store }
        findViewById<View>(R.id.btnHomeExploreCta).setOnClickListener { bottomNav.selectedItemId = R.id.nav_store }
        findViewById<View>(R.id.cardGoCustom).setOnClickListener { bottomNav.selectedItemId = R.id.nav_custom }
        findViewById<View>(R.id.cardGoTrack).setOnClickListener { bottomNav.selectedItemId = R.id.nav_brand }

        bottomNav.setOnItemSelectedListener { item ->
            screenHome.visibility = View.GONE
            screenStore.visibility = View.GONE
            screenCustom.visibility = View.GONE
            screenBag.visibility = View.GONE
            screenBrand.visibility = View.GONE

            when (item.itemId) {
                R.id.nav_home -> screenHome.visibility = View.VISIBLE
                R.id.nav_store -> screenStore.visibility = View.VISIBLE
                R.id.nav_custom -> screenCustom.visibility = View.VISIBLE
                R.id.nav_bag -> {
                    refreshCartUI()
                    screenBag.visibility = View.VISIBLE
                }
                R.id.nav_brand -> screenBrand.visibility = View.VISIBLE
            }
            true
        }
    }

    private fun loadStorefrontData() {
        pbLoading.visibility = View.VISIBLE
        thread {
            try {
                val (settings, perfumes) = ApiClient.fetchStorefront()
                runOnUiThread {
                    siteSettings = settings
                    allPerfumes = perfumes
                    pbLoading.visibility = View.GONE
                    bindSettingsUI(settings, perfumes.size)
                    renderMoodChips(listOf("الكل") + settings.moods)
                    applyCatalogFilter()
                    hideSplash()
                }
            } catch (_: Exception) {
                runOnUiThread {
                    pbLoading.visibility = View.GONE
                    hideSplash()
                    Toast.makeText(this, "تعذر الاتصال بالمتجر، تأكد من الإنترنت", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    private fun hideSplash() {
        if (splashOverlay.visibility == View.VISIBLE) {
            splashOverlay.postDelayed({
                splashOverlay.animate().alpha(0f).setDuration(350).withEndAction {
                    splashOverlay.visibility = View.GONE
                }.start()
            }, 600)
        }
    }

    private fun bindSettingsUI(s: SiteSettings, count: Int) {
        tvTopBrand.text = s.brandName
        tvTopTagline.text = "${s.brandTagline} • عطور نيش أصلية"
        tvHomeCatalogCount.text = "$count عطور • أحجام 30 مل و 50 مل"
        tvHeroTitle.text = "${s.heroTitle} ${s.heroHighlight}".trim()
        tvHeroSubtitle.text = s.heroSubtitle
        Glide.with(this)
            .load(s.heroImageUrl)
            .diskCacheStrategy(DiskCacheStrategy.ALL)
            .placeholder(R.drawable.royal_crest)
            .error(R.drawable.royal_crest)
            .centerCrop()
            .into(ivHeroBanner)

        tvPackagingTitle.text = s.packagingTitle
        tvPackagingDesc.text = s.packagingDescription
        Glide.with(this)
            .load(s.packagingImageUrl)
            .placeholder(R.drawable.velvet_edition)
            .error(R.drawable.velvet_edition)
            .centerCrop()
            .into(ivPackagingBanner)
    }

    private fun renderMoodChips(moods: List<String>) {
        moodChipsContainer.removeAllViews()
        moods.forEach { mood ->
            val tv = TextView(this).apply {
                text = if (mood == "الكل") "كل الأمزجة" else "مزاج $mood"
                textSize = 12f
                setPadding(36, 20, 36, 20)
                val lp = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                )
                lp.marginEnd = 16
                layoutParams = lp
                val selected = activeMood == mood
                if (selected) {
                    setBackgroundResource(R.drawable.bg_pill_gold)
                    setTextColor(ContextCompat.getColor(context, R.color.white))
                } else {
                    setBackgroundResource(R.drawable.bg_size_unselected)
                    setTextColor(ContextCompat.getColor(context, R.color.gold_light))
                }
                setOnClickListener {
                    activeMood = mood
                    renderMoodChips(moods)
                    applyCatalogFilter()
                }
            }
            moodChipsContainer.addView(tv)
        }
    }

    private fun applyCatalogFilter() {
        val q = searchQuery.trim().lowercase()
        val filtered = allPerfumes.filter { p ->
            val moodOk = activeMood == "الكل" || p.mood == activeMood
            val searchOk = q.isEmpty() ||
                p.name.lowercase().contains(q) ||
                p.englishName.lowercase().contains(q) ||
                p.topNote.lowercase().contains(q) ||
                p.heartNote.lowercase().contains(q) ||
                p.baseNote.lowercase().contains(q)
            moodOk && searchOk
        }
        perfumeAdapter.submitList(filtered)
        tvEmptyCatalog.visibility = if (filtered.isEmpty()) View.VISIBLE else View.GONE
    }

    private fun showPerfumeBottomSheet(p: Perfume, initialSize: String) {
        val sheet = BottomSheetDialog(this)
        val view = LayoutInflater.from(this).inflate(R.layout.dialog_perfume_detail, null)
        sheet.setContentView(view)

        val ivImg: ImageView = view.findViewById(R.id.ivDetailImg)
        val tvCat: TextView = view.findViewById(R.id.tvDetailCategory)
        val tvName: TextView = view.findViewById(R.id.tvDetailName)
        val tvDesc: TextView = view.findViewById(R.id.tvDetailDesc)
        val tvMeta: TextView = view.findViewById(R.id.tvDetailMeta)
        val tvTop: TextView = view.findViewById(R.id.tvDetailTop)
        val tvHeart: TextView = view.findViewById(R.id.tvDetailHeart)
        val tvBase: TextView = view.findViewById(R.id.tvDetailBase)
        val btn30: TextView = view.findViewById(R.id.btnDetail30)
        val btn50: TextView = view.findViewById(R.id.btnDetail50)
        val btnAdd: TextView = view.findViewById(R.id.btnDetailAdd)

        val cur = siteSettings?.currency ?: "ج.م"
        var chosenSize = initialSize

        Glide.with(this)
            .load(p.imageUrl)
            .diskCacheStrategy(DiskCacheStrategy.ALL)
            .placeholder(R.drawable.app_icon)
            .error(R.drawable.royal_crest)
            .centerCrop()
            .into(ivImg)
        tvCat.text = "${p.category} • ${p.mood}"
        tvName.text = p.name
        tvDesc.text = p.description
        tvMeta.text = "${p.concentration} • الثبات: ${p.longevity} • الفوحان: ${p.sillage}"
        tvTop.text = "الافتتاحية: ${p.topNote}"
        tvHeart.text = "قلب العطر: ${p.heartNote}"
        tvBase.text = "القاعدة: ${p.baseNote}"

        btn30.visibility = if (p.available30ml) View.VISIBLE else View.GONE
        btn50.visibility = if (p.available50ml) View.VISIBLE else View.GONE
        btn30.text = "30 مل • ${p.price30ml} $cur"
        btn50.text = "50 مل • ${p.price50ml} $cur"

        fun syncSizeUI() {
            val price = if (chosenSize == "30ml") p.price30ml else p.price50ml
            btnAdd.text = if (p.inStock) "أضف للحقيبة — $price $cur" else "غير متوفر حالياً"
            btnAdd.isEnabled = p.inStock
            if (chosenSize == "30ml") {
                btn30.setBackgroundResource(R.drawable.bg_pill_dark)
                btn30.setTextColor(ContextCompat.getColor(this, R.color.gold_light))
                btn50.setBackgroundResource(R.drawable.bg_size_unselected)
                btn50.setTextColor(ContextCompat.getColor(this, R.color.white))
            } else {
                btn50.setBackgroundResource(R.drawable.bg_pill_dark)
                btn50.setTextColor(ContextCompat.getColor(this, R.color.gold_light))
                btn30.setBackgroundResource(R.drawable.bg_size_unselected)
                btn30.setTextColor(ContextCompat.getColor(this, R.color.white))
            }
        }
        syncSizeUI()

        btn30.setOnClickListener { chosenSize = "30ml"; syncSizeUI() }
        btn50.setOnClickListener { chosenSize = "50ml"; syncSizeUI() }
        btnAdd.setOnClickListener {
            addToCart(p, chosenSize, 1)
            sheet.dismiss()
        }

        sheet.show()
    }

    private fun addToCart(perfume: Perfume, size: String, qty: Int) {
        val existing = cart.find { it.perfume.id == perfume.id && it.size == size }
        if (existing != null) existing.qty += qty else cart.add(CartItem(perfume, size, qty))
        refreshCartUI()
        val label = if (size == "30ml") "30 مل" else "50 مل"
        Toast.makeText(this, "تمت إضافة ${perfume.name} ($label) إلى الحقيبة", Toast.LENGTH_SHORT).show()
    }

    private fun refreshCartUI() {
        val totalQty = cart.sumOf { it.qty }
        val subtotal = cart.sumOf { it.unitPrice * it.qty }
        val cur = siteSettings?.currency ?: "ج.م"

        tvTopBagBtn.text = "الحقيبة ($totalQty)"
        tvCartSubtotal.text = "$subtotal $cur"
        cartAdapter.submitList(cart.toList())

        val empty = cart.isEmpty()
        tvEmptyBag.visibility = if (empty) View.VISIBLE else View.GONE
        checkoutSection.visibility = if (empty) View.GONE else View.VISIBLE
    }

    private fun setupCustomScentForm() {
        val etName: EditText = findViewById(R.id.etCustomScentName)
        val etBrand: EditText = findViewById(R.id.etCustomBrand)
        val etNotes: EditText = findViewById(R.id.etCustomNotes)
        val rb30: RadioButton = findViewById(R.id.rbSize30)
        val rbBoth: RadioButton = findViewById(R.id.rbSizeBoth)
        val etCustName: EditText = findViewById(R.id.etCustomCustomerName)
        val etPhone: EditText = findViewById(R.id.etCustomPhone)
        val etCity: EditText = findViewById(R.id.etCustomCity)
        val cbGift: CheckBox = findViewById(R.id.cbCustomGift)
        val btnSubmit: TextView = findViewById(R.id.btnSubmitCustomScent)

        btnSubmit.setOnClickListener {
            val scentName = etName.text.toString().trim()
            val custName = etCustName.text.toString().trim()
            val phone = etPhone.text.toString().trim()
            val city = etCity.text.toString().trim().ifEmpty { "القاهرة" }

            if (scentName.isEmpty() || custName.isEmpty() || phone.isEmpty()) {
                Toast.makeText(this, "يرجى إدخال اسم العطر واسمك ورقم الواتساب", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }

            val size = when {
                rb30.isChecked -> "30ml"
                rbBoth.isChecked -> "both"
                else -> "50ml"
            }

            btnSubmit.isEnabled = false
            btnSubmit.text = "جاري الإرسال..."

            thread {
                try {
                    val reqCode = ApiClient.submitCustomScentRequest(
                        scentName = scentName,
                        inspirationBrand = etBrand.text.toString().trim(),
                        scentNotes = etNotes.text.toString().trim(),
                        preferredSize = size,
                        giftBoxRequested = cbGift.isChecked,
                        customerName = custName,
                        customerPhone = phone,
                        customerCity = city
                    )

                    runOnUiThread {
                        btnSubmit.isEnabled = true
                        btnSubmit.text = "إرسال طلب العطر الخاص"
                        etName.text.clear()
                        etBrand.text.clear()
                        etNotes.text.clear()

                        AlertDialog.Builder(this)
                            .setTitle("تم استلام طلبك بنجاح ($reqCode)")
                            .setMessage("وصل طلبك إلى إدارة MOOD | PARFUMS وسنتواصل معك عبر واتساب فور تجهيز التركيبة الخاصة بك.")
                            .setPositiveButton("فتح واتساب للمتابعة") { _, _ ->
                                val wa = (siteSettings?.whatsappNumber ?: "201000000000").filter { it.isDigit() }
                                openWhatsApp(wa, "مرحباً، أرسلت طلب عطر خاص ($reqCode): $scentName")
                            }
                            .setNegativeButton("تم", null)
                            .show()
                    }
                } catch (e: Exception) {
                    runOnUiThread {
                        btnSubmit.isEnabled = true
                        btnSubmit.text = "إرسال طلب العطر الخاص"
                        Toast.makeText(this, e.message ?: "تعذر إرسال الطلب", Toast.LENGTH_LONG).show()
                    }
                }
            }
        }
    }

    private fun setupCheckoutForm() {
        val cbGift: CheckBox = findViewById(R.id.cbBagGiftBox)
        val etGiftNote: EditText = findViewById(R.id.etBagGiftNote)
        val etName: EditText = findViewById(R.id.etOrderName)
        val etPhone: EditText = findViewById(R.id.etOrderPhone)
        val etCity: EditText = findViewById(R.id.etOrderCity)
        val etAddress: EditText = findViewById(R.id.etOrderAddress)
        val btnCheckout: TextView = findViewById(R.id.btnCheckoutWhatsapp)

        cbGift.setOnCheckedChangeListener { _, checked ->
            etGiftNote.visibility = if (checked) View.VISIBLE else View.GONE
        }

        btnCheckout.setOnClickListener {
            if (cart.isEmpty()) return@setOnClickListener
            val name = etName.text.toString().trim()
            val phone = etPhone.text.toString().trim()
            val city = etCity.text.toString().trim().ifEmpty { "القاهرة" }
            val address = etAddress.text.toString().trim()

            if (name.isEmpty() || phone.isEmpty()) {
                Toast.makeText(this, "يرجى إدخال الاسم ورقم الهاتف", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }

            btnCheckout.isEnabled = false
            btnCheckout.text = "جاري تسجيل الطلب..."
            val snapshot = cart.toList()
            val cur = siteSettings?.currency ?: "ج.م"
            val subtotal = snapshot.sumOf { it.unitPrice * it.qty }
            val giftRequested = cbGift.isChecked
            val giftNote = etGiftNote.text.toString().trim()

            thread {
                try {
                    val orderCode = ApiClient.submitOrder(
                        customerName = name,
                        customerPhone = phone,
                        customerCity = city,
                        customerAddress = address,
                        giftBoxRequested = giftRequested,
                        giftNote = giftNote,
                        items = snapshot
                    )

                    runOnUiThread {
                        btnCheckout.isEnabled = true
                        btnCheckout.text = "تأكيد الطلب وإرسال عبر واتساب"
                        cart.clear()
                        refreshCartUI()

                        val lines = mutableListOf(
                            siteSettings?.whatsappGreeting ?: "مرحباً MOOD | PARFUMS، أرغب في تأكيد طلبي:",
                            "رقم الطلب: *$orderCode*",
                            ""
                        )
                        snapshot.forEachIndexed { idx, item ->
                            lines.add("${idx + 1}. ${item.perfume.name} (${item.sizeLabel}) × ${item.qty} = ${item.unitPrice * item.qty} $cur")
                        }
                        lines.add("")
                        lines.add("الإجمالي: $subtotal $cur")
                        if (giftRequested) lines.add("🎁 تغليف بالصندوق المخملي الفاخر")
                        if (giftNote.isNotEmpty()) lines.add("💌 ملاحظة الإهداء: $giftNote")
                        lines.add("")
                        lines.add("الاسم: $name")
                        lines.add("الهاتف: $phone")
                        lines.add("المحافظة: $city")
                        if (address.isNotEmpty()) lines.add("العنوان: $address")

                        val wa = (siteSettings?.whatsappNumber ?: "201000000000").filter { it.isDigit() }
                        openWhatsApp(wa, lines.joinToString("\n"))

                        AlertDialog.Builder(this)
                            .setTitle("تم تسجيل طلبك ($orderCode)")
                            .setMessage("شكراً لثقتك في MOOD | PARFUMS. يمكنك متابعة طلبك في أي وقت من تبويب (تتبع والدار).")
                            .setPositiveButton("حسناً", null)
                            .show()
                    }
                } catch (e: Exception) {
                    runOnUiThread {
                        btnCheckout.isEnabled = true
                        btnCheckout.text = "تأكيد الطلب وإرسال عبر واتساب"
                        Toast.makeText(this, e.message ?: "تعذر تسجيل الطلب", Toast.LENGTH_LONG).show()
                    }
                }
            }
        }
    }

    private fun setupBrandAndTrackScreen() {
        tvAppVersionInfo.text = "إصدار التطبيق الحالي: v${BuildConfig.VERSION_NAME} (Build ${BuildConfig.VERSION_CODE})"
        findViewById<TextView>(R.id.btnDirectWhatsapp).setOnClickListener {
            val wa = (siteSettings?.whatsappNumber ?: "201000000000").filter { it.isDigit() }
            openWhatsApp(wa, "مرحباً MOOD | PARFUMS، أرغب في الاستفسار.")
        }
        findViewById<TextView>(R.id.btnCheckUpdate).setOnClickListener {
            checkForUpdates(manualCheck = true)
        }

        val etTrack: EditText = findViewById(R.id.etTrackCode)
        val btnTrack: TextView = findViewById(R.id.btnTrackNow)
        val tvResult: TextView = findViewById(R.id.tvTrackResult)

        btnTrack.setOnClickListener {
            val code = etTrack.text.toString().trim()
            if (code.isEmpty()) {
                Toast.makeText(this, "أدخل كود الطلب أولاً", Toast.LENGTH_SHORT).show()
                return@setOnClickListener
            }
            btnTrack.isEnabled = false
            btnTrack.text = "جاري البحث..."
            tvResult.visibility = View.GONE

            thread {
                try {
                    val info = ApiClient.trackByCode(code)
                    runOnUiThread {
                        btnTrack.isEnabled = true
                        btnTrack.text = "فحص حالة الطلب"
                        tvResult.text = info
                        tvResult.visibility = View.VISIBLE
                    }
                } catch (e: Exception) {
                    runOnUiThread {
                        btnTrack.isEnabled = true
                        btnTrack.text = "فحص حالة الطلب"
                        tvResult.text = e.message ?: "لم يتم العثور على طلب بهذا الكود"
                        tvResult.visibility = View.VISIBLE
                    }
                }
            }
        }
    }

    private fun openWhatsApp(phoneDigits: String, message: String) {
        val num = phoneDigits.ifEmpty { "201000000000" }
        val url = "https://wa.me/$num?text=${Uri.encode(message)}"
        startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
    }

    private fun checkForUpdates(manualCheck: Boolean) {
        thread {
            try {
                val release = ApiClient.fetchReleaseInfo() ?: return@thread
                runOnUiThread {
                    latestRelease = release
                    if ((release.hasUpdate || release.forceBanner) && release.apkUrl.isNotEmpty()) {
                        btnTopUpdatePill.visibility = View.VISIBLE
                        showUpdateDialog(release)
                    } else if (manualCheck) {
                        Toast.makeText(
                            this,
                            "لديك أحدث إصدار من تطبيق MOOD (v${BuildConfig.VERSION_NAME})",
                            Toast.LENGTH_SHORT
                        ).show()
                    }
                }
            } catch (_: Exception) {
                if (manualCheck) {
                    runOnUiThread {
                        Toast.makeText(this, "تعذر فحص التحديثات الآن", Toast.LENGTH_SHORT).show()
                    }
                }
            }
        }
    }

    private fun showUpdateDialog(release: AppReleaseInfo) {
        AlertDialog.Builder(this)
            .setTitle("تحديث جديد متاح (v${release.version})")
            .setMessage(
                if (release.releaseNotes.isNotEmpty()) release.releaseNotes
                else "يتوفر إصدار محدث من تطبيق MOOD | PARFUMS بمزايا وتحسينات."
            )
            .setPositiveButton("تحميل وتثبيت التحديث الآن") { _, _ ->
                startInAppApkDownload(release.apkUrl)
            }
            .setNegativeButton("لاحقاً", null)
            .show()
    }

    private fun startInAppApkDownload(apkUrl: String) {
        val container = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(56, 40, 56, 24)
        }
        val statusText = TextView(this).apply {
            text = "جاري تحميل التحديث من السيرفر..."
            textSize = 14f
        }
        val progressBar = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            isIndeterminate = true
            setPadding(0, 24, 0, 0)
        }
        container.addView(statusText)
        container.addView(progressBar)

        val dialog = AlertDialog.Builder(this)
            .setTitle("تحديث MOOD | PARFUMS")
            .setView(container)
            .setCancelable(false)
            .create()
        dialog.show()

        thread {
            try {
                var targetUrl = apkUrl
                var conn: HttpURLConnection
                var redirects = 0
                while (true) {
                    conn = URL(targetUrl).openConnection() as HttpURLConnection
                    conn.instanceFollowRedirects = false
                    conn.connectTimeout = 15000
                    conn.readTimeout = 30000
                    val code = conn.responseCode
                    if (code in 300..399) {
                        val loc = conn.getHeaderField("Location") ?: break
                        targetUrl = URL(URL(targetUrl), loc).toString()
                        conn.disconnect()
                        redirects++
                        if (redirects > 6) break
                    } else {
                        break
                    }
                }

                val totalBytes = conn.contentLengthLong
                val updatesDir = File(cacheDir, "updates").apply { mkdirs() }
                val outFile = File(updatesDir, "MOOD-ORIGINAL-update.apk")

                conn.inputStream.use { input ->
                    FileOutputStream(outFile).use { output ->
                        val buffer = ByteArray(16 * 1024)
                        var downloaded = 0L
                        var read: Int
                        while (input.read(buffer).also { read = it } != -1) {
                            output.write(buffer, 0, read)
                            downloaded += read
                            if (totalBytes > 0) {
                                val pct = ((downloaded * 100) / totalBytes).toInt()
                                runOnUiThread {
                                    progressBar.isIndeterminate = false
                                    progressBar.max = 100
                                    progressBar.progress = pct
                                    statusText.text = "جاري التحميل... $pct%"
                                }
                            }
                        }
                    }
                }
                conn.disconnect()

                runOnUiThread {
                    dialog.dismiss()
                    installDownloadedApk(outFile)
                }
            } catch (_: Exception) {
                runOnUiThread {
                    dialog.dismiss()
                    Toast.makeText(this, "تعذر التحميل المباشر، جاري الفتح في المتصفح...", Toast.LENGTH_SHORT).show()
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(apkUrl)))
                }
            }
        }
    }

    private fun installDownloadedApk(apkFile: File) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !packageManager.canRequestPackageInstalls()) {
            pendingApkFile = apkFile
            AlertDialog.Builder(this)
                .setTitle("السماح بتثبيت التحديث")
                .setMessage("يرجى تفعيل خيار السماح بتثبيت التطبيقات من هذا المصدر لإتمام التحديث مباشرة.")
                .setPositiveButton("فتح الإعدادات") { _, _ ->
                    val intent = Intent(
                        Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                        Uri.parse("package:$packageName")
                    )
                    startActivity(intent)
                }
                .setNegativeButton("إلغاء", null)
                .show()
            return
        }
        launchPackageInstaller(apkFile)
    }

    private fun launchPackageInstaller(apkFile: File) {
        val apkUri = FileProvider.getUriForFile(this, "$packageName.fileprovider", apkFile)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(apkUri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        startActivity(intent)
    }
}
