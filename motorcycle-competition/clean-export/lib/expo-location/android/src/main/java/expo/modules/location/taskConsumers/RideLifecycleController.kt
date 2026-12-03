package expo.modules.location.taskConsumers

import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock

internal enum class RideLifecycleState {
  NOT_RIDE,
  AWAITING_RESTORE,
  RIDING,
  PAUSING,
  PAUSED,
  STOPPED
}

/**
 * Small state gate for Ride-only location/service operations. The scoped JS
 * journal remains authoritative; this controller only gates native GPS work.
 */
internal class RideLifecycleController(
  private val startLocationUpdates: suspend () -> Unit,
  private val removeLocationUpdates: suspend () -> Unit,
  private val updateNotification: (String) -> Unit
) {
  private val mutex = Mutex()

  @Volatile
  var enabled: Boolean = false
    private set

  @Volatile
  var state: RideLifecycleState = RideLifecycleState.NOT_RIDE
    private set

  @Volatile
  var subscriptionActive: Boolean = false
    private set

  val canCollectLocations: Boolean
    get() = !enabled || (state == RideLifecycleState.RIDING && subscriptionActive)

  val isTrackingActive: Boolean
    get() = enabled && state == RideLifecycleState.RIDING && subscriptionActive

  fun invalidateSubscription() {
    subscriptionActive = false
  }

  fun confirmSubscriptionActive() {
    if (enabled && state == RideLifecycleState.RIDING) {
      subscriptionActive = true
    }
  }

  fun register(rideLifecycleEnabled: Boolean) {
    enabled = rideLifecycleEnabled
    subscriptionActive = false
    state = if (rideLifecycleEnabled) {
      RideLifecycleState.AWAITING_RESTORE
    } else {
      RideLifecycleState.NOT_RIDE
    }
  }

  fun updateOptions(rideLifecycleEnabled: Boolean): Boolean {
    if (enabled == rideLifecycleEnabled) return false
    register(rideLifecycleEnabled)
    return true
  }

  fun unregister() {
    enabled = false
    subscriptionActive = false
    state = RideLifecycleState.NOT_RIDE
  }

  suspend fun pause() = mutex.withLock {
    requireEnabled()
    if (state == RideLifecycleState.PAUSED) return@withLock
    if (state != RideLifecycleState.RIDING && state != RideLifecycleState.PAUSING) {
      throw IllegalStateException("Ride task is not currently riding")
    }
    state = RideLifecycleState.PAUSING
    updateNotification("checking")
    // Do not resolve Pause until FusedLocationProvider confirms removal.
    removeLocationUpdates()
    subscriptionActive = false
    state = RideLifecycleState.PAUSED
    updateNotification("paused")
  }

  suspend fun resume() = mutex.withLock {
    requireEnabled()
    if (state == RideLifecycleState.RIDING && subscriptionActive) return@withLock
    if (state != RideLifecycleState.PAUSED &&
      !(state == RideLifecycleState.RIDING && !subscriptionActive)) {
      throw IllegalStateException("Ride task is not currently paused")
    }
    state = RideLifecycleState.RIDING
    subscriptionActive = false
    try {
      startLocationUpdates()
      subscriptionActive = true
      updateNotification("riding")
    } catch (error: Exception) {
      state = RideLifecycleState.PAUSING
      try {
        removeLocationUpdates()
        subscriptionActive = false
        state = RideLifecycleState.PAUSED
        updateNotification("paused")
      } catch (removeError: Exception) {
        error.addSuppressed(removeError)
        updateNotification("checking")
      }
      throw error
    }
  }

  suspend fun restore(authoritativeState: String) = mutex.withLock {
    requireEnabled()
    when (authoritativeState) {
      "riding" -> {
        if (state == RideLifecycleState.RIDING && subscriptionActive) return@withLock
        val priorState = state
        state = RideLifecycleState.RIDING
        subscriptionActive = false
        try {
          startLocationUpdates()
          subscriptionActive = true
          updateNotification("riding")
        } catch (error: Exception) {
          state = RideLifecycleState.PAUSING
          try {
            removeLocationUpdates()
            subscriptionActive = false
            state = priorState
            updateNotification("checking")
          } catch (removeError: Exception) {
            error.addSuppressed(removeError)
            updateNotification("checking")
          }
          throw error
        }
      }
      "paused" -> {
        if (state == RideLifecycleState.PAUSED) return@withLock
        state = RideLifecycleState.PAUSING
        updateNotification("checking")
        removeLocationUpdates()
        subscriptionActive = false
        state = RideLifecycleState.PAUSED
        updateNotification("paused")
      }
      "unresolved" -> {
        state = RideLifecycleState.PAUSING
        updateNotification("checking")
        removeLocationUpdates()
        subscriptionActive = false
        state = RideLifecycleState.AWAITING_RESTORE
      }
      else -> throw IllegalArgumentException("Unsupported Ride lifecycle state: $authoritativeState")
    }
  }

  suspend fun stop() = mutex.withLock {
    if (!enabled || state == RideLifecycleState.STOPPED) return@withLock
    state = RideLifecycleState.PAUSING
    updateNotification("checking")
    removeLocationUpdates()
    subscriptionActive = false
    state = RideLifecycleState.STOPPED
  }

  private fun requireEnabled() {
    if (!enabled) {
      throw IllegalStateException("Ride lifecycle is not enabled for this task")
    }
  }
}