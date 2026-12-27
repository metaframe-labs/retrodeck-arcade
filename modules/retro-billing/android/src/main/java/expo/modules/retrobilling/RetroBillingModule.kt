package expo.modules.retrobilling

import android.content.Context
import android.content.pm.ApplicationInfo
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class RetroBillingModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  private val billing by lazy {
    RetroBilling(context) {
      runCatching { sendEvent("onProChanged", mapOf("t" to System.currentTimeMillis())) }
    }
  }

  override fun definition() = ModuleDefinition {
    Name("RetroBilling")
    Events("onProChanged")

    Function("isPro") { RetroPrefs.isPro(context) }

    Function("isDebuggable") {
      (context.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
    }

    Function("setProDebug") { enabled: Boolean ->
      val ok = RetroPrefs.setDebugPro(context, enabled)
      if (ok) {
        runCatching { sendEvent("onProChanged", mapOf("t" to System.currentTimeMillis())) }
      }
      ok
    }

    AsyncFunction("getProPrice") { promise: Promise ->
      billing.price { promise.resolve(it) }
    }

    AsyncFunction("refreshPurchases") { promise: Promise ->
      billing.refresh { promise.resolve(it) }
    }

    AsyncFunction("purchasePro") { promise: Promise ->
      val activity = appContext.currentActivity
      if (activity == null) {
        promise.resolve("error")
      } else {
        billing.purchase(activity) { promise.resolve(it) }
      }
    }
  }
}
