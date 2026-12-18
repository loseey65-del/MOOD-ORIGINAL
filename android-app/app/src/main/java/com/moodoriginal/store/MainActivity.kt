package com.moodoriginal.store

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.ProgressBar
import android.widget.TextView
import android.widget.Toast
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.FileProvider
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import org.json.JSONObject
import java.io.File
import java.io.FileOutputStream
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

class MainActivity : AppCompatActivity() {

    private lateinit var rootContainer: FrameLayout
    private lateinit var webView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var splashOverlay: LinearLayout
    private var pendingApkFile: File? = null

    inner class AndroidBridge {
        @JavascriptInterface
        fun downloadAndInstallUpdate(apkUrl: String) {
            runOnUiThread {
                startInAppApkDownload(apkUrl)
            }
        }

        @JavascriptInterface
        fun getVersionCode(): Int = BuildConfig.VERSION_CODE

        @JavascriptInterface
        fun getVersionName(): String = BuildConfig.VERSION_NAME
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // Ensure proper system bar padding so status bar and navigation bar NEVER overlap content
        WindowCompat.setDecorFitsSystemWindows(window, true)
        WindowInsetsControllerCompat(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }

        setContentView(R.layout.activity_main)

        rootContainer = findViewById(R.id.rootContainer)
        webView = findViewById(R.id.webView)
        swipeRefresh = findViewById(R.id.swipeRefresh)
        splashOverlay = findViewById(R.id.splashOverlay)

        // Apply safe insets for Android 15 edge-to-edge enforcement compatibility
        ViewCompat.setOnApplyWindowInsetsListener(rootContainer) { view, windowInsets ->
            val insets = windowInsets.getInsets(WindowInsetsCompat.Type.systemBars())
            view.setPadding(insets.left, insets.top, insets.right, insets.bottom)
            WindowInsetsCompat.CONSUMED
        }

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            useWideViewPort = true
            loadWithOverviewMode = false
            setSupportZoom(false)
            builtInZoomControls = false
            displayZoomControls = false
            textZoom = 100
            userAgentString = "$userAgentString MOODAndroidApp/${BuildConfig.VERSION_CODE}"
        }
        webView.setInitialScale(0)
        webView.overScrollMode = View.OVER_SCROLL_NEVER

        webView.addJavascriptInterface(AndroidBridge(), "MoodAndroid")
        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.endsWith(".apk")) {
                    startInAppApkDownload(url)
                    return true
                }
                if (url.startsWith("https://wa.me/") ||
                    url.startsWith("whatsapp:") ||
                    url.startsWith("tel:")
                ) {
                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url)))
                    return true
                }
                return false
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                swipeRefresh.isRefreshing = false
                splashOverlay.animate().alpha(0f).setDuration(350).withEndAction {
                    splashOverlay.visibility = View.GONE
                }.start()
            }
        }

        swipeRefresh.setColorSchemeColors(0xFFC8A46D.toInt(), 0xFF1A1310.toInt())
        swipeRefresh.setOnRefreshListener {
            webView.reload()
        }

        webView.loadUrl(BuildConfig.STORE_URL)
        checkForAppUpdates()

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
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

    private fun checkForAppUpdates() {
        thread {
            try {
                val endpoint = "${BuildConfig.STORE_URL}/api/app-release?build=${BuildConfig.VERSION_CODE}"
                val conn = URL(endpoint).openConnection() as HttpURLConnection
                conn.connectTimeout = 8000
                conn.readTimeout = 8000
                if (conn.responseCode == 200) {
                    val text = conn.inputStream.bufferedReader().use { it.readText() }
                    val json = JSONObject(text)
                    val hasUpdate = json.optBoolean("hasUpdate", false)
                    val version = json.optString("version", "")
                    val apkUrl = json.optString("apkUrl", "")
                    val notes = json.optString("releaseNotes", "")

                    if (hasUpdate && apkUrl.isNotEmpty()) {
                        runOnUiThread {
                            AlertDialog.Builder(this)
                                .setTitle("تحديث جديد متاح (v$version)")
                                .setMessage(
                                    if (notes.isNotEmpty()) notes
                                    else "يتوفر إصدار جديد من تطبيق MOOD | ORIGINAL بمزايا وتحسينات."
                                )
                                .setPositiveButton("تحميل وتثبيت الآن") { _, _ ->
                                    startInAppApkDownload(apkUrl)
                                }
                                .setNegativeButton("لاحقاً", null)
                                .show()
                        }
                    }
                }
                conn.disconnect()
            } catch (_: Exception) {
                // Silent ignore on offline start
            }
        }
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
            .setTitle("تحديث MOOD | ORIGINAL")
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
                    Toast.makeText(
                        this,
                        "تعذر التحميل المباشر، جاري الفتح في المتصفح...",
                        Toast.LENGTH_SHORT
                    ).show()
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
