package com.golale.academy

import android.os.Bundle
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
    }

    override fun onWebViewCreate(webView: WebView) {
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
