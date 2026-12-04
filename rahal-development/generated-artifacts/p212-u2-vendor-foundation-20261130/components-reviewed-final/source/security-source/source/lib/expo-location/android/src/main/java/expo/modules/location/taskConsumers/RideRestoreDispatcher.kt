package expo.modules.location.taskConsumers

import android.util.Log
import expo.modules.location.services.LocationTaskService

/**
 * In-process rendezvous that lets a restored Ride consumer adopt the already
 * foregrounded service instance. Restore-required itself is dispatched through
 * TaskService's internal custom-action path so this service can initialize
 * TaskManager when necessary.
 */
internal object RideRestoreDispatcher {
  const val RIDE_RESTORE_READY_ACTION = "expo.modules.location.RIDE_RESTORE_READY"
  const val EXTRA_APP_SCOPE_KEY = "expo.modules.location.extra.APP_SCOPE_KEY"
  const val EXTRA_TASK_NAME = "expo.modules.location.extra.TASK_NAME"

  private val handshake = ForegroundServiceRestoreHandshake<LocationTaskService> { error ->
    Log.e(TAG, "Could not dispatch Ride restore-required event", error)
  }

  fun register(taskKey: String, generation: Long, callback: (LocationTaskService) -> Unit) =
    handshake.register(taskKey, generation, callback)

  fun serviceForegrounded(taskKey: String, service: LocationTaskService) =
    handshake.serviceForegrounded(taskKey, service)

  fun serviceStopped(taskKey: String) = handshake.serviceStopped(taskKey)

  fun unregister(taskKey: String, generation: Long) = handshake.unregister(taskKey, generation)

  private const val TAG = "RideRestoreDispatcher"
}
