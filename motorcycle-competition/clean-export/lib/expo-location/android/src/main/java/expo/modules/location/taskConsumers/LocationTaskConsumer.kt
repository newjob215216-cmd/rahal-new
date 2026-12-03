package expo.modules.location.taskConsumers

import android.app.PendingIntent
import android.app.job.JobParameters
import android.app.job.JobService
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.ServiceConnection
import android.location.Location
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import android.os.PersistableBundle
import android.util.Log
import com.google.android.gms.location.FusedLocationProviderClient
import com.google.android.gms.location.LocationRequest
import com.google.android.gms.location.LocationResult
import com.google.android.gms.location.LocationServices
import com.google.android.gms.tasks.Task
import expo.modules.core.arguments.MapArguments
import expo.modules.core.arguments.ReadableArguments
import expo.modules.core.interfaces.LifecycleEventListener
import expo.modules.interfaces.taskManager.TaskConsumer
import expo.modules.interfaces.taskManager.TaskConsumerInterface
import expo.modules.interfaces.taskManager.TaskExecutionCallback
import expo.modules.interfaces.taskManager.TaskInterface
import expo.modules.interfaces.taskManager.TaskManagerUtilsInterface
import expo.modules.location.AppForegroundedSingleton
import expo.modules.location.LocationHelpers
import expo.modules.location.records.LocationOptions
import expo.modules.location.records.LocationResponse
import expo.modules.location.services.LocationTaskService
import expo.modules.location.services.LocationTaskService.ServiceBinder
import kotlin.math.abs
import kotlin.coroutines.resume
import kotlin.coroutines.resumeWithException
import kotlin.coroutines.suspendCoroutine

class LocationTaskConsumer(context: Context, taskManagerUtils: TaskManagerUtilsInterface?) : TaskConsumer(context, taskManagerUtils), TaskConsumerInterface, LifecycleEventListener {
  private var mTask: TaskInterface? = null
  private var mRegistrationGeneration = 0L
  private var mRestoreEventSent = false
  private var mServiceConnection: ServiceConnection? = null
  private var mServiceConnectionContext: Context? = null
  private var mServiceBound = false
  private val mRideLifecycleController: RideLifecycleController by lazy {
    RideLifecycleController(
      startLocationUpdates = {
        val request = startLocationUpdates()
          ?: throw IllegalStateException("Ride location subscription could not be started")
        awaitLocationTask(request)
      },
      removeLocationUpdates = { removeRideLocationUpdatesAndWait() },
      updateNotification = { state -> updateRideNotification(state) }
    )
  }
  private val mRideLifecycleEnabled: Boolean
    get() = mRideLifecycleController.enabled
  private val mRideLifecycleState: RideLifecycleState
    get() = mRideLifecycleController.state
  private var mPendingIntent: PendingIntent? = null
  private var mService: LocationTaskService? = null
  private var mLocationRequest: LocationRequest? = null
  private var mLastReportedLocation: Location? = null
  private var mDeferredDistance = 0.0
  private val mDeferredLocations: MutableList<Location> = ArrayList()

  // Apps start in foreground state; lifecycle callbacks update this after initialization
  private var mIsHostPaused = false
  private val mLocationClient: FusedLocationProviderClient by lazy {
    LocationServices.getFusedLocationProviderClient(context)
  }

  //region TaskConsumerInterface
  override fun taskType(): String {
    return "location"
  }

  override fun canReceiveCustomBroadcast(action: String): Boolean =
    mRideLifecycleEnabled && action == RideRestoreDispatcher.RIDE_RESTORE_READY_ACTION

  override fun didRegister(task: TaskInterface) {
    mRegistrationGeneration += 1
    mTask = task
    mRideLifecycleController.register(task.options["rideLifecycleEnabled"] == true)
    if (mRideLifecycleEnabled) {
      mRestoreEventSent = false
      // Registration/recreation is not authority to collect GPS. The JS task
      // must first read the scoped Ride journal and explicitly restore state.
      registerRideRestoreListener(task)
      maybeStartForegroundService()
    } else {
      startLocationUpdates()
      maybeStartForegroundService()
    }
  }

  override fun didUnregister() {
    if (mRideLifecycleEnabled) {
      val task = mTask
      if (task != null) {
        RideRestoreDispatcher.unregister(rideTaskKey(task), mRegistrationGeneration)
      }
      mRegistrationGeneration += 1
      mTask = null
      mRestoreEventSent = false
      unbindLocationServiceConnection()
    }
    stopLocationUpdates()
    stopForegroundService()
    mTask = null
    mPendingIntent = null
    mLocationRequest = null
    mRideLifecycleController.unregister()
  }

  private fun releaseLocationServiceConnection(connection: ServiceConnection) {
    val binding = if (mServiceConnection === connection) {
      val previousContext = mServiceConnectionContext
      val wasBound = mServiceBound
      mServiceConnection = null
      mServiceConnectionContext = null
      mServiceBound = false
      mService = null
      previousContext to wasBound
    } else {
      null
    }
    val bindingContext = binding?.first
    val wasBound = binding?.second == true
    if (bindingContext != null && wasBound) {
      try {
        bindingContext.unbindService(connection)
      } catch (_: IllegalArgumentException) {
        // The connection may already have been unbound by terminal Stop.
      }
    }
  }

  private fun unbindLocationServiceConnection() {
    val connection = mServiceConnection ?: return
    releaseLocationServiceConnection(connection)
  }

  override fun setOptions(options: Map<String, Any>) {
    super.setOptions(options)
    val rideLifecycleEnabled = options["rideLifecycleEnabled"] == true
    if (mRideLifecycleController.updateOptions(rideLifecycleEnabled)) {
      val task = mTask
      if (mRideLifecycleEnabled) {
        mRegistrationGeneration += 1
        mRestoreEventSent = false
        if (task != null) registerRideRestoreListener(task)
      } else if (task != null) {
        RideRestoreDispatcher.unregister(rideTaskKey(task), mRegistrationGeneration)
        mRegistrationGeneration += 1
        mRestoreEventSent = false
      }
      stopLocationUpdates()
      if (mRideLifecycleEnabled) {
        maybeStartForegroundService()
      } else {
        startLocationUpdates()
        maybeStartForegroundService()
      }
      return
    }

    if (mRideLifecycleEnabled) {
      // A paused or unresolved Ride remains unsubscribed when its task options
      // are refreshed. Only an authoritative RIDING restore can start GPS.
      if (mRideLifecycleController.isTrackingActive) {
        mRideLifecycleController.invalidateSubscription()
        stopLocationUpdates()
        val updateTask = startLocationUpdates()
        if (updateTask == null) {
          Log.e(TAG, "Ride location subscription could not be refreshed")
        } else {
          updateTask.addOnCompleteListener { completed ->
            if (completed.isSuccessful) {
              mRideLifecycleController.confirmSubscriptionActive()
            } else {
              Log.e(TAG, "Ride location subscription refresh failed", completed.exception)
            }
          }
        }
      }
      maybeStartForegroundService()
    } else {
      // Preserve upstream behavior for all generic Location tasks.
      stopLocationUpdates()
      startLocationUpdates()
      maybeStartForegroundService()
    }
  }

  override fun didReceiveBroadcast(intent: Intent) {
    if (intent.action == RideRestoreDispatcher.RIDE_RESTORE_READY_ACTION) {
      val task = mTask
      if (task != null &&
        mRideLifecycleEnabled &&
        intent.getStringExtra(RideRestoreDispatcher.EXTRA_APP_SCOPE_KEY) == task.appScopeKey &&
        intent.getStringExtra(RideRestoreDispatcher.EXTRA_TASK_NAME) == task.name) {
        sendRideRestoreRequiredEvent()
      }
      // This internal TaskService action is never a location event or a
      // request to query lastLocation.
      return
    }
    mTask ?: return
    if (!mRideLifecycleController.canCollectLocations) {
      return
    }
    val result = LocationResult.extractResult(intent)
    if (result != null) {
      handleLocationUpdate(result.locations)
    } else if (mRideLifecycleEnabled) {
      // Never substitute lastLocation for an absent Ride GPS batch.
      return
    } else {
      try {
        mLocationClient.lastLocation.addOnCompleteListener { task ->
          task.result?.let { handleLocationUpdate(listOf(it)) }
        }
      } catch (e: SecurityException) {
        Log.e(TAG, "Cannot get last location: " + e.message)
      }
    }
  }

  /**
   * Handles incoming location updates by either reporting immediately (foreground)
   * or deferring for battery optimization (background).
   */
  private fun handleLocationUpdate(locations: List<Location>) {
    if (locations.isEmpty()) return

    // Foreground: report immediately for responsive UI (matches iOS behavior)
    if (!mIsHostPaused) {
      reportLocationsImmediately(locations)
      return
    }

    // Background: use deferred buffer for battery optimization
    deferLocations(locations)
    maybeReportDeferredLocations()
  }

  override fun didExecuteJob(jobService: JobService, params: JobParameters): Boolean {
    if (!mRideLifecycleController.canCollectLocations) {
      // A job scheduled just before Pause (or process recreation) must not
      // deliver Ride points until JS has restored an authoritative RIDING state.
      jobService.jobFinished(params, false)
      return true
    }
    val data = taskManagerUtils.extractDataFromJobParams(params)
    val locationBundles = ArrayList<Bundle>()
    for (persistableLocationBundle in data) {
      val locationBundle = Bundle()
      val coordsBundle = Bundle()
      if (persistableLocationBundle != null) {
        coordsBundle.putAll(persistableLocationBundle.getPersistableBundle("coords"))
        locationBundle.putAll(persistableLocationBundle)
        locationBundle.putBundle("coords", coordsBundle)
        locationBundles.add(locationBundle)
      }
    }
    executeTaskWithLocationBundles(locationBundles) { jobService.jobFinished(params, false) }

    // Returning `true` indicates that the job is still running, but in async mode.
    // In that case we're obligated to call `jobService.jobFinished` as soon as the async block finishes.
    return true
  }

  //region private
  private fun startLocationUpdates(): Task<Void>? {
    if (mRideLifecycleEnabled && mRideLifecycleState != RideLifecycleState.RIDING) {
      return null
    }
    val context = context ?: run {
      Log.w(TAG, "The context has been abandoned")
      return null
    }

    if (!LocationHelpers.isAnyProviderAvailable(context)) {
      Log.w(TAG, "There is no location provider available")
      return null
    }
    val task = mTask ?: run {
      Log.w(TAG, "Could not find a location task for the location update")
      return null
    }
    mLocationRequest = LocationHelpers.prepareLocationRequest(LocationOptions(task.options))
    mPendingIntent = preparePendingIntent()

    val locationRequest = mLocationRequest ?: run {
      Log.w(TAG, "Could not find a location request for the location update")
      return null
    }
    val intent = mPendingIntent ?: run {
      Log.w(TAG, "Could not find intent for the location update")
      return null
    }

    try {
      return mLocationClient.requestLocationUpdates(locationRequest, intent)
    } catch (e: SecurityException) {
      Log.w(TAG, "Location request has been rejected.", e)
      return null
    }
  }

  private fun stopLocationUpdates() {
    mPendingIntent?.let {
      mLocationClient.removeLocationUpdates(it)
      it.cancel()
    }
    if (mRideLifecycleEnabled) {
      mDeferredLocations.clear()
      mDeferredDistance = 0.0
    }
  }

  private fun maybeStartForegroundService() {
    // Foreground service is available as of Android Oreo.
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
      if (mRideLifecycleEnabled) {
        Log.w(TAG, "Ride lifecycle requires an Android foreground location service")
      }
      return
    }
    if (!AppForegroundedSingleton.isForegrounded && !mRideLifecycleEnabled) {
      Log.w(TAG, "Foreground location task cannot be started while the app is in the background!")
      return
    }
    val task = mTask ?: run {
      Log.w(TAG, "Location task is null")
      return
    }
    val options: ReadableArguments = MapArguments(task.options)
    val useForegroundService = shouldUseForegroundService(task.options)
    if (mRideLifecycleEnabled && !useForegroundService) {
      Log.e(TAG, "Ride lifecycle task has no foregroundService options")
      return
    }

    // Service is already running, but the task has been registered again without `foregroundService` option.
    if (mService != null && !useForegroundService) {
      stopForegroundService()
      return
    }

    // Service is not running and the user don't want to start foreground service.
    if (!useForegroundService) {
      return
    }

    // Foreground service is requested but not running.
    if (mService == null) {
      if (mServiceConnection != null) {
        return
      }
      val serviceIntent = Intent(context, LocationTaskService::class.java)
      val extras = Bundle()
      val serviceOptions = options.getArguments(FOREGROUND_SERVICE_KEY).toBundle()

      // extras param name is appId for legacy reasons
      extras.putString("appId", task.appScopeKey)
      extras.putString("taskName", task.name)
      extras.putBoolean("killService", serviceOptions.getBoolean("killServiceOnDestroy", false))
      extras.putBoolean("rideLifecycleEnabled", mRideLifecycleEnabled)
      extras.putBundle("foregroundServiceOptions", serviceNotificationOptions(serviceOptions))
      serviceIntent.putExtras(extras)
      val isForeground = AppForegroundedSingleton.isForegrounded
      val generation = mRegistrationGeneration
      val rideLifecycleAtBind = mRideLifecycleEnabled
      lateinit var connection: ServiceConnection
      connection = object : ServiceConnection {
        override fun onServiceConnected(name: ComponentName, service: IBinder) {
          val connectedService = (service as? ServiceBinder)?.service ?: return
          if ((rideLifecycleAtBind || mRideLifecycleEnabled) &&
            (generation != mRegistrationGeneration || mTask == null)) {
            releaseLocationServiceConnection(connection)
            if (mTask == null) {
              connectedService.stop()
            } else {
              // A new registration superseded this bind. Re-run using its
              // options/generation rather than invoking the stale callback.
              maybeStartForegroundService()
            }
            return
          }
          mService = connectedService
          connectedService.setParentContext(context)
          // In the background, bind without AUTO_CREATE. A restored,
          // already-running foreground service may reconnect; never attempt a
          // new FGS start there. The service/consumer dispatcher sends restore
          // only once the service itself has reached foreground state.
          if (isForeground || connectedService.isForegroundServiceActive()) {
            if (mRideLifecycleEnabled) {
              connectedService.updateRideLifecycleStatus(rideNotificationState(), serviceOptions)
            } else {
              connectedService.startForeground(serviceOptions)
            }
          } else {
            Log.w(TAG, "Ride restore is waiting for an active foreground service")
          }
        }

        override fun onServiceDisconnected(name: ComponentName) {
          if (mServiceConnection === connection) {
            mService = null
          }
        }
      }
      mServiceConnection = connection
      mServiceConnectionContext = context
      if (isForeground) {
        context.startForegroundService(serviceIntent)
      }
      val bindFlags = if (isForeground) Context.BIND_AUTO_CREATE else 0
      val bound = context.bindService(
        serviceIntent,
        connection,
        bindFlags
      )
      mServiceBound = bound
      if (!bound) {
        releaseLocationServiceConnection(connection)
        Log.w(TAG, "Could not bind to the location foreground service")
      }
    } else {
      // Restart the service with new service options.
      val serviceOptions = options.getArguments(FOREGROUND_SERVICE_KEY).toBundle()
      val service = mService
      if (service != null && (AppForegroundedSingleton.isForegrounded || service.isForegroundServiceActive())) {
        if (mRideLifecycleEnabled) {
          service.updateRideLifecycleStatus(rideNotificationState(), serviceOptions)
        } else {
          service.startForeground(serviceOptions)
        }
      } else {
        Log.w(TAG, "Ride restore is waiting for an active foreground service")
      }
    }
  }

  fun onHostForegrounded() {
    if (!mRideLifecycleEnabled) return
    maybeStartForegroundService()
    if (mRideLifecycleState == RideLifecycleState.AWAITING_RESTORE &&
      mService?.isForegroundServiceActive() == true) {
      // TaskManager is now active in the host runtime. This is a safe retry if
      // service-side TaskManager provider initialization previously failed.
      sendRideRestoreRequiredEvent()
    }
  }

  fun isRideLifecycleTask(taskName: String): Boolean =
    mRideLifecycleEnabled && mTask?.name == taskName

  fun isRideTrackingActive(taskName: String): Boolean =
    mTask?.name == taskName && mRideLifecycleController.isTrackingActive

  private fun registerRideRestoreListener(task: TaskInterface) {
    val generation = mRegistrationGeneration
    val taskKey = rideTaskKey(task)
    RideRestoreDispatcher.register(taskKey, generation) { service ->
      if (generation == mRegistrationGeneration &&
        mTask === task &&
        mRideLifecycleEnabled &&
        mRideLifecycleState == RideLifecycleState.AWAITING_RESTORE) {
        mService = service
        service.setParentContext(context.applicationContext)
      }
    }
  }

  private fun rideTaskKey(task: TaskInterface): String =
    "${task.appScopeKey}|${task.name}"

  suspend fun pauseRideLocationUpdatesAsync() {
    mRideLifecycleController.pause()
  }

  suspend fun resumeRideLocationUpdates() {
    mRideLifecycleController.resume()
  }

  suspend fun restoreRideLocationUpdates(state: String) {
    mRideLifecycleController.restore(state)
  }

  suspend fun stopRideLocationUpdatesAndWait() {
    mRideLifecycleController.stop()
  }

  private suspend fun removeRideLocationUpdatesAndWait() {
    // PendingIntent registrations survive process death. Recreate the same
    // identity so unresolved/paused restoration can remove an old subscription
    // even though this consumer has not started one in the current process.
    val pendingIntent = mPendingIntent ?: if (mRideLifecycleEnabled && mTask != null) {
      preparePendingIntent()
    } else {
      null
    }
    if (pendingIntent != null) {
      val removal = mLocationClient.removeLocationUpdates(pendingIntent)
      awaitLocationTask(removal)
      if (mPendingIntent == null || mPendingIntent === pendingIntent) {
        mPendingIntent = null
        pendingIntent.cancel()
      }
    }
    mDeferredLocations.clear()
    mDeferredDistance = 0.0
  }

  private suspend fun awaitLocationTask(task: Task<Void>) {
    suspendCoroutine<Unit> { continuation ->
      task.addOnCompleteListener { completed ->
        if (completed.isSuccessful) {
          continuation.resume(Unit)
        } else {
          continuation.resumeWithException(
            completed.exception ?: IllegalStateException("Fused location operation failed")
          )
        }
      }
    }
  }

  private fun updateRideNotification(state: String) {
    val task = mTask ?: return
    val serviceOptions = MapArguments(task.options)
      .getArguments(FOREGROUND_SERVICE_KEY)
      .toBundle()
    mService?.updateRideLifecycleStatus(state, serviceOptions)
  }

  private fun rideNotificationState(): String = when (mRideLifecycleState) {
    RideLifecycleState.RIDING -> "riding"
    RideLifecycleState.PAUSED -> "paused"
    else -> "checking"
  }

  private fun serviceNotificationOptions(options: Bundle): Bundle {
    val safeOptions = Bundle(options)
    if (mRideLifecycleEnabled && rideNotificationState() != "riding") {
      safeOptions.putString("notificationTitle", "Ride status checking")
      safeOptions.putString(
        "notificationBody",
        "GPS recording is paused until saved Ride status is confirmed."
      )
    }
    return safeOptions
  }

  private fun sendRideRestoreRequiredEvent() {
    val task = mTask ?: return
    if (!mRideLifecycleEnabled ||
      mRideLifecycleState != RideLifecycleState.AWAITING_RESTORE ||
      mRestoreEventSent) return
    val data = Bundle().apply {
      putString("rideLifecycleEvent", RIDE_RESTORE_REQUIRED_EVENT)
    }
    mRestoreEventSent = true
    try {
      task.execute(data, null)
    } catch (error: Exception) {
      mRestoreEventSent = false
      Log.e(TAG, "Could not enqueue Ride restore-required event", error)
    }
  }

  private fun stopForegroundService() {
    val service = mService
    if (service != null) {
      service.stop()
    } else if (mRideLifecycleEnabled) {
      context?.let { it.stopService(Intent(it, LocationTaskService::class.java)) }
    }
  }

  /**
   * Reports locations immediately without deferred batching.
   * Used in foreground mode to provide responsive location updates (matches iOS behavior).
   */
  private fun reportLocationsImmediately(locations: List<Location>) {
    if (locations.isEmpty()) return
    val context = context.applicationContext
    val data: MutableList<PersistableBundle> = ArrayList()
    var lastReported: Location? = null
    for (location in locations) {
      val timestamp = location.time
      // Some devices may broadcast the same location multiple times (mostly twice)
      // so we're filtering out these locations.
      if (timestamp > sLastTimestamp) {
        val bundle = LocationResponse(location).toBundle(PersistableBundle::class.java)
        data.add(bundle)
        sLastTimestamp = timestamp
        lastReported = location
      }
    }
    if (data.isNotEmpty()) {
      mLastReportedLocation = lastReported
      taskManagerUtils.scheduleJob(context, mTask, data)
    }
  }

  private fun deferLocations(locations: List<Location>) {
    val size = mDeferredLocations.size
    var lastLocation = if (size > 0) mDeferredLocations[size - 1] else mLastReportedLocation
    for (location in locations) {
      if (lastLocation != null) {
        mDeferredDistance += abs(location.distanceTo(lastLocation)).toDouble()
      }
      lastLocation = location
    }
    mDeferredLocations.addAll(locations)
  }

  private fun maybeReportDeferredLocations() {
    if (!shouldReportDeferredLocations()) {
      return
    }
    val context = context.applicationContext
    val data: MutableList<PersistableBundle> = ArrayList()
    for (location in mDeferredLocations) {
      val timestamp = location.time

      // Some devices may broadcast the same location multiple times (mostly twice) so we're filtering out these locations,
      // so only one location at the specific timestamp can schedule a job.
      if (timestamp > sLastTimestamp) {
        val bundle = LocationResponse(location).toBundle(PersistableBundle::class.java)
        data.add(bundle)
        sLastTimestamp = timestamp
      }
    }
    if (data.isNotEmpty()) {
      // Save last reported location, reset the distance and clear a list of locations.
      mLastReportedLocation = mDeferredLocations[mDeferredLocations.size - 1]
      mDeferredDistance = 0.0
      mDeferredLocations.clear()

      // Schedule new job.
      taskManagerUtils.scheduleJob(context, mTask, data)
    }
  }

  private fun shouldReportDeferredLocations(): Boolean {
    val task = mTask ?: return false
    if (mDeferredLocations.isEmpty()) {
      return false
    }
    if (!mIsHostPaused) {
      // Don't defer location updates when the activity is in foreground state.
      return true
    }
    val oldestLocation = mLastReportedLocation ?: mDeferredLocations[0]
    val newestLocation = mDeferredLocations[mDeferredLocations.size - 1]
    val distance = (task.options["deferredUpdatesDistance"] as? Number)?.toDouble() ?: 0.0
    val interval = (task.options["deferredUpdatesInterval"] as? Number)?.toLong() ?: 0L
    return newestLocation.time - oldestLocation.time >= interval && mDeferredDistance >= distance
  }

  private fun preparePendingIntent(): PendingIntent {
    return taskManagerUtils.createTaskIntent(context, mTask)
  }

  private fun executeTaskWithLocationBundles(locationBundles: ArrayList<Bundle>, callback: TaskExecutionCallback) {
    if (locationBundles.isNotEmpty() && mTask != null) {
      val data = Bundle()
      data.putParcelableArrayList("locations", locationBundles)
      mTask?.execute(data, null, callback)
    } else {
      callback.onFinished(null)
    }
  }

  override fun onHostResume() {
    mIsHostPaused = false
    maybeReportDeferredLocations()
  }

  override fun onHostPause() {
    mIsHostPaused = true
  }

  override fun onHostDestroy() {
    mIsHostPaused = true
  } //endregion

  companion object {
    private const val TAG = "LocationTaskConsumer"
    private const val FOREGROUND_SERVICE_KEY = "foregroundService"
    const val RIDE_RESTORE_REQUIRED_EVENT = "restore-required"
    private var sLastTimestamp: Long = 0
    fun shouldUseForegroundService(options: Map<String?, Any?>): Boolean {
      return options.containsKey(FOREGROUND_SERVICE_KEY)
    }
  }
}
