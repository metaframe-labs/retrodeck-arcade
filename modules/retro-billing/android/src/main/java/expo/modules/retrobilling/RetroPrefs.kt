package expo.modules.retrobilling

import android.content.Context
import android.content.pm.ApplicationInfo

/** Local PRO entitlement state stored in private SharedPreferences. */
object RetroPrefs {
  private fun prefs(c: Context) = c.getSharedPreferences("retrodeck_prefs", Context.MODE_PRIVATE)

  private fun debuggable(c: Context) = (c.applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0

  /** PRO = verified Play purchase, or (debug builds only) a developer toggle. */
  fun isPro(c: Context): Boolean =
    prefs(c).getBoolean("pro_play", false) || (debuggable(c) && prefs(c).getBoolean("pro_debug", false))

  fun setPlayPro(c: Context, v: Boolean) = prefs(c).edit().putBoolean("pro_play", v).apply()

  fun setDebugPro(c: Context, v: Boolean): Boolean {
    if (!debuggable(c)) return false
    prefs(c).edit().putBoolean("pro_debug", v).apply()
    return true
  }
}
