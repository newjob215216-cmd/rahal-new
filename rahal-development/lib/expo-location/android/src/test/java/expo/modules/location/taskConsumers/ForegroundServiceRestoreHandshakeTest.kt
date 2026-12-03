package expo.modules.location.taskConsumers

import org.junit.Assert.assertEquals
import org.junit.Test

class ForegroundServiceRestoreHandshakeTest {
  @Test
  fun serviceRedeliveryBeforeConsumerRegistrationIsRemembered() {
    val handshake = ForegroundServiceRestoreHandshake<String> { throw AssertionError(it) }
    val received = mutableListOf<String>()

    handshake.serviceForegrounded("scope|ride", "redelivered-service")
    handshake.register("scope|ride", 1L) { received.add(it) }

    assertEquals(listOf("redelivered-service"), received)
  }

  @Test
  fun consumerRegistrationBeforeServiceRedeliveryDispatchesOnReadiness() {
    val handshake = ForegroundServiceRestoreHandshake<String> { throw AssertionError(it) }
    val received = mutableListOf<String>()

    handshake.register("scope|ride", 1L) { received.add(it) }
    handshake.serviceForegrounded("scope|ride", "redelivered-service")

    assertEquals(listOf("redelivered-service"), received)
  }

  @Test
  fun oneServiceReadinessDispatchesOnlyOncePerRegistration() {
    val handshake = ForegroundServiceRestoreHandshake<String> { throw AssertionError(it) }
    val received = mutableListOf<String>()

    handshake.register("scope|ride", 1L) { received.add(it) }
    handshake.serviceForegrounded("scope|ride", "service")
    handshake.serviceForegrounded("scope|ride", "service")

    assertEquals(listOf("service"), received)
  }

  @Test
  fun stopAndGenerationChangePreventStaleRestoreDispatch() {
    val handshake = ForegroundServiceRestoreHandshake<String> { throw AssertionError(it) }
    val received = mutableListOf<String>()

    handshake.register("scope|ride", 1L) { received.add(it) }
    handshake.unregister("scope|ride", 1L)
    handshake.serviceForegrounded("scope|ride", "stopped-service")
    handshake.register("scope|ride", 2L) { received.add(it) }
    handshake.unregister("scope|ride", 1L)
    handshake.serviceForegrounded("scope|ride", "new-service")

    assertEquals(listOf("new-service"), received)
  }
}