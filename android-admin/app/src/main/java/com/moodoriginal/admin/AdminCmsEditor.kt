package com.moodoriginal.admin

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.net.Uri
import android.text.Editable
import android.text.InputType
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.widget.CheckBox
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.core.content.ContextCompat
import org.json.JSONArray
import org.json.JSONObject
import kotlin.concurrent.thread

class AdminCmsEditor(
    private val context: Context,
    private val chipsContainer: LinearLayout,
    private val formContainer: LinearLayout,
    private val onSettingsSaved: (JSONObject) -> Unit
) {

    private var draft: JSONObject = JSONObject()
    private var activeSection: String = "brand"

    private val sections = listOf(
        "brand" to "الهوية والواتساب والفوتر",
        "hero" to "الواجهة الرئيسية والدخول",
        "custom" to "طلب عطر خاص",
        "app" to "التطبيق والتحديثات",
        "packaging" to "التغليف المخملي والمعايير",
        "filters" to "الأمزجة والفئات والمعرض",
        "reviews" to "آراء العملاء والأسئلة",
        "theme" to "الألوان والأمان"
    )

    fun bind(settings: JSONObject) {
        draft = JSONObject(settings.toString())
        renderSectionChips()
        renderActiveSection()
    }

    fun getDraft(): JSONObject = draft

    private fun renderSectionChips() {
        chipsContainer.removeAllViews()
        sections.forEach { (key, label) ->
            val tv = TextView(context).apply {
                text = label
                textSize = 12f
                setPadding(34, 18, 34, 18)
                val lp = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                )
                lp.marginEnd = 14
                layoutParams = lp
                if (activeSection == key) {
                    setBackgroundResource(R.drawable.bg_pill_gold)
                    setTextColor(ContextCompat.getColor(context, R.color.white))
                } else {
                    setBackgroundResource(R.drawable.bg_size_unselected)
                    setTextColor(ContextCompat.getColor(context, R.color.gold_light))
                }
                setOnClickListener {
                    activeSection = key
                    renderSectionChips()
                    renderActiveSection()
                }
            }
            chipsContainer.addView(tv)
        }
    }

    private fun renderActiveSection() {
        formContainer.removeAllViews()
        when (activeSection) {
            "brand" -> buildBrandSection()
            "hero" -> buildHeroSection()
            "custom" -> buildCustomRequestSection()
            "app" -> buildAppUpdatesSection()
            "packaging" -> buildPackagingAndStorySection()
            "filters" -> buildFiltersSection()
            "reviews" -> buildReviewsAndFaqSection()
            "theme" -> buildThemeAndSecuritySection()
        }
    }

    private fun buildBrandSection() {
        addSectionTitle("بيانات العلامة التجارية والتواصل")
        addTextField("اسم العلامة (إنجليزي / رئيسي)", "brandName")
        addTextField("الاسم بالعربية", "brandArabic")
        addTextField("الشعار المختصر (Tagline)", "brandTagline")
        addTextField("العملة", "currency")
        addTextField("رقم الواتساب للطلبات (بالكود الدولي مثل 2010...)", "whatsappNumber", InputType.TYPE_CLASS_PHONE)
        addTextField("رقم الهاتف المعروض في الموقع", "contactPhone", InputType.TYPE_CLASS_PHONE)
        addTextField("البريد الإلكتروني", "contactEmail", InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS)
        addTextField("العنوان / نطاق الشحن", "cityAddress")
        addTextField("ملاحظة الشحن في السلة والفوتر", "shippingNote")
        addTextField("نص رسوم التوصيل", "deliveryFeeText")

        addCheckField("إظهار الشريط الإعلاني العلوي", "announcementEnabled")
        addTextField("نص الشريط الإعلاني العلوي", "announcementText", multiline = true)

        addSectionTitle("السوشيال ميديا والفوتر")
        addTextField("رابط Instagram", "instagramUrl", InputType.TYPE_TEXT_VARIATION_URI)
        addTextField("رابط Facebook", "facebookUrl", InputType.TYPE_TEXT_VARIATION_URI)
        addTextField("رابط TikTok", "tiktokUrl", InputType.TYPE_TEXT_VARIATION_URI)
        addTextField("رسالة الترحيب التلقائية في واتساب", "whatsappGreeting", multiline = true)
        addTextField("نبذة الفوتر", "footerAbout", multiline = true)
        addTextField("نص حقوق الملكية", "footerCopyright")
    }

    private fun buildHeroSection() {
        addSectionTitle("الواجهة الرئيسية (Hero Section)")
        addTextField("الشارة العلوية (Badge)", "heroBadge")
        addTextField("العنوان الرئيسي", "heroTitle")
        addTextField("الكلمة الذهبية المميزة", "heroHighlight")
        addTextField("النص التوضيحي تحت العنوان", "heroSubtitle", multiline = true)
        addTextField("نص الزر الأساسي", "heroPrimaryCta")
        addTextField("نص الزر الثانوي (واتساب)", "heroSecondaryCta")

        addSectionTitle("بطاقة العرض في الـ Hero")
        addTextField("عنوان البطاقة", "heroCardTitle")
        addTextField("وصف البطاقة", "heroCardSubtitle")
        addTextField("شارة البطاقة", "heroCardBadge")
        addImagePickerField("صورة الواجهة الرئيسية (Hero)", "heroImageUrl")

        addSectionTitle("شاشة الدخول الفخمة (Splash)")
        addCheckField("تفعيل شاشة الدخول الفخمة عند فتح الموقع", "splashEnabled")
        addTextField("النص الترحيبي في شاشة الدخول", "splashSubtitle")
    }

    private fun buildCustomRequestSection() {
        addSectionTitle("قسم طلب عطر خاص (روائح غير معروضة)")
        addCheckField("تفعيل قسم اطلب عطرك الخاص في المتجر", "customRequestEnabled")
        addTextField("الشارة العلوية", "customRequestBadge")
        addTextField("عنوان القسم", "customRequestTitle")
        addTextField("الوصف التوضيحي", "customRequestSubtitle", multiline = true)
        addTextField("نص زر الإرسال", "customRequestCta")
    }

    private fun buildAppUpdatesSection() {
        addSectionTitle("إعدادات تطبيق الأندرويد والتحديثات المباشرة")
        addCheckField("إظهار زر تحميل تطبيق الأندرويد في الموقع", "appEnabled")

        addButton("إعلان تحديث جديد (+1 Build وتفعيل إشعار التحديث)", R.drawable.bg_pill_gold) {
            val curBuild = draft.optInt("appBuildNumber", 4)
            draft.put("appBuildNumber", curBuild + 1)
            draft.put("appForceUpdateBanner", true)
            renderActiveSection()
            Toast.makeText(context, "تم رفع Build إلى ${curBuild + 1} — اضغط حفظ التعديلات للنشر", Toast.LENGTH_SHORT).show()
        }

        addTextField("اسم التطبيق", "appName")
        addTextField("رقم الإصدار (Version)", "appVersion")
        addIntField("رقم البناء (Build Number)", "appBuildNumber")
        addTextField("رابط تحميل APK المباشر", "appApkUrl", InputType.TYPE_TEXT_VARIATION_URI)
        addTextField("ملاحظات التحديث (تظهر للمستخدم)", "appReleaseNotes", multiline = true)
        addCheckField("إظهار شريط تحديث جديد لكل المستخدمين", "appForceUpdateBanner")
        addImagePickerField("أيقونة التطبيق", "appIconUrl")
    }

    private fun buildPackagingAndStorySection() {
        addSectionTitle("قسم التغليف المخملي (VELVET EDITION)")
        addCheckField("تفعيل قسم التغليف المخملي", "packagingEnabled")
        addTextField("الشارة", "packagingBadge")
        addTextField("العنوان", "packagingTitle")
        addTextField("الوصف", "packagingDescription", multiline = true)
        addTextField("نص زر الدعوة", "packagingCta")
        addImagePickerField("صورة الصندوق المخملي", "packagingImageUrl")

        addStringArrayEditor("نقاط مميزات التغليف المخملي", "packagingBullets", "أضف نقطة ميزة جديدة...")

        addSectionTitle("قسم معايير MOOD")
        addTextField("العنوان المصغر", "storyEyebrow")
        addTextField("عنوان المعايير", "storyTitle")
        addTextField("وصف المعايير", "storySubtitle", multiline = true)

        addPillarsEditor()
        addTrustItemsEditor()
    }

    private fun buildFiltersSection() {
        addSectionTitle("عناوين المعرض والتشكيلة")
        addTextField("العنوان المصغر للمعرض", "collectionEyebrow")
        addTextField("عنوان المعرض", "collectionTitle")
        addTextField("وصف المعرض", "collectionSubtitle", multiline = true)

        addStringArrayEditor("قائمة الأمزجة (Moods)", "moods", "أضف مزاجاً جديداً...")
        addStringArrayEditor("قائمة الفئات (Categories)", "categories", "أضف فئة جديدة...")
    }

    private fun buildReviewsAndFaqSection() {
        addSectionTitle("قسم آراء العملاء")
        addCheckField("إظهار قسم آراء العملاء", "testimonialsEnabled")
        addTextField("عنوان قسم الآراء", "testimonialsTitle")
        addTextField("الوصف الفرعي للآراء", "testimonialsSubtitle")
        addTestimonialsEditor()

        addSectionTitle("قسم الأسئلة الشائعة (FAQ)")
        addCheckField("إظهار قسم الأسئلة الشائعة", "faqEnabled")
        addTextField("عنوان الأسئلة الشائعة", "faqTitle")
        addTextField("الوصف الفرعي للأسئلة", "faqSubtitle")
        addFaqEditor()
    }

    private fun buildThemeAndSecuritySection() {
        addSectionTitle("ألوان الموقع ومظهره")
        addTextField("اللون الأساسي الداكن (Hex)", "primaryColor")
        addTextField("اللون الذهبي المميز (Hex)", "accentColor")
        addTextField("لون المخمل الملكي (Hex)", "velvetColor")
        addCheckField("تفعيل خيار الصندوق المخملي وملاحظة الإهداء في السلة", "enableGiftNote")

        addSectionTitle("أمان لوحة التحكم وتغيير كلمة المرور")
        val card = makeCard()
        val etCur = makeEditText("", "كلمة المرور الحالية", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD)
        val etNew = makeEditText("", "كلمة المرور الجديدة (6 أحرف على الأقل)", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_PASSWORD)
        card.addView(etCur)
        card.addView(spacer(10))
        card.addView(etNew)
        card.addView(spacer(12))

        val btnPwd = makePill("تحديث كلمة مرور الإدارة", R.drawable.bg_pill_dark, R.color.gold_light) {
            val curP = etCur.text.toString()
            val newP = etNew.text.toString()
            if (curP.isEmpty() || newP.length < 6) {
                Toast.makeText(context, "تأكد من كلمة المرور الحالية والجديدة (6 أحرف+)", Toast.LENGTH_SHORT).show()
                return@makePill
            }
            thread {
                try {
                    AdminApi.changePassword(curP, newP)
                    (context as? android.app.Activity)?.runOnUiThread {
                        etCur.text.clear()
                        etNew.text.clear()
                        Toast.makeText(context, "تم تحديث كلمة مرور الإدارة بنجاح!", Toast.LENGTH_LONG).show()
                    }
                } catch (e: Exception) {
                    (context as? android.app.Activity)?.runOnUiThread {
                        Toast.makeText(context, e.message ?: "تعذر تغيير كلمة المرور", Toast.LENGTH_LONG).show()
                    }
                }
            }
        }
        card.addView(btnPwd)
        formContainer.addView(card)

        addButton("معاينة الموقع في المتصفح", R.drawable.bg_pill_dark) {
            context.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(BuildConfig.STORE_URL)))
        }
    }

    // ---- Dynamic List Editors ----
    private fun addStringArrayEditor(title: String, key: String, hint: String) {
        addSectionTitle(title)
        val card = makeCard()
        val arr = draft.optJSONArray(key) ?: JSONArray().also { draft.put(key, it) }

        for (i in 0 until arr.length()) {
            val row = LinearLayout(context).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER_VERTICAL
                setPadding(0, 0, 0, 14)
            }
            val et = makeEditText(arr.optString(i), "", InputType.TYPE_CLASS_TEXT)
            et.layoutParams = LinearLayout.LayoutParams(0, dp(44), 1f)
            et.addTextChangedListener(object : TextWatcher {
                override fun beforeTextChanged(s: CharSequence?, st: Int, c: Int, a: Int) {}
                override fun onTextChanged(s: CharSequence?, st: Int, b: Int, c: Int) {
                    arr.put(i, s?.toString() ?: "")
                }
                override fun afterTextChanged(s: Editable?) {}
            })
            val del = TextView(context).apply {
                text = "حذف"
                setTextColor(Color.parseColor("#F87171"))
                textSize = 12f
                setPadding(20, 10, 10, 10)
                setOnClickListener {
                    val next = JSONArray()
                    for (j in 0 until arr.length()) if (j != i) next.put(arr.get(j))
                    draft.put(key, next)
                    renderActiveSection()
                }
            }
            row.addView(et)
            row.addView(del)
            card.addView(row)
        }

        val addRow = LinearLayout(context).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val etNew = makeEditText("", hint, InputType.TYPE_CLASS_TEXT)
        etNew.layoutParams = LinearLayout.LayoutParams(0, dp(44), 1f)
        val btnAdd = TextView(context).apply {
            text = "+ إضافة"
            setBackgroundResource(R.drawable.bg_pill_gold)
            setTextColor(Color.WHITE)
            textSize = 12f
            setPadding(28, 18, 28, 18)
            val lp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT)
            lp.marginStart = 12
            layoutParams = lp
            setOnClickListener {
                val v = etNew.text.toString().trim()
                if (v.isNotEmpty()) {
                    arr.put(v)
                    draft.put(key, arr)
                    renderActiveSection()
                }
            }
        }
        addRow.addView(etNew)
        addRow.addView(btnAdd)
        card.addView(addRow)
        formContainer.addView(card)
    }

    private fun addPillarsEditor() {
        addSectionTitle("ركائز معايير MOOD (٣ بطاقات)")
        val arr = draft.optJSONArray("storyPillars") ?: JSONArray()
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            val card = makeCard()
            card.addView(makeLabel("الركيزة ${obj.optString("number")}"))
            val etTitle = makeEditText(obj.optString("title"), "العنوان", InputType.TYPE_CLASS_TEXT)
            val etDesc = makeEditText(obj.optString("description"), "الوصف", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE, true)
            etTitle.addTextChangedListener(simpleWatcher { obj.put("title", it) })
            etDesc.addTextChangedListener(simpleWatcher { obj.put("description", it) })
            card.addView(etTitle)
            card.addView(spacer(10))
            card.addView(etDesc)
            formContainer.addView(card)
        }
    }

    private fun addTrustItemsEditor() {
        addSectionTitle("بطاقات شريط الثقة أسفل الواجهة")
        val arr = draft.optJSONArray("trustItems") ?: JSONArray()
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            val card = makeCard()
            val etTitle = makeEditText(obj.optString("title"), "العنوان", InputType.TYPE_CLASS_TEXT)
            val etSub = makeEditText(obj.optString("subtitle"), "الوصف", InputType.TYPE_CLASS_TEXT)
            etTitle.addTextChangedListener(simpleWatcher { obj.put("title", it) })
            etSub.addTextChangedListener(simpleWatcher { obj.put("subtitle", it) })
            card.addView(etTitle)
            card.addView(spacer(8))
            card.addView(etSub)
            formContainer.addView(card)
        }
    }

    private fun addTestimonialsEditor() {
        val arr = draft.optJSONArray("testimonials") ?: JSONArray().also { draft.put("testimonials", it) }
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            val card = makeCard()
            val etName = makeEditText(obj.optString("name"), "اسم العميل", InputType.TYPE_CLASS_TEXT)
            val etCity = makeEditText(obj.optString("city"), "المحافظة", InputType.TYPE_CLASS_TEXT)
            val etPerf = makeEditText(obj.optString("perfumeName"), "اسم العطر", InputType.TYPE_CLASS_TEXT)
            val etComment = makeEditText(obj.optString("comment"), "التعليق", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE, true)

            etName.addTextChangedListener(simpleWatcher { obj.put("name", it) })
            etCity.addTextChangedListener(simpleWatcher { obj.put("city", it) })
            etPerf.addTextChangedListener(simpleWatcher { obj.put("perfumeName", it) })
            etComment.addTextChangedListener(simpleWatcher { obj.put("comment", it) })

            card.addView(etName)
            card.addView(spacer(8))
            card.addView(etCity)
            card.addView(spacer(8))
            card.addView(etPerf)
            card.addView(spacer(8))
            card.addView(etComment)
            card.addView(spacer(10))
            card.addView(makePill("حذف هذا الرأي", R.drawable.bg_pill_velvet, R.color.white) {
                val next = JSONArray()
                for (j in 0 until arr.length()) if (j != i) next.put(arr.get(j))
                draft.put("testimonials", next)
                renderActiveSection()
            })
            formContainer.addView(card)
        }

        addButton("+ إضافة رأي عميل جديد", R.drawable.bg_pill_dark) {
            arr.put(
                JSONObject()
                    .put("id", "rev-${System.currentTimeMillis()}")
                    .put("name", "عميل جديد")
                    .put("city", "القاهرة")
                    .put("perfumeName", "MOOD")
                    .put("rating", 5)
                    .put("comment", "تجربة ممتازة وثبات رائع.")
            )
            draft.put("testimonials", arr)
            renderActiveSection()
        }
    }

    private fun addFaqEditor() {
        val arr = draft.optJSONArray("faqs") ?: JSONArray().also { draft.put("faqs", it) }
        for (i in 0 until arr.length()) {
            val obj = arr.optJSONObject(i) ?: continue
            val card = makeCard()
            val etQ = makeEditText(obj.optString("question"), "السؤال", InputType.TYPE_CLASS_TEXT)
            val etA = makeEditText(obj.optString("answer"), "الإجابة", InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE, true)
            etQ.addTextChangedListener(simpleWatcher { obj.put("question", it) })
            etA.addTextChangedListener(simpleWatcher { obj.put("answer", it) })
            card.addView(etQ)
            card.addView(spacer(8))
            card.addView(etA)
            card.addView(spacer(10))
            card.addView(makePill("حذف السؤال", R.drawable.bg_pill_velvet, R.color.white) {
                val next = JSONArray()
                for (j in 0 until arr.length()) if (j != i) next.put(arr.get(j))
                draft.put("faqs", next)
                renderActiveSection()
            })
            formContainer.addView(card)
        }

        addButton("+ إضافة سؤال شائع جديد", R.drawable.bg_pill_dark) {
            arr.put(
                JSONObject()
                    .put("id", "faq-${System.currentTimeMillis()}")
                    .put("question", "سؤال جديد؟")
                    .put("answer", "الإجابة هنا.")
            )
            draft.put("faqs", arr)
            renderActiveSection()
        }
    }

    // ---- Field Helpers ----
    private fun addSectionTitle(text: String) {
        val tv = TextView(context).apply {
            this.text = text
            setTextColor(ContextCompat.getColor(context, R.color.gold_light))
            textSize = 14f
            setPadding(4, 24, 4, 10)
            setTypeface(typeface, android.graphics.Typeface.BOLD)
        }
        formContainer.addView(tv)
    }

    private fun addTextField(
        label: String,
        key: String,
        inputType: Int = InputType.TYPE_CLASS_TEXT,
        multiline: Boolean = false
    ) {
        val wrap = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, 0, 0, 14)
        }
        wrap.addView(makeLabel(label))
        val et = makeEditText(
            draft.optString(key, ""),
            "",
            if (multiline) InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE else inputType,
            multiline
        )
        et.addTextChangedListener(simpleWatcher { draft.put(key, it) })
        wrap.addView(et)
        formContainer.addView(wrap)
    }

    private fun addIntField(label: String, key: String) {
        val wrap = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(0, 0, 0, 14)
        }
        wrap.addView(makeLabel(label))
        val et = makeEditText(draft.optInt(key, 1).toString(), "", InputType.TYPE_CLASS_NUMBER)
        et.addTextChangedListener(simpleWatcher { draft.put(key, it.toIntOrNull() ?: 1) })
        wrap.addView(et)
        formContainer.addView(wrap)
    }

    private fun addCheckField(label: String, key: String) {
        val cb = CheckBox(context).apply {
            text = label
            isChecked = draft.optBoolean(key, false)
            setTextColor(Color.WHITE)
            textSize = 13f
            setPadding(8, 12, 8, 16)
            setOnCheckedChangeListener { _, checked -> draft.put(key, checked) }
        }
        formContainer.addView(cb)
    }

    private fun addImagePickerField(label: String, key: String) {
        val card = makeCard()
        card.addView(makeLabel(label))
        val et = makeEditText(draft.optString(key, ""), "/images/...", InputType.TYPE_TEXT_VARIATION_URI)
        et.addTextChangedListener(simpleWatcher { draft.put(key, it) })
        card.addView(et)
        card.addView(spacer(10))

        val presets = listOf(
            "أيقونة موود" to "/images/app-icon.png",
            "الأبيض والعود" to "/images/hero-noir.jpg",
            "البوكس المخملي" to "/images/velvet-edition.jpg",
            "روز مخملي" to "/images/perfume-velvet.jpg",
            "عنبر ذهبي" to "/images/perfume-gold.jpg"
        )
        val row = LinearLayout(context).apply { orientation = LinearLayout.HORIZONTAL }
        val scroll = android.widget.HorizontalScrollView(context).apply {
            isHorizontalScrollBarEnabled = false
            addView(row)
        }
        presets.forEach { (title, path) ->
            val chip = TextView(context).apply {
                text = title
                textSize = 11f
                setPadding(24, 12, 24, 12)
                setBackgroundResource(R.drawable.bg_pill_dark)
                setTextColor(ContextCompat.getColor(context, R.color.gold_light))
                val lp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT)
                lp.marginEnd = 10
                layoutParams = lp
                setOnClickListener {
                    et.setText(path)
                    draft.put(key, path)
                }
            }
            row.addView(chip)
        }
        card.addView(scroll)
        formContainer.addView(card)
    }

    private fun addButton(label: String, bgRes: Int, onClick: () -> Unit) {
        val btn = makePill(label, bgRes, R.color.white, onClick)
        val lp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lp.setMargins(0, 8, 0, 16)
        btn.layoutParams = lp
        formContainer.addView(btn)
    }

    private fun makeCard(): LinearLayout = LinearLayout(context).apply {
        orientation = LinearLayout.VERTICAL
        setBackgroundResource(R.drawable.bg_card_luxury)
        setPadding(dp(14), dp(14), dp(14), dp(14))
        val lp = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT)
        lp.setMargins(0, 0, 0, dp(12))
        layoutParams = lp
    }

    private fun makeLabel(text: String): TextView = TextView(context).apply {
        this.text = text
        setTextColor(Color.parseColor("#CBD5E1"))
        textSize = 12f
        setPadding(4, 0, 4, 8)
    }

    private fun makeEditText(
        value: String,
        hint: String,
        inputType: Int,
        multiline: Boolean = false
    ): EditText = EditText(context).apply {
        setText(value)
        this.hint = hint
        this.inputType = inputType
        setBackgroundResource(R.drawable.bg_input)
        setTextColor(Color.WHITE)
        setHintTextColor(ContextCompat.getColor(context, R.color.muted))
        textSize = 13f
        setPadding(dp(14), dp(10), dp(14), dp(10))
        if (multiline) minLines = 2
        else layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, dp(46))
    }

    private fun makePill(label: String, bgRes: Int, textColorRes: Int, onClick: () -> Unit): TextView =
        TextView(context).apply {
            text = label
            setBackgroundResource(bgRes)
            setTextColor(ContextCompat.getColor(context, textColorRes))
            gravity = Gravity.CENTER
            textSize = 13f
            setPadding(dp(16), dp(12), dp(16), dp(12))
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            setOnClickListener { onClick() }
        }

    private fun spacer(dpVal: Int): View = View(context).apply {
        layoutParams = LinearLayout.LayoutParams(1, dp(dpVal))
    }

    private fun simpleWatcher(onUpdate: (String) -> Unit) = object : TextWatcher {
        override fun beforeTextChanged(s: CharSequence?, st: Int, c: Int, a: Int) {}
        override fun onTextChanged(s: CharSequence?, st: Int, b: Int, c: Int) {
            onUpdate(s?.toString() ?: "")
        }
        override fun afterTextChanged(s: Editable?) {}
    }

    private fun dp(v: Int): Int = (v * context.resources.displayMetrics.density).toInt()
}
