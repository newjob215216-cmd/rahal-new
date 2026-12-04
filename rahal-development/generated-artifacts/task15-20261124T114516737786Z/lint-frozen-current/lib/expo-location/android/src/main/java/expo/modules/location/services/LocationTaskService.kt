package expo.modules.location.services

import android.annotation.TargetApi
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Color
import android.os.Binder
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.util.Log
import expo.modules.interfaces.taskManager.TaskServiceProviderHelper
import expo.modules.location.taskConsumers.RideRestoreDispatcher

class LocationTaskService : Service() {
  private var mChannelId: String? = null
  private var mKillService = false
  private var mRideLifecycleTask = false
  private var mAppId: String? = null
  private var mTaskName: String? = null
  private var mRidePreferenceKey: String? = null
  private var mRideTaskKey: String? = null
  private var mForegroundServiceActive = false
  private lateinit var mParentContext: Context
  private val mServiceId = sServiceId++
  private val mBinder: IBinder = ServiceBinder()

  inner class ServiceBinder : Binder() {
    val service: LocationTaskService
      get() = this@LocationTaskService
  }

  override fun onBind(intent: Intent): IBinder {
    return mBinder
  }

  @TargetApi(26)
  override fun onStartCommand(intent: Intent, flags: Int, startId: Int): Int {
    val extras = intent.extras
    if (extras != null) {
      val appId = extras.getString("appId")
      val taskName = extras.getString("taskName")
      mAppId = appId
      mTaskName = taskName
      mChannelId = "$appId:$taskName"
      mKillService = extras.getBoolean("killService", false)
      mRideLifecycleTask = extras.getBoolean("rideLifecycleEnabled", false)
      if (mRideLifecycleTask) {
        mRidePreferenceKey = "$appId:$taskName"
        mRideTaskKey = "$appId|$taskName"
      } else {
        mRidePreferenceKey = null
        mRideTaskKey = null
      }
    }

    setParentContext(applicationContext)
    val serviceOptions = extras?.getBundle("foregroundServiceOptions")
    if (mRideLifecycleTask) {
      val saved = readRideNotificationProjection()
      val baseOptions = saved?.second ?: serviceOptions ?: Bundle()
      // A persisted native status is only a notification projection, not
      // authority to restart GPS. Recreated services always wait for JS journal
      // reconciliation; preserving PAUSED here is safe and avoids a false claim.
      val restoredStatus = if (saved?.first == RIDE_PAUSED_STATUS) {
        RIDE_PAUSED_STATUS
      } else {
        RIDE_CHECKING_STATUS
      }
      updateRideLifecycleStatus(restoredStatus, baseOptions)
      dispatchRideRestoreReadyIntent()
    } else if (serviceOptions != null) {
      startForeground(serviceOptions)
    }
    return START_REDELIVER_INTENT
  }

  fun setParentContext(context: Context) {
    // Background location logic is still outside LocationTaskService,
    // so we have to save parent context in order to make sure it won't be destroyed by the OS.
    mParentContext = context
  }

  fun stop() {
    stopForeground(true)
    mForegroundServiceActive = false
    mRideTaskKey?.let { RideRestoreDispatcher.serviceStopped(it) }
    clearRideNotificationProjection()
    stopSelf()
  }

  override fun onTaskRemoved(rootIntent: Intent) {
    if (mKillService) {
      super.onTaskRemoved(rootIntent)
      stop()
    }
  }

  fun startForeground(serviceOptions: Bundle) {
    val notification = buildServiceNotification(serviceOptions)
    startForeground(mServiceId, notification)
    mForegroundServiceActive = true
  }

  fun isForegroundServiceActive(): Boolean = mForegroundServiceActive

  override fun onDestroy() {
    mForegroundServiceActive = false
    mRideTaskKey?.let { RideRestoreDispatcher.serviceStopped(it) }
    clearRideNotificationProjection()
    super.onDestroy()
  }

  fun updateRideLifecycleStatus(status: String, serviceOptions: Bundle) {
    var becameRideLifecycleService = false
    if (!mRideLifecycleTask) {
      mRideLifecycleTask = true
      becameRideLifecycleService = true
      val appId = mAppId
      val taskName = mTaskName
      if (appId != null && taskName != null) {
        mRidePreferenceKey = "$appId:$taskName"
        mRideTaskKey = "$appId|$taskName"
      }
    }
    if (!mRideLifecycleTask) return
    val baseOptions = Bundle(serviceOptions)
    persistRideNotificationProjection(status, baseOptions)
    val notificationOptions = Bundle(baseOptions)
    when (status) {
      RIDE_PAUSED_STATUS -> {
        notificationOptions.putString("notificationTitle", "RAHAL ride paused")
        notificationOptions.putString("notificationBody", "GPS recording is paused.")
      }
      RIDE_CHECKING_STATUS -> {
        notificationOptions.putString("notificationTitle", "Ride status checking")
        notificationOptions.putString(
          "notificationBody",
          "GPS recording is paused until saved Ride status is confirmed."
        )
      }
      // RIDING retains the app-provided foreground-service title and body.
      RIDE_RUNNING_STATUS -> Unit
      else -> throw IllegalArgumentException("Unsupported Ride notification state: $status")
    }
    startForeground(notificationOptions)
    mRideTaskKey?.let { RideRestoreDispatcher.serviceForegrounded(it, this) }
    if (becameRideLifecycleService) {
      dispatchRideRestoreReadyIntent()
    }
  }

  /**
   * Redelivered services can start before TaskManager has been initialized.
   * Ask its existing provider to restore persisted consumers, then route an
   * internal custom action through the normal TaskService dispatch path.
   */
  private fun dispatchRideRestoreReadyIntent() {
    val appId = mAppId ?: return
    val taskName = mTaskName ?: return
    try {
      val taskService = TaskServiceProviderHelper.getTaskServiceImpl(applicationContext)
      if (taskService == null) {
        Log.w(TAG, "TaskManager is unavailable; Ride restore will wait for its initialization")
        return
      }
      val intent = Intent(RideRestoreDispatcher.RIDE_RESTORE_READY_ACTION)
        .setPackage(packageName)
        .putExtra(RideRestoreDispatcher.EXTRA_APP_SCOPE_KEY, appId)
        .putExtra(RideRestoreDispatcher.EXTRA_TASK_NAME, taskName)
      taskService.handleIntent(intent)
    } catch (error: Exception) {
      Log.e(TAG, "Could not initialize TaskManager for Ride restore", error)
    }
  }

  //region private
  @TargetApi(26)
  private fun buildServiceNotification(serviceOptions: Bundle): Notification {
    prepareChannel(mChannelId)
    val builder = Notification.Builder(this, mChannelId)
    val title = serviceOptions.getString("notificationTitle")
    val body = serviceOptions.getString("notificationBody")
    val color = colorStringToInteger(serviceOptions.getString("notificationColor"))

    title?.let { builder.setContentTitle(title) }
    body?.let { builder.setContentText(body) }
    color?.let {
      builder.setColorized(true).setColor(color)
    } ?: run {
      builder.setColorized(false)
    }

    mParentContext.packageManager.getLaunchIntentForPackage(mParentContext.packageName)?.let {
      it.flags = Intent.FLAG_ACTIVITY_SINGLE_TOP
      // We're defaulting to the behaviour prior API 31 (mutable) even though Android recommends immutability
      val mutableFlag = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) PendingIntent.FLAG_MUTABLE else 0
      val contentIntent = PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_UPDATE_CURRENT or mutableFlag)
      builder.setContentIntent(contentIntent)
    }

    val iconsResId = try {
      val packageManager = mParentContext.packageManager
      val ai = packageManager.getApplicationInfo(
        mParentContext.packageName,
        android.content.pm.PackageManager.GET_META_DATA
      )
      if (ai.metaData?.containsKey(META_DATA_FOREGROUND_SERVICE_ICON_KEY) == true) {
        ai.metaData.getInt(META_DATA_FOREGROUND_SERVICE_ICON_KEY)
      } else {
        getDefaultNotificationIcon()
      }
    } catch (e: Exception) {
      android.util.Log.e("expo-location", "Could not fetch default notification icon.", e)
      getDefaultNotificationIcon()
    }

    return builder.setCategory(Notification.CATEGORY_SERVICE)
      .setSmallIcon(iconsResId)
      .build()
  }

  @TargetApi(26)
  private fun prepareChannel(id: String?) {
    val notificationManager = getSystemService(NOTIFICATION_SERVICE) as? NotificationManager
      ?: return
    val appName = applicationInfo.loadLabel(packageManager).toString()
    var channel = notificationManager.getNotificationChannel(id)
    if (channel == null) {
      channel = NotificationChannel(id, appName, NotificationManager.IMPORTANCE_LOW)
      channel.description = "Background location notification channel"
      notificationManager.createNotificationChannel(channel)
    }
  }

  /**
   * Returns the best available notification icon resource ID.
   * Prefers the `notification_icon` drawable (configured via configured via expo notifications config plugin ) over `applicationInfo.icon`. The launcher icon is
   * full-color and renders as a solid white square in notifications, since Android
   * requires small notification icons to be monochrome.
   */
  private fun getDefaultNotificationIcon(): Int {
    return mParentContext.resources.getIdentifier("notification_icon", "drawable", mParentContext.packageName)
      .takeIf { it != 0 } ?: applicationInfo.icon
  }

  private fun colorStringToInteger(color: String?): Int? {
    return try {
      Color.parseColor(color)
    } catch (e: Exception) {
      null
    }
  } //endregion

  private fun persistRideNotificationProjection(status: String, options: Bundle) {
    val key = mRidePreferenceKey ?: return
    val editor = getSharedPreferences(RIDE_SERVICE_PREFERENCES, Context.MODE_PRIVATE)
      .edit()
      .putString("$key.status", status)
    options.getString("notificationTitle")?.let { editor.putString("$key.title", it) }
    options.getString("notificationBody")?.let { editor.putString("$key.body", it) }
    options.getString("notificationColor")?.let { editor.putString("$key.color", it) }
    editor.commit()
  }

  private fun readRideNotificationProjection(): Pair<String?, Bundle>? {
    val key = mRidePreferenceKey ?: return null
    val preferences = getSharedPreferences(RIDE_SERVICE_PREFERENCES, Context.MODE_PRIVATE)
    val status = preferences.getString("$key.status", null) ?: return null
    val options = Bundle().apply {
      preferences.getString("$key.title", null)?.let { putString("notificationTitle", it) }
      preferences.getString("$key.body", null)?.let { putString("notificationBody", it) }
      preferences.getString("$key.color", null)?.let { putString("notificationColor", it) }
    }
    return status to options
  }

  private fun clearRideNotificationProjection() {
    val key = mRidePreferenceKey ?: return
    getSharedPreferences(RIDE_SERVICE_PREFERENCES, Context.MODE_PRIVATE)
      .edit()
      .remove("$key.status")
      .remove("$key.title")
      .remove("$key.body")
      .remove("$key.color")
      .apply()
  }

  companion object {
    private const val TAG = "LocationTaskService"
    private var sServiceId = 481756
    private const val RIDE_SERVICE_PREFERENCES = "expo-location-ride-service"
    private const val RIDE_CHECKING_STATUS = "checking"
    private const val RIDE_PAUSED_STATUS = "paused"
    private const val RIDE_RUNNING_STATUS = "riding"
    const val META_DATA_FOREGROUND_SERVICE_ICON_KEY: String =
      "expo.modules.location.foreground_service_icon"
  }
}
