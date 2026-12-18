package com.moodoriginal.store

import android.annotation.SuppressLint
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.LinearLayout
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var splashOverlay: LinearLayout

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.webView)
        swipeRefresh = findViewById(R.id.swipeRefresh)
        splashOverlay = findViewById(R.id.splashOverlay)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            useWideViewPort = true
            loadWithOverviewMode = true
            userAgentString = "$userAgentString MOODAndroidApp/${BuildConfig.VERSION_CODE}"
        }

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith("https://wa.me/") ||
                    url.startsWith("whatsapp:") ||
                    url.startsWith("tel:") ||
                    url.endsWith(".apk")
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

    private fun checkForAppUpdates() {
        thread {
            try {
                val endpoint = "${BuildConfig.STORE_URL}/api/app-release?build=${BuildConfig.VERSION_CODE}"
                val conn = URL(endpoint).openConnection() as HttpURLConnection
                conn.connectTimeout = 7000
                conn.readTimeout = 7000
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
                                .setPositiveButton("تحميل التحديث الآن") { _, _ ->
                                    startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(apkUrl)))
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
}
