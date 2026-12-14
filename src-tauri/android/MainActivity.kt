package com.golale.academy

import android.os.Bundle
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        window.setFlags(
            android.view.WindowManager.LayoutParams.FLAG_SECURE,
            android.view.WindowManager.LayoutParams.FLAG_SECURE
        )
        super.onCreate(savedInstanceState)
    }

    private var appWebView: WebView? = null

    override fun onPause() {
        appWebView?.evaluateJavascript("window.dispatchEvent(new Event('golale:pause'))", null)
        super.onPause()
    }

    override fun onWebViewCreate(webView: WebView) {
        appWebView = webView
        super.onWebViewCreate(webView)
        // Android 14 button and gesture navigation both use this dispatcher.
        // Never finish the activity while the owner is working with local data.
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                webView.evaluateJavascript(
                    "window.dispatchEvent(new Event('golale:back', {cancelable:true}))"
                ) { unhandled ->
                    if (unhandled == "true") moveTaskToBack(true)
                }
            }
        })
    }
}
