package expo.modules.location.taskConsumers

import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.launch
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.yield
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class RideLifecycleControllerTest {
  @Test
  fun a_ridingStartsGpsOnlyAfterRestoreAndKeepsService() = runBlocking {
    val ride = FakeRide()
    ride.register()

    assertTrue(ride.serviceActive)
    assertFalse(ride.gpsActive)
    assertEquals(RideLifecycleState.AWAITING_RESTORE, ride.controller.state)
    assertFalse(ride.controller.isTrackingActive)

    ride.controller.restore("riding")

    assertTrue(ride.gpsActive)
    assertTrue(ride.controller.isTrackingActive)
    assertTrue(ride.serviceActive)
    assertEquals(listOf("checking", "riding"), ride.notificationStates)
  }

  @Test
  fun b_pauseWaitsForFusedRemovalAndNeverReportsWhilePausing() = runBlocking {
    val removal = CompletableDeferred<Unit>()
    val ride = FakeRide(removal)
    ride.registerAndRestoreRiding()

    var pauseReturned = false
    val pause = launch {
      ride.controller.pause()
      pauseReturned = true
    }
    yield()

    assertFalse(pauseReturned)
    assertFalse(ride.controller.canCollectLocations)
    assertFalse(ride.controller.isTrackingActive)
    assertEquals(RideLifecycleState.PAUSING, ride.controller.state)
    assertTrue(ride.serviceActive)
    assertEquals("checking", ride.notificationStates.last())

    removal.complete(Unit)
    pause.join()

    assertTrue(pauseReturned)
    assertFalse(ride.gpsActive)
    assertEquals(RideLifecycleState.PAUSED, ride.controller.state)
    assertFalse(ride.controller.isTrackingActive)
    assertEquals("paused", ride.notificationStates.last())
    assertTrue(ride.serviceActive)
  }

  @Test
  fun c_resumeRestoresTheSameTaskAndService() = runBlocking {
    val ride = FakeRide()
    ride.registerAndRestoreRiding()
    ride.controller.pause()
    val originalTaskId = ride.taskId

    ride.controller.resume()

    assertEquals(originalTaskId, ride.taskId)
    assertEquals(1, ride.serviceStarts)
    assertTrue(ride.gpsActive)
    assertEquals("riding", ride.notificationStates.last())
  }

  @Test
  fun d_stopRemovesGpsThenStopsServiceAndTask() = runBlocking {
    val ride = FakeRide()
    ride.registerAndRestoreRiding()

    ride.controller.stop()
    ride.serviceActive = false
    ride.controller.unregister()

    assertFalse(ride.gpsActive)
    assertFalse(ride.serviceActive)
    assertEquals(RideLifecycleState.NOT_RIDE, ride.controller.state)
  }

  @Test
  fun e_pausedRecreationWaitsForJournalAndDoesNotRestartGps() = runBlocking {
    val firstProcess = FakeRide()
    firstProcess.registerAndRestoreRiding()
    firstProcess.controller.pause()

    val recreatedProcess = FakeRide(serviceAlreadyRunning = true)
    recreatedProcess.register()
    assertFalse(recreatedProcess.gpsActive)
    assertEquals(RideLifecycleState.AWAITING_RESTORE, recreatedProcess.controller.state)

    recreatedProcess.controller.restore("paused")

    assertFalse(recreatedProcess.gpsActive)
    assertTrue(recreatedProcess.serviceActive)
    assertEquals("paused", recreatedProcess.notificationStates.last())
  }

  @Test
  fun f_ridingRecreationResubscribesOnlyAfterAuthoritativeRestore() = runBlocking {
    val ride = FakeRide(serviceAlreadyRunning = true)
    ride.register()

    assertFalse(ride.gpsActive)
    assertEquals(RideLifecycleState.AWAITING_RESTORE, ride.controller.state)

    ride.controller.restore("riding")

    assertTrue(ride.gpsActive)
    assertEquals("riding", ride.notificationStates.last())
  }

  @Test
  fun g_unresolvedRestoreKeepsGpsOffAndUnknownInputFailsClosed() = runBlocking {
    val ride = FakeRide()
    ride.register()

    ride.controller.restore("unresolved")

    assertFalse(ride.gpsActive)
    assertFalse(ride.controller.isTrackingActive)
    assertEquals(RideLifecycleState.AWAITING_RESTORE, ride.controller.state)
    assertEquals("checking", ride.notificationStates.last())
    assertFalse(ride.notificationStates.contains("riding"))

    var rejected = false
    try {
      ride.controller.restore("corrupt")
    } catch (_: IllegalArgumentException) {
      rejected = true
    }

    assertTrue(rejected)
    assertFalse(ride.gpsActive)
    assertEquals(RideLifecycleState.AWAITING_RESTORE, ride.controller.state)
    assertFalse(ride.notificationStates.contains("riding"))
  }

  @Test
  fun h_repeatedPauseDoesNotRemoveTwice() = runBlocking {
    val ride = FakeRide()
    ride.registerAndRestoreRiding()

    ride.controller.pause()
    ride.controller.pause()

    assertEquals(1, ride.removeRequests)
    assertTrue(ride.serviceActive)
    assertFalse(ride.gpsActive)
  }

  @Test
  fun i_repeatedResumeDoesNotStartAnotherSubscription() = runBlocking {
    val ride = FakeRide()
    ride.registerAndRestoreRiding()
    ride.controller.pause()

    ride.controller.resume()
    ride.controller.resume()

    assertEquals(2, ride.startRequests)
    assertTrue(ride.gpsActive)
    assertEquals(1, ride.serviceStarts)
  }

  @Test
  fun j_repeatedStopIsIdempotent() = runBlocking {
    val ride = FakeRide()
    ride.registerAndRestoreRiding()

    ride.controller.stop()
    ride.controller.stop()

    assertEquals(1, ride.removeRequests)
    assertEquals(RideLifecycleState.STOPPED, ride.controller.state)
  }

  private class FakeRide(
    private val removalBarrier: CompletableDeferred<Unit>? = null,
    serviceAlreadyRunning: Boolean = false
  ) {
    val taskId = "same-ride-task"
    val notificationStates = mutableListOf<String>()
    var serviceActive = serviceAlreadyRunning
    var serviceStarts = 0
    var startRequests = 0
    var removeRequests = 0
    var gpsActive = false

    val controller = RideLifecycleController(
      startLocationUpdates = {
        startRequests += 1
        gpsActive = true
      },
      removeLocationUpdates = {
        removeRequests += 1
        removalBarrier?.await()
        gpsActive = false
      },
      updateNotification = { notificationStates.add(it) }
    )

    fun register() {
      if (!serviceActive) {
        serviceStarts += 1
        serviceActive = true
      }
      controller.register(true)
      notificationStates.add("checking")
    }

    suspend fun registerAndRestoreRiding() {
      register()
      controller.restore("riding")
    }
  }
}