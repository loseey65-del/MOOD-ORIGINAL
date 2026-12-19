package com.moodoriginal.admin

import android.app.Activity
import android.content.ContentValues
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import android.os.Build
import android.os.Environment
import android.provider.MediaStore
import android.text.Editable
import android.text.TextWatcher
import android.view.Gravity
import android.view.View
import android.widget.EditText
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.core.content.ContextCompat
import com.bumptech.glide.Glide
import com.bumptech.glide.load.engine.DiskCacheStrategy
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

class AdminMediaHelper(
    private val activity: Activity,
    private val launchGallery: (onPicked: (Uri) -> Unit) -> Unit
) {

    fun createImagePickerWidget(
        label: String,
        initialUrl: String,
        onUrlChanged: (String) -> Unit
    ): LinearLayout {
        var currentUrl = initialUrl.trim()

        val card = LinearLayout(activity).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundResource(R.drawable.bg_card_luxury)
            setPadding(dp(14), dp(14), dp(14), dp(14))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply { setMargins(0, dp(6), 0, dp(12)) }
        }

        val tvLabel = TextView(activity).apply {
            text = label
            setTextColor(ContextCompat.getColor(activity, R.color.gold_light))
            textSize = 12f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            setPadding(0, 0, 0, dp(8))
        }
        card.addView(tvLabel)

        val ivPreview = ImageView(activity).apply {
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(190)
            ).apply { setMargins(0, 0, 0, dp(10)) }
            setBackgroundResource(R.drawable.bg_hero_dark)
            scaleType = ImageView.ScaleType.CENTER_CROP
        }
        card.addView(ivPreview)

        val tvEmptyImg = TextView(activity).apply {
            text = "لا توجد صورة محددة حالياً"
            setTextColor(ContextCompat.getColor(activity, R.color.muted))
            textSize = 12f
            gravity = Gravity.CENTER
            setPadding(0, dp(14), 0, dp(14))
            setBackgroundResource(R.drawable.bg_input)
        }
        card.addView(tvEmptyImg)

        val etUrl = EditText(activity).apply {
            setText(currentUrl)
            hint = "رابط أو مسار الصورة"
            setBackgroundResource(R.drawable.bg_input)
            setTextColor(ContextCompat.getColor(activity, R.color.white))
            setHintTextColor(ContextCompat.getColor(activity, R.color.muted))
            textSize = 11f
            setPadding(dp(12), dp(8), dp(12), dp(8))
            layoutParams = LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                dp(42)
            ).apply { setMargins(0, dp(8), 0, dp(10)) }
        }

        fun refreshPreview(url: String) {
            currentUrl = url.trim()
            if (currentUrl.isEmpty()) {
                ivPreview.visibility = View.GONE
                tvEmptyImg.visibility = View.VISIBLE
            } else {
                ivPreview.visibility = View.VISIBLE
                tvEmptyImg.visibility = View.GONE
                Glide.with(activity)
                    .load(AdminApi.resolveImageUrl(currentUrl))
                    .diskCacheStrategy(DiskCacheStrategy.ALL)
                    .placeholder(R.drawable.app_icon)
                    .error(R.drawable.royal_crest)
                    .centerCrop()
                    .into(ivPreview)
            }
        }
        refreshPreview(currentUrl)

        etUrl.addTextChangedListener(object : TextWatcher {
            override fun beforeTextChanged(s: CharSequence?, st: Int, c: Int, a: Int) {}
            override fun onTextChanged(s: CharSequence?, st: Int, b: Int, c: Int) {
                val next = s?.toString()?.trim() ?: ""
                if (next != currentUrl) {
                    refreshPreview(next)
                    onUrlChanged(next)
                }
            }
            override fun afterTextChanged(s: Editable?) {}
        })

        // Action Row: Upload from Gallery | Save to Phone | Remove Image
        val actionsRow = LinearLayout(activity).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }

        val btnUpload = makeActionBtn("رفع من المعرض", R.drawable.bg_pill_gold) {
            launchGallery { pickedUri ->
                Toast.makeText(activity, "جاري ضغط ورفع الصورة...", Toast.LENGTH_SHORT).show()
                thread {
                    try {
                        val compressedBytes = compressUriToJpeg(pickedUri)
                        val uploadedUrl = AdminApi.uploadImage(
                            compressedBytes,
                            "mood-${System.currentTimeMillis()}.jpg",
                            "image/jpeg"
                        )
                        activity.runOnUiThread {
                            etUrl.setText(uploadedUrl)
                            refreshPreview(uploadedUrl)
                            onUrlChanged(uploadedUrl)
                            Toast.makeText(activity, "تم رفع الصورة وحفظها بنجاح!", Toast.LENGTH_SHORT).show()
                        }
                    } catch (e: Exception) {
                        activity.runOnUiThread {
                            Toast.makeText(activity, e.message ?: "تعذر رفع الصورة", Toast.LENGTH_LONG).show()
                        }
                    }
                }
            }
        }
        btnUpload.layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1.3f).apply {
            marginEnd = dp(6)
        }

        val btnSave = makeActionBtn("حفظ بالهاتف", R.drawable.bg_pill_dark) {
            if (currentUrl.isEmpty()) {
                Toast.makeText(activity, "لا توجد صورة لحفظها", Toast.LENGTH_SHORT).show()
                return@makeActionBtn
            }
            saveImageToPhone(AdminApi.resolveImageUrl(currentUrl))
        }
        btnSave.layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply {
            marginEnd = dp(6)
        }

        val btnRemove = makeActionBtn("إزالة", R.drawable.bg_pill_velvet) {
            etUrl.setText("")
            refreshPreview("")
            onUrlChanged("")
            Toast.makeText(activity, "تمت إزالة الصورة", Toast.LENGTH_SHORT).show()
        }
        btnRemove.layoutParams = LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 0.75f)

        actionsRow.addView(btnUpload)
        actionsRow.addView(btnSave)
        actionsRow.addView(btnRemove)
        card.addView(actionsRow)

        // Presets Row
        val presets = listOf(
            "أيقونة موود" to "/images/app-icon.png",
            "الأبيض والعود" to "/images/hero-noir.jpg",
            "البوكس المخملي" to "/images/velvet-edition.jpg",
            "روز مخملي" to "/images/perfume-velvet.jpg",
            "عنبر ذهبي" to "/images/perfume-gold.jpg",
            "سيج منعش" to "/images/perfume-sage.jpg"
        )
        val presetsRow = LinearLayout(activity).apply { orientation = LinearLayout.HORIZONTAL }
        val scroll = HorizontalScrollView(activity).apply {
            isHorizontalScrollBarEnabled = false
            setPadding(0, dp(10), 0, 0)
            addView(presetsRow)
        }
        presets.forEach { (title, path) ->
            val chip = TextView(activity).apply {
                text = title
                textSize = 11f
                setPadding(dp(12), dp(6), dp(12), dp(6))
                setBackgroundResource(R.drawable.bg_size_unselected)
                setTextColor(ContextCompat.getColor(activity, R.color.gold_light))
                layoutParams = LinearLayout.LayoutParams(
                    LinearLayout.LayoutParams.WRAP_CONTENT,
                    LinearLayout.LayoutParams.WRAP_CONTENT
                ).apply { marginEnd = dp(8) }
                setOnClickListener {
                    etUrl.setText(path)
                    refreshPreview(path)
                    onUrlChanged(path)
                }
            }
            presetsRow.addView(chip)
        }
        card.addView(scroll)
        card.addView(etUrl)

        return card
    }

    private fun compressUriToJpeg(uri: Uri): ByteArray {
        val rawBytes = activity.contentResolver.openInputStream(uri)?.use { it.readBytes() }
            ?: throw RuntimeException("تعذر قراءة الصورة من المعرض")
        val orig = BitmapFactory.decodeByteArray(rawBytes, 0, rawBytes.size)
            ?: throw RuntimeException("صيغة الصورة غير مدعومة")

        val maxDim = 900
        var w = orig.width
        var h = orig.height
        if (w > maxDim || h > maxDim) {
            if (w > h) {
                h = (h * maxDim) / w
                w = maxDim
            } else {
                w = (w * maxDim) / h
                h = maxDim
            }
        }
        val scaled = if (w != orig.width || h != orig.height) {
            Bitmap.createScaledBitmap(orig, w, h, true).also { orig.recycle() }
        } else {
            orig
        }
        val out = ByteArrayOutputStream()
        scaled.compress(Bitmap.CompressFormat.JPEG, 82, out)
        scaled.recycle()
        return out.toByteArray()
    }

    private fun saveImageToPhone(fullUrl: String) {
        Toast.makeText(activity, "جاري حفظ الصورة في المعرض...", Toast.LENGTH_SHORT).show()
        thread {
            try {
                val conn = (URL(fullUrl).openConnection() as HttpURLConnection).apply {
                    connectTimeout = 15000
                    readTimeout = 15000
                }
                val bytes = conn.inputStream.use { it.readBytes() }
                conn.disconnect()

                val fileName = "MOOD_${System.currentTimeMillis()}.jpg"
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val values = ContentValues().apply {
                        put(MediaStore.Images.Media.DISPLAY_NAME, fileName)
                        put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
                        put(MediaStore.Images.Media.RELATIVE_PATH, "${Environment.DIRECTORY_PICTURES}/MOOD")
                    }
                    val uri = activity.contentResolver.insert(
                        MediaStore.Images.Media.EXTERNAL_CONTENT_URI,
                        values
                    ) ?: throw RuntimeException("تعذر الحفظ في المعرض")
                    activity.contentResolver.openOutputStream(uri)?.use { it.write(bytes) }
                } else {
                    @Suppress("DEPRECATION")
                    val dir = File(
                        Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_PICTURES),
                        "MOOD"
                    ).apply { mkdirs() }
                    FileOutputStream(File(dir, fileName)).use { it.write(bytes) }
                }

                activity.runOnUiThread {
                    Toast.makeText(activity, "تم حفظ الصورة في معرض الهاتف (Pictures/MOOD)", Toast.LENGTH_LONG).show()
                }
            } catch (e: Exception) {
                activity.runOnUiThread {
                    Toast.makeText(activity, e.message ?: "تعذر حفظ الصورة", Toast.LENGTH_LONG).show()
                }
            }
        }
    }

    private fun makeActionBtn(label: String, bgRes: Int, onClick: () -> Unit): TextView =
        TextView(activity).apply {
            text = label
            setBackgroundResource(bgRes)
            setTextColor(ContextCompat.getColor(activity, R.color.white))
            gravity = Gravity.CENTER
            textSize = 11f
            setTypeface(typeface, android.graphics.Typeface.BOLD)
            setPadding(dp(8), dp(10), dp(8), dp(10))
            setOnClickListener { onClick() }
        }

    private fun dp(v: Int): Int = (v * activity.resources.displayMetrics.density).toInt()
}
