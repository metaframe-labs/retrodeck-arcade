package expo.modules.retrobilling

import android.app.Activity
import android.content.Context
import android.util.Log
import com.android.billingclient.api.AcknowledgePurchaseParams
import com.android.billingclient.api.BillingClient
import com.android.billingclient.api.BillingClientStateListener
import com.android.billingclient.api.BillingFlowParams
import com.android.billingclient.api.BillingResult
import com.android.billingclient.api.PendingPurchasesParams
import com.android.billingclient.api.ProductDetails
import com.android.billingclient.api.Purchase
import com.android.billingclient.api.PurchasesUpdatedListener
import com.android.billingclient.api.QueryProductDetailsParams
import com.android.billingclient.api.QueryPurchasesParams

/**
 * One-time "PRO" unlock ("lifetime") through Google Play Billing v8.
 */
class RetroBilling(context: Context, private val onChanged: () -> Unit) : PurchasesUpdatedListener {
  private val ctx = context.applicationContext
  private var details: ProductDetails? = null
  private var pending: ((String) -> Unit)? = null
  private val connectLock = Any()
  private var connecting = false
  private val connectWaiters = ArrayList<(Boolean) -> Unit>()

  private val client: BillingClient = BillingClient.newBuilder(ctx)
    .setListener(this)
    .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
    .build()

  private fun connect(done: (Boolean) -> Unit) {
    val alreadyReady = synchronized(connectLock) {
      if (client.isReady) true
      else {
        connectWaiters.add(done)
        if (connecting) return
        connecting = true
        false
      }
    }
    if (alreadyReady) return done(true)
    client.startConnection(object : BillingClientStateListener {
      override fun onBillingSetupFinished(r: BillingResult) {
        val ok = r.responseCode == BillingClient.BillingResponseCode.OK
        val waiters = synchronized(connectLock) {
          connecting = false
          connectWaiters.toList().also { connectWaiters.clear() }
        }
        waiters.forEach { it(ok) }
      }

      override fun onBillingServiceDisconnected() {
        val waiters = synchronized(connectLock) {
          connecting = false
          connectWaiters.toList().also { connectWaiters.clear() }
        }
        waiters.forEach { it(false) }
      }
    })
  }

  private fun withDetails(done: (ProductDetails?) -> Unit) {
    details?.let { return done(it) }
    connect { ok ->
      if (!ok) return@connect done(null)
      val product = QueryProductDetailsParams.Product.newBuilder()
        .setProductId(PRODUCT_ID)
        .setProductType(BillingClient.ProductType.INAPP)
        .build()
      client.queryProductDetailsAsync(
        QueryProductDetailsParams.newBuilder().setProductList(listOf(product)).build()
      ) { r, res ->
        details = if (r.responseCode == BillingClient.BillingResponseCode.OK) {
          res.productDetailsList.firstOrNull()
        } else {
          null
        }
        done(details)
      }
    }
  }

  fun price(done: (String?) -> Unit) =
    withDetails { done(it?.oneTimePurchaseOfferDetails?.formattedPrice) }

  /** Re-checks ownership with Play. Grants on a match; revokes only on a successful empty list. */
  fun refresh(done: (String) -> Unit) {
    connect { ok ->
      if (!ok) return@connect done("unavailable")
      client.queryPurchasesAsync(
        QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build()
      ) { r, list ->
        if (r.responseCode != BillingClient.BillingResponseCode.OK) return@queryPurchasesAsync done("error")
        val owned = list.any { it.purchaseState == Purchase.PurchaseState.PURCHASED }
        list.forEach { acknowledge(it) }
        apply(owned)
        done(if (owned) "purchased" else "none")
      }
    }
  }

  fun purchase(activity: Activity, done: (String) -> Unit) {
    withDetails { d ->
      if (d == null) return@withDetails done("unavailable")
      pending = done
      val params = BillingFlowParams.newBuilder()
        .setProductDetailsParamsList(
          listOf(BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d).build())
        )
        .build()
      val r = client.launchBillingFlow(activity, params)
      if (r.responseCode == BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED) {
        pending = null
        refresh { done(it) }
      } else if (r.responseCode != BillingClient.BillingResponseCode.OK) {
        pending = null
        done("error")
      }
    }
  }

  override fun onPurchasesUpdated(r: BillingResult, purchases: MutableList<Purchase>?) {
    val cb = pending
    pending = null
    when (r.responseCode) {
      BillingClient.BillingResponseCode.OK -> {
        val list = purchases.orEmpty().filter { it.products.contains(PRODUCT_ID) }
        list.forEach { acknowledge(it) }
        if (list.any { it.purchaseState == Purchase.PurchaseState.PURCHASED }) {
          apply(true)
          cb?.invoke("purchased")
        } else {
          cb?.invoke("pending")
        }
      }
      BillingClient.BillingResponseCode.USER_CANCELED -> cb?.invoke("cancelled")
      BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> refresh { cb?.invoke(it) }
      else -> cb?.invoke("error")
    }
  }

  private fun acknowledge(p: Purchase) {
    if (p.purchaseState == Purchase.PurchaseState.PURCHASED && !p.isAcknowledged) {
      client.acknowledgePurchase(
        AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.purchaseToken).build()
      ) { r ->
        if (r.responseCode != BillingClient.BillingResponseCode.OK) {
          Log.w("RetroBilling", "acknowledge failed: ${r.responseCode} ${r.debugMessage}")
        }
      }
    }
  }

  private fun apply(owned: Boolean) {
    RetroPrefs.setPlayPro(ctx, owned)
    onChanged()
  }

  companion object {
    /** One-time in-app product ID in Google Play Console. */
    const val PRODUCT_ID = "retrodeck_pro_lifetime"
  }
}
