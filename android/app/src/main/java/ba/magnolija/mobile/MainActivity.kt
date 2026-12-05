package ba.magnolija.mobile

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.media.AudioAttributes
import android.provider.Settings
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.graphics.Typeface
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.ValueCallback
import android.webkit.WebViewClient
import android.widget.LinearLayout
import android.widget.ImageView
import android.widget.ProgressBar
import android.widget.TextView

class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var progress: ProgressBar
    private val notificationChannelId = "magnolija_orders_sound_v2"
    private var uploadMessage: ValueCallback<Array<Uri>>? = null
    private val fileChooserRequestCode = 4102

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        window.statusBarColor = Color.rgb(247, 242, 239)
        window.navigationBarColor = Color.rgb(247, 242, 239)
        window.decorView.systemUiVisibility = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR or View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR

        if (BuildConfig.IS_ADMIN) {
            createNotificationChannel()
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
            setImageResource(R.drawable.ic_magnolia_mark)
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
        shell.addView(header, LinearLayout.LayoutParams(-1, dp(62)))
        val divider = View(this).apply { setBackgroundColor(Color.rgb(232, 223, 217)) }
        shell.addView(divider, LinearLayout.LayoutParams(-1, dp(1)))
        progress = ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal).apply {
            max = 100
            progressTintList = android.content.res.ColorStateList.valueOf(Color.rgb(166, 105, 119))
            progressBackgroundTintList = android.content.res.ColorStateList.valueOf(Color.rgb(241, 232, 228))
        }
        shell.addView(progress, LinearLayout.LayoutParams(-1, dp(2)))
        web = WebView(this).apply {
            setBackgroundColor(Color.WHITE)
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.loadsImagesAutomatically = true
            settings.javaScriptCanOpenWindowsAutomatically = false
            settings.allowFileAccess = false
            settings.allowContentAccess = true
            settings.setSupportMultipleWindows(false)
            if (BuildConfig.IS_ADMIN) addJavascriptInterface(MagnoliaBridge(), "MagnoliaNative")
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                    val uri = request?.url ?: return false
                    if (uri.scheme == "https" && uri.host == "cvjecaramagnolija.com") return false
                    if (uri.scheme == "http" || uri.scheme == "https" || uri.scheme == "tel" || uri.scheme == "mailto") {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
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
                    return try {
                        val pickIntent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "image/*"
                            putExtra(Intent.EXTRA_ALLOW_MULTIPLE, fileChooserParams?.mode == FileChooserParams.MODE_OPEN_MULTIPLE)
                            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
                        }
                        startActivityForResult(pickIntent, fileChooserRequestCode)
                        true
                    } catch (error: Exception) {
                        uploadMessage?.onReceiveValue(null)
                        uploadMessage = null
                        false
                    }
                }
            }
        }
        shell.addView(web, LinearLayout.LayoutParams(-1, 0, 1f))
        setContentView(shell)
        web.loadUrl(BuildConfig.START_URL)
    }

    @Deprecated("Deprecated in Android, retained for WebView file chooser compatibility")
    override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
        super.onActivityResult(requestCode, resultCode, data)
        if (requestCode != fileChooserRequestCode) return

        val callback = uploadMessage ?: return
        uploadMessage = null
        if (resultCode != Activity.RESULT_OK || data == null) {
            callback.onReceiveValue(null)
            return
        }

        val results = data.clipData?.let { clip ->
            Array(clip.itemCount) { index -> clip.getItemAt(index).uri }
        } ?: data.data?.let { arrayOf(it) }

        callback.onReceiveValue(results)
    }

    private fun dp(value: Int): Int = (value * resources.displayMetrics.density).toInt()

    private fun createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(notificationChannelId, "Nove narudžbe", NotificationManager.IMPORTANCE_HIGH).apply {
                description = "Obavijesti o novim narudžbama Cvjećare Magnolija"
                enableVibration(true)
                setSound(Settings.System.DEFAULT_NOTIFICATION_URI, AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
            }
            getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
        }
    }

    private inner class MagnoliaBridge {
        @JavascriptInterface
        fun notifyOrder(title: String, body: String, orderKey: String) {
            runOnUiThread {
                if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return@runOnUiThread
                val intent = Intent(this@MainActivity, MainActivity::class.java)
                val flags = PendingIntent.FLAG_UPDATE_CURRENT or if (Build.VERSION.SDK_INT >= 23) PendingIntent.FLAG_IMMUTABLE else 0
                val pending = PendingIntent.getActivity(this@MainActivity, 0, intent, flags)
                val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    Notification.Builder(this@MainActivity, notificationChannelId)
                } else {
                    @Suppress("DEPRECATION")
                    Notification.Builder(this@MainActivity)
                }
                val notification = builder
                    .setSmallIcon(R.drawable.ic_notification_magnolia)
                    .setContentTitle(title.take(90))
                    .setContentText(body.take(180))
                    .setStyle(Notification.BigTextStyle().bigText(body.take(700)))
                    .setContentIntent(pending)
                    .setAutoCancel(true)
                    .setPriority(Notification.PRIORITY_HIGH)
                    .setDefaults(Notification.DEFAULT_SOUND or Notification.DEFAULT_VIBRATE)
                    .build()
                val notificationId = orderKey.hashCode().let { if (it == 0) 4102 else it }
                (getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager).notify(notificationId, notification)
            }
        }
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        if (keyCode == KeyEvent.KEYCODE_BACK && ::web.isInitialized && web.canGoBack()) {
            web.goBack()
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    override fun onDestroy() {
        uploadMessage?.onReceiveValue(null)
        uploadMessage = null
        if (::web.isInitialized) {
            web.stopLoading()
            web.destroy()
        }
        super.onDestroy()
    }
}
