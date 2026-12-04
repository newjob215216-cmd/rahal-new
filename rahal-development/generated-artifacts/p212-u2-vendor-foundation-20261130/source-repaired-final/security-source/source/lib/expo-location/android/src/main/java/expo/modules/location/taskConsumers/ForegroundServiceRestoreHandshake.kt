package expo.modules.location.taskConsumers

/**
 * Generic in-process readiness handshake, separated so the redelivery race can
 * be unit tested without Android Service/Robolectric dependencies.
 */
internal class ForegroundServiceRestoreHandshake<T>(
  private val onCallbackError: (Throwable) -> Unit
) {
  private data class Registration<T>(
    val generation: Long,
    val callback: (T) -> Unit,
    var delivered: Boolean = false
  )

  private val lock = Any()
  private val readyServices = mutableMapOf<String, T>()
  private val registrations = mutableMapOf<String, Registration<T>>()

  fun register(taskKey: String, generation: Long, callback: (T) -> Unit) {
    val registration = Registration(generation, callback)
    synchronized(lock) {
      registrations[taskKey] = registration
    }
    dispatchIfReady(taskKey, registration)
  }

  fun serviceForegrounded(taskKey: String, service: T) {
    val registration = synchronized(lock) {
      readyServices[taskKey] = service
      registrations[taskKey]
    } ?: return
    dispatchIfReady(taskKey, registration)
  }

  fun serviceStopped(taskKey: String) {
    synchronized(lock) {
      readyServices.remove(taskKey)
      registrations[taskKey]?.delivered = false
    }
  }

  fun unregister(taskKey: String, generation: Long) {
    synchronized(lock) {
      if (registrations[taskKey]?.generation == generation) {
        registrations.remove(taskKey)
      }
      readyServices.remove(taskKey)
    }
  }

  private fun dispatchIfReady(taskKey: String, registration: Registration<T>) {
    val service = synchronized(lock) {
      val readyService = readyServices[taskKey]
      if (readyService == null || registrations[taskKey] !== registration || registration.delivered) {
        null
      } else {
        registration.delivered = true
        readyService
      }
    } ?: return

    try {
      registration.callback(service)
    } catch (error: Throwable) {
      synchronized(lock) {
        if (registrations[taskKey] === registration) {
          registration.delivered = false
        }
      }
      onCallbackError(error)
    }
  }
}
