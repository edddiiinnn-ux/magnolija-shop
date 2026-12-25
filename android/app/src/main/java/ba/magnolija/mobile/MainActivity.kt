package ba.magnolija.mobile

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.DownloadManager
import android.content.ContentValues
import android.media.AudioAttributes
import android.provider.Settings
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.BitmapFactory
import android.graphics.Typeface
import android.net.Uri
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.net.NetworkRequest
import android.os.Environment
import android.os.Build
import android.os.Bundle
import android.provider.MediaStore
import android.view.animation.DecelerateInterpolator
import android.widget.FrameLayout
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.ValueCallback
import android.webkit.WebViewClient
import android.webkit.URLUtil
import android.widget.Toast
import android.widget.LinearLayout
import android.widget.ImageView
import android.widget.ProgressBar
import android.widget.TextView
import android.view.ViewGroup
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import android.os.Handler
import android.os.Looper
import java.util.concurrent.Executors
import org.json.JSONObject

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var progress: ProgressBar
    private val alertsExecutor = Executors.newSingleThreadExecutor()
    private val alertHandler = Handler(Looper.getMainLooper())
    private var pendingTab: String? = null
    @Volatile private var lastRegistration = 0L
    private var registrationGeneration = 0L
    private val alertsTick = object : Runnable {
        override fun run() {
            if (!BuildConfig.IS_ADMIN || !::web.isInitialized) return
            deliverTab()
            alertsExecutor.execute { try { AdminAlerts.poll(applicationContext) } catch (_: Exception) {} }
            alertHandler.postDelayed(this, 12000)
        }
    }
    private fun trustedAdmin() = try {
        val u = Uri.parse(web.url ?: "")
        u.scheme == "https" && u.host == "cvjecaramagnolija.com" && (u.path == "/admin" || u.path == "/admin/" || u.path == "/admin.html" || u.path == "/admin/index.html")
    } catch (_: Exception) { false }
    private fun deliverTab() {
        val tab = pendingTab ?: return
        if (!trustedAdmin()) return
        web.evaluateJavascript("(function(){var app=document.getElementById('appView');if(!app||app.hidden||app.classList.contains('hidden')||typeof window.MagnoliaSwitchAdminTab!=='function')return false;window.MagnoliaSwitchAdminTab('$tab');return true;})()") {
            if (it == "true" && pendingTab == tab) pendingTab = null
        }
    }
    private fun consumeIntent(i: Intent?) {
        val tab = i?.getStringExtra("admin_tab")
        if (BuildConfig.IS_ADMIN && tab in listOf("orders", "chat", "dashboard")) pendingTab = tab
    }
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        consumeIntent(intent)
        if (::web.isInitialized) deliverTab()
    }
    private fun registerAlerts(token: String) {
        if (token.isBlank() || token.length > 2048) return
        val now = System.currentTimeMillis()
        if (now - lastRegistration < 15000L) return
        lastRegistration = now
        val generation = ++registrationGeneration
        AdminAlerts.token(applicationContext) { fcm ->
            if (isDestroyed || generation != registrationGeneration) return@token
            alertsExecutor.execute {
                try { if (!AdminAlerts.register(applicationContext, token, fcm)) lastRegistration = 0L }
                catch (_: Exception) { lastRegistration = 0L }
            }
        }
    }
    private var uploadMessage: ValueCallback<Array<Uri>>? = null
    private val fileChooserRequestCode = 4102
    private var cameraCaptureUri: Uri? = null
    private var lastBackPress = 0L
    private lateinit var rootContainer: FrameLayout
    private var splashOverlay: View? = null
    private lateinit var connectionBanner: TextView
    private var pageLoadFailed = false
    private var connectivityManager: ConnectivityManager? = null
    private var networkCallback: ConnectivityManager.NetworkCallback? = null
    // Read and encode the bundled mobile stylesheet once per Activity instead of
    // repeating file I/O and Base64 conversion after every WebView navigation.
    private val magnoliaLogo: android.graphics.Bitmap? by lazy(LazyThreadSafetyMode.NONE) { loadMagnoliaLogo() }
    private val encodedAdminMobileCss: String by lazy(LazyThreadSafetyMode.NONE) {
        assets.open("admin-mobile.css").bufferedReader().use { it.readText() }
            .toByteArray(Charsets.UTF_8)
            .let { android.util.Base64.encodeToString(it, android.util.Base64.NO_WRAP) }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        consumeIntent(intent)
        window.statusBarColor = Color.rgb(247, 242, 239)
        window.navigationBarColor = Color.rgb(247, 242, 239)
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR

        if (BuildConfig.IS_ADMIN) {
            AdminAlerts.channels(this)
            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 4101)
            }
        }

        val shell = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(Color.rgb(250, 247, 245))
        }
        val header = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(18), dp(10), dp(18), dp(10))
            setBackgroundColor(Color.rgb(250, 247, 245))
        }
        val brandMark = ImageView(this).apply {
            setImageBitmap(magnoliaLogo)
            scaleType = ImageView.ScaleType.FIT_CENTER
            contentDescription = "Magnolija"
        }
        header.addView(brandMark, LinearLayout.LayoutParams(dp(38), dp(38)))
        val brandText = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(11), 0, 0, 0)
        }
        val brandTitle = TextView(this).apply {
            text = getString(R.string.app_name)
            textSize = 16f
            letterSpacing = 0.015f
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            setTextColor(Color.rgb(65, 73, 59))
        }
        val brandSubtitle = TextView(this).apply {
            text = if (BuildConfig.IS_ADMIN) "ADMINISTRACIJA • MAGNOLIJA" else "CVJEĆARA MAGNOLIJA • TUZLA"
            textSize = 9f
            letterSpacing = 0.10f
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
            setTextColor(Color.rgb(151, 126, 119))
            setPadding(0, dp(2), 0, 0)
        }
        brandText.addView(brandTitle)
        brandText.addView(brandSubtitle)
        header.addView(brandText, LinearLayout.LayoutParams(0, -2, 1f))
        val refreshButton = TextView(this).apply {
            text = "↻"
            textSize = 27f
            gravity = Gravity.CENTER
            setTextColor(Color.rgb(105, 111, 91))
            contentDescription = "Osvježi"
            setPadding(dp(10), 0, dp(10), 0)
            setOnClickListener { if (hasNetworkConnection()) web.reload() else Toast.makeText(this@MainActivity, "Provjeri internet vezu", Toast.LENGTH_SHORT).show() }
        }
        header.addView(refreshButton, LinearLayout.LayoutParams(dp(44), dp(44)))
        val shareButton = TextView(this).apply {
            text = if (BuildConfig.IS_ADMIN) "♢" else "↗"
            textSize = 25f
            gravity = Gravity.CENTER
            setTextColor(Color.rgb(105, 111, 91))
            contentDescription = if (BuildConfig.IS_ADMIN) "Postavke obavijesti" else "Podijeli aplikaciju"
            setPadding(dp(8), 0, 0, 0)
            setOnClickListener {
                if (!BuildConfig.IS_ADMIN) shareCurrentPage() else {
                    android.app.AlertDialog.Builder(this@MainActivity).setTitle("Obavijesti")
                        .setMessage(AdminAlerts.status(this@MainActivity) + "\n\nNarudžbe i poruke imaju zasebne zvukove i vibracije. U postavkama telefona možete ih prilagoditi.")
                        .setPositiveButton("Android postavke") { _, _ ->
                            val i = Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                            try { startActivity(i) } catch (_: Exception) {}
                        }.setNeutralButton("Test push") { _, _ ->
                            alertsExecutor.execute {
                                val result = try { AdminAlerts.test(applicationContext) } catch (_: Exception) { "Test nije uspio." }
                                runOnUiThread { Toast.makeText(this@MainActivity, result, Toast.LENGTH_LONG).show() }
                            }
                        }.setNegativeButton("Zatvori", null).show()
                }
            }
        }
        header.addView(shareButton, LinearLayout.LayoutParams(dp(38), dp(44)))
        shell.addView(header, LinearLayout.LayoutParams(-1, dp(62)))
        val divider = View(this).apply { setBackgroundColor(Color.rgb(232, 223, 217)) }
        shell.addView(divider, LinearLayout.LayoutParams(-1, dp(1)))
        progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            progressTintList = android.content.res.ColorStateList.valueOf(Color.rgb(166, 105, 119))
            progressBackgroundTintList = android.content.res.ColorStateList.valueOf(Color.rgb(241, 232, 228))
        }
        shell.addView(progress, LinearLayout.LayoutParams(-1, dp(2)))
        connectionBanner = TextView(this).apply {
            text = "Nema internet veze. Dodirni ovdje za ponovni pokušaj."
            textSize = 12f
            gravity = Gravity.CENTER
            setTextColor(Color.WHITE)
            setBackgroundColor(Color.rgb(145, 91, 91))
            setPadding(dp(12), dp(10), dp(12), dp(10))
            visibility = View.GONE
            setOnClickListener { web.reload() }
        }
        shell.addView(connectionBanner, LinearLayout.LayoutParams(-1, -2))
        swipeRefresh = SwipeRefreshLayout(this).apply {
            setColorSchemeColors(Color.rgb(166, 105, 119), Color.rgb(105, 111, 91))
            setProgressBackgroundColorSchemeColor(Color.rgb(250, 247, 245))
            setOnRefreshListener {
                if (hasNetworkConnection()) web.reload() else {
                    isRefreshing = false
                    Toast.makeText(this@MainActivity, "Provjeri internet vezu", Toast.LENGTH_SHORT).show()
                }
            }
        }
        web = WebView(this).apply {
            setBackgroundColor(Color.WHITE)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.loadsImagesAutomatically = true
            settings.cacheMode = android.webkit.WebSettings.LOAD_DEFAULT
            settings.textZoom = 100
            settings.useWideViewPort = true
            settings.loadWithOverviewMode = true
            settings.setSupportZoom(false)
            settings.builtInZoomControls = false
            settings.displayZoomControls = false
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.allowFileAccess = false
            settings.allowContentAccess = true
            settings.setSupportMultipleWindows(false)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) settings.safeBrowsingEnabled = true
            if (BuildConfig.IS_ADMIN && WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER)) {
                WebViewCompat.addWebMessageListener(this, "MagnoliaNative", setOf("https://cvjecaramagnolija.com")) { _, message, origin, mainFrame, _ ->
                    if (mainFrame && origin.scheme == "https" && origin.host == "cvjecaramagnolija.com" && trustedAdmin()) {
                        try {
                            val data = JSONObject(message.data ?: "{}")
                            when (data.optString("type")) {
                                "register" -> registerAlerts(data.optString("token"))
                                "logout" -> { registrationGeneration++; lastRegistration = 0L; alertsExecutor.execute { AdminAlerts.logout(applicationContext) } }
                            }
                        } catch (_: Exception) {}
                    }
                }
            }
            setDownloadListener { url, userAgent, contentDisposition, mimeType, _ ->
                try {
                    val fileName = URLUtil.guessFileName(url, contentDisposition, mimeType)
                    val request = DownloadManager.Request(Uri.parse(url)).apply {
                        setTitle(fileName)
                        setDescription("Preuzimanje iz Magnolija aplikacije")
                        setMimeType(mimeType)
                        addRequestHeader("User-Agent", userAgent)
                        setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
                        setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName)
                    }
                    (getSystemService(Context.DOWNLOAD_SERVICE) as DownloadManager).enqueue(request)
                    Toast.makeText(this@MainActivity, "Preuzimanje je pokrenuto", Toast.LENGTH_SHORT).show()
                } catch (_: Exception) {
                    Toast.makeText(this@MainActivity, "Preuzimanje nije uspjelo", Toast.LENGTH_LONG).show()
                }
            }
            webViewClient = object : WebViewClient() {
                override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                    super.onPageStarted(view, url, favicon)
                    pageLoadFailed = false
                    connectionBanner.visibility = View.GONE
                }

                private fun showMainPageError(message: String) {
                    pageLoadFailed = true
                    swipeRefresh.isRefreshing = false
                    connectionBanner.text = message
                    connectionBanner.visibility = View.VISIBLE
                }

                override fun onReceivedError(view: WebView?, request: WebResourceRequest?, error: android.webkit.WebResourceError?) {
                    super.onReceivedError(view, request, error)
                    if (request?.isForMainFrame == true) {
                        showMainPageError("Stranica se nije mogla učitati. Provjeri internet i dodirni ovdje za ponovni pokušaj.")
                    }
                }

                override fun onReceivedHttpError(view: WebView?, request: WebResourceRequest?, errorResponse: WebResourceResponse?) {
                    super.onReceivedHttpError(view, request, errorResponse)
                    if (request?.isForMainFrame == true && (errorResponse?.statusCode ?: 0) >= 400) {
                        showMainPageError("Server trenutno ne može prikazati stranicu. Dodirni ovdje za ponovni pokušaj.")
                    }
                }

                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    swipeRefresh.isRefreshing = false
                    if (!pageLoadFailed && hasNetworkConnection()) connectionBanner.visibility = View.GONE
                    hideSplash()
                    if (BuildConfig.IS_ADMIN) {
                        injectAdminMobileStyles()
                        deliverTab()
                    }
                }

                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                    val uri = request?.url ?: return false
                    val host = uri.host?.lowercase()
                    if (uri.scheme == "https" && (host == "cvjecaramagnolija.com" || host == "www.cvjecaramagnolija.com")) return false
                    if (uri.scheme == "http" || uri.scheme == "https" || uri.scheme == "tel" || uri.scheme == "mailto") {
                        try {
                            startActivity(Intent(Intent.ACTION_VIEW, uri))
                        } catch (_: Exception) {
                            Toast.makeText(this@MainActivity, "Nije moguće otvoriti ovu poveznicu", Toast.LENGTH_SHORT).show()
                        }
                    }
                    return true
                }
            }
            webChromeClient = object : WebChromeClient() {
                override fun onProgressChanged(view: WebView?, newProgress: Int) {
                    this@MainActivity.progress.progress = newProgress
                    this@MainActivity.progress.visibility = if (newProgress >= 100) View.GONE else View.VISIBLE
                }

                override fun onShowFileChooser(
                    webView: WebView?,
                    filePathCallback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    uploadMessage?.onReceiveValue(null)
                    uploadMessage = filePathCallback
                    cameraCaptureUri = null
                    return try {
                        // Respect the exact accept types requested by the web admin:
                        // images, GIFs, CSV catalog imports and JSON backup restores.
                        val acceptedTypes = fileChooserParams?.acceptTypes
                            ?.map { it.trim().lowercase() }
                            ?.filter { it.isNotBlank() }
                            ?: emptyList()
                        val mimeTypes = acceptedTypes.mapNotNull { type ->
                            when {
                                type.startsWith(".") -> {
                                    val extension = type.removePrefix(".")
                                    when (extension) {
                                        "csv" -> "text/csv"
                                        "json" -> "application/json"
                                        else -> android.webkit.MimeTypeMap.getSingleton()
                                            .getMimeTypeFromExtension(extension)
                                    }
                                }
                                type.contains("/") -> type
                                else -> null
                            }
                        }.distinct()
                        val picker = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = when {
                                mimeTypes.isEmpty() -> "*/*"
                                mimeTypes.size == 1 -> mimeTypes.first()
                                else -> "*/*"
                            }
                            if (mimeTypes.size > 1) putExtra(Intent.EXTRA_MIME_TYPES, mimeTypes.toTypedArray())
                            putExtra(
                                Intent.EXTRA_ALLOW_MULTIPLE,
                                fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE
                            )
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        }

                        val imageSelection = mimeTypes.isEmpty() ||
                            mimeTypes.any { it == "*/*" || it.startsWith("image/") }
                        val cameraIntent = Intent(MediaStore.ACTION_IMAGE_CAPTURE)
                        val canCapture = BuildConfig.IS_ADMIN &&
                            imageSelection &&
                            fileChooserParams?.mode != FileChooserParams.MODE_OPEN_MULTIPLE &&
                            cameraIntent.resolveActivity(packageManager) != null

                        if (canCapture) {
                            cameraCaptureUri = try {
                                val values = ContentValues().apply {
                                    put(MediaStore.Images.Media.DISPLAY_NAME, "magnolija-image.jpg")
                                    put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg")
                                }
                                contentResolver.insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values)
                            } catch (_: Exception) { null }
                        }

                        if (cameraCaptureUri != null) {
                            cameraIntent.putExtra(MediaStore.EXTRA_OUTPUT, cameraCaptureUri)
                            cameraIntent.addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_READ_URI_PERMISSION)
                            val chooser = Intent.createChooser(picker, "Izaberi datoteku ili snimi fotografiju")
                            chooser.putExtra(Intent.EXTRA_INITIAL_INTENTS, arrayOf(cameraIntent))
                            startActivityForResult(chooser, fileChooserRequestCode)
                        } else {
                            startActivityForResult(picker, fileChooserRequestCode)
                        }
                        true
                    } catch (error: Exception) {
                        cameraCaptureUri?.let { try { contentResolver.delete(it, null, null) } catch (_: Exception) { } }
                        cameraCaptureUri = null
                        uploadMessage?.onReceiveValue(null)
                        uploadMessage = null
                        android.util.Log.e("MagnolijaAdmin", "File chooser failed", error)
                        false
                    }
                }
            }
        }
        if (BuildConfig.IS_ADMIN) {
            // The SwipeRefreshLayout can intercept vertical gestures from Android WebView.
            // Keep the admin WebView as the direct scrollable child; refresh remains available
            // through the native refresh button in the app header.
            web.isVerticalScrollBarEnabled = true
            web.overScrollMode = View.OVER_SCROLL_IF_CONTENT_SCROLLS
            shell.addView(web, LinearLayout.LayoutParams(-1, 0, 1f))
            val shortcuts = LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                setBackgroundColor(Color.rgb(247, 242, 239))
            }
            listOf("Pregled" to "dashboard", "Narudžbe" to "orders", "Razgovori" to "chat").forEach { (title, tab) ->
                shortcuts.addView(TextView(this).apply {
                    text = title
                    textSize = 13f
                    gravity = Gravity.CENTER
                    setTextColor(Color.rgb(65, 73, 59))
                    setOnClickListener { pendingTab = tab; deliverTab() }
                }, LinearLayout.LayoutParams(0, dp(52), 1f))
            }
            shell.addView(shortcuts, LinearLayout.LayoutParams(-1, dp(52)))
        } else {
            swipeRefresh.addView(web, ViewGroup.LayoutParams(-1, -1))
            shell.addView(swipeRefresh, LinearLayout.LayoutParams(-1, 0, 1f))
        }
        rootContainer = FrameLayout(this)
        rootContainer.addView(shell, FrameLayout.LayoutParams(-1, -1))
        val splash = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.rgb(247, 242, 239))
            val logo = ImageView(this@MainActivity).apply {
                setImageBitmap(magnoliaLogo)
                scaleType = ImageView.ScaleType.FIT_CENTER
            }
            addView(logo, LinearLayout.LayoutParams(dp(104), dp(104)))
            val title = TextView(this@MainActivity).apply {
                text = "MAGNOLIJA"
                textSize = 23f
                letterSpacing = 0.18f
                gravity = Gravity.CENTER
                typeface = Typeface.create("serif", Typeface.NORMAL)
                setTextColor(Color.rgb(75, 83, 66))
                setPadding(0, dp(18), 0, dp(4))
            }
            addView(title)
            val subtitle = TextView(this@MainActivity).apply {
                text = if (BuildConfig.IS_ADMIN) "ADMINISTRACIJA" else "CVJEĆARA • TUZLA"
                textSize = 10f
                letterSpacing = 0.18f
                gravity = Gravity.CENTER
                setTextColor(Color.rgb(166, 107, 120))
            }
            addView(subtitle)
        }
        splashOverlay = splash
        rootContainer.addView(splash, FrameLayout.LayoutParams(-1, -1))
        if (Build.VERSION.SDK_INT >= 35) rootContainer.setOnApplyWindowInsetsListener { view, insets ->
            val bars = insets.getInsets(android.view.WindowInsets.Type.systemBars())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            insets
        }
        setContentView(rootContainer)
        web.loadUrl(BuildConfig.START_URL)
        registerConnectivityMonitor()
    }

    @Deprecated("Deprecated in Android, retained for WebView file chooser compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != fileChooserRequestCode) return

        val callback = uploadMessage ?: return
        uploadMessage = null
        if (resultCode != Activity.RESULT_OK) {
            cameraCaptureUri?.let { try { contentResolver.delete(it, null, null) } catch (_: Exception) { } }
            cameraCaptureUri = null
            callback.onReceiveValue(null)
            return
        }

        val capturedUri = cameraCaptureUri
        val results = if (capturedUri != null && data?.data == null && data?.clipData == null) {
            arrayOf(capturedUri)
        } else data?.clipData?.let { clip ->
            Array(clip.itemCount) { index -> clip.getItemAt(index).uri }
        } ?: data?.data?.let { arrayOf(it) }

        if (capturedUri != null && (results == null || results.none { it == capturedUri })) {
            try { contentResolver.delete(capturedUri, null, null) } catch (_: Exception) { }
        }
        cameraCaptureUri = null
        callback.onReceiveValue(results)
    }

    private fun hideSplash() {
        val overlay = splashOverlay ?: return
        splashOverlay = null
        overlay.animate().alpha(0f).setDuration(350).setInterpolator(DecelerateInterpolator())
            .withEndAction { rootContainer.removeView(overlay) }.start()
    }

    private fun shareCurrentPage() {
        val url = if (::web.isInitialized) web.url ?: BuildConfig.START_URL else BuildConfig.START_URL
        val share = Intent(Intent.ACTION_SEND).apply {
            type = "text/plain"
            putExtra(Intent.EXTRA_TEXT, url)
        }
        startActivity(Intent.createChooser(share, "Podijeli Magnoliju"))
    }


    private fun injectAdminMobileStyles() {
        try {
            val encoded = encodedAdminMobileCss
            val script = "(function(){try{if(document.documentElement.classList.contains('magnolia-admin-mobile'))return;var css=atob('${encoded}');var s=document.getElementById('magnolia-admin-mobile-css');if(!s){s=document.createElement('style');s.id='magnolia-admin-mobile-css';document.head.appendChild(s);}if(s.textContent!==css)s.textContent=css;document.documentElement.classList.add('magnolia-admin-mobile');}catch(e){console.warn('Magnolija mobile styles',e);}})();"
            web.evaluateJavascript(script, null)
        } catch (error: Exception) {
            android.util.Log.e("MagnolijaAdmin", "Ne mogu učitati mobilne stilove", error)
        }
    }

    private fun loadMagnoliaLogo(): android.graphics.Bitmap? {
        return try {
            // The logo is displayed at 38dp. Read its dimensions first and decode
            // a suitably sampled bitmap instead of loading the full source image.
            val targetPixels = (dp(38) * 2).coerceAtLeast(96)
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            assets.open("magnolija-logo.jpg").use { BitmapFactory.decodeStream(it, null, bounds) }
            val largestSide = maxOf(bounds.outWidth, bounds.outHeight)
            var sampleSize = 1
            while (largestSide / (sampleSize * 2) >= targetPixels) sampleSize *= 2
            val options = BitmapFactory.Options().apply {
                inSampleSize = sampleSize
                inPreferredConfig = android.graphics.Bitmap.Config.ARGB_8888
            }
            assets.open("magnolija-logo.jpg").use { BitmapFactory.decodeStream(it, null, options) }
        } catch (error: Exception) {
            android.util.Log.e("Magnolija", "Ne mogu učitati originalni logo", error)
            null
        }
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun hasNetworkConnection(): Boolean {
        val manager = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val network = manager.activeNetwork ?: return false
        val capabilities = manager.getNetworkCapabilities(network) ?: return false
        return capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
            (Build.VERSION.SDK_INT < Build.VERSION_CODES.M || capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED))
    }

    private fun registerConnectivityMonitor() {
        connectivityManager = getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
        val callback = object : ConnectivityManager.NetworkCallback() {
            override fun onAvailable(network: Network) {
                runOnUiThread {
                    if (connectionBanner.visibility == View.VISIBLE) {
                        connectionBanner.visibility = View.GONE
                        if (pageLoadFailed) web.reload()
                    }
                }
            }

            override fun onLost(network: Network) {
                runOnUiThread {
                    connectionBanner.visibility = View.VISIBLE
                    connectionBanner.text = "Internet veza je prekinuta. Čekam ponovno povezivanje…"
                }
            }
        }
        networkCallback = callback
        try {
            connectivityManager?.registerNetworkCallback(
                NetworkRequest.Builder().addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).build(),
                callback
            )
        } catch (_: Exception) {
            // The app remains usable even if the device blocks network callbacks.
        }
        if (!hasNetworkConnection()) connectionBanner.visibility = View.VISIBLE
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            if (::web.isInitialized && web.canGoBack()) {
                web.goBack()
                return true
            }
            val now = System.currentTimeMillis()
            if (now - lastBackPress < 1800L) {
                finish()
            } else {
                lastBackPress = now
                Toast.makeText(this, "Pritisni Nazad još jednom za izlaz", Toast.LENGTH_SHORT).show()
            }
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onPause() {
        alertHandler.removeCallbacks(alertsTick)
        if (::web.isInitialized) web.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (BuildConfig.IS_ADMIN) {
            alertHandler.removeCallbacks(alertsTick)
            alertHandler.post(alertsTick)
            if (::web.isInitialized && trustedAdmin()) web.evaluateJavascript("(function(){var a=document.getElementById('appView');if(a&&!a.hidden&&!a.classList.contains('hidden')){var t=localStorage.getItem('magnolija-admin-token')||sessionStorage.getItem('magnolija-admin-token');if(t&&window.MagnoliaNative)window.MagnoliaNative.postMessage(JSON.stringify({type:'register',token:t}));}})()", null)
        }
        if (::web.isInitialized) {
            web.onResume()
            if (hasNetworkConnection() && pageLoadFailed) web.reload()
        }
    }

    override fun onDestroy() {
        alertHandler.removeCallbacks(alertsTick)
        alertsExecutor.shutdown()
        try { networkCallback?.let { connectivityManager?.unregisterNetworkCallback(it) } } catch (_: Exception) { }
        networkCallback = null
        uploadMessage?.onReceiveValue(null)
        uploadMessage = null
        if (::web.isInitialized) {
            web.stopLoading()
            web.onPause()
            web.removeAllViews()
            web.destroy()
        }
        super.onDestroy()
    }
}
