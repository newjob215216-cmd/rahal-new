import {
  applySpeedHysteresis,
  calculateSmoothedSpeedKmh,
  normalizeLocationSample,
  type LocationConsumer,
  type LocationPriority,
  type LocationSample,
} from './locationDomain.ts';

export type ForegroundLocationWatcher = { remove: () => void } | (() => void);
export type ForegroundLocationAdapter = {
  createWatcher: (options: { priority: LocationPriority; onSample: (sample: LocationSample) => void; onError?: (error: unknown) => void }) =>
    ForegroundLocationWatcher | Promise<ForegroundLocationWatcher>;
};
export type LocationControllerSnapshot = {
  sample: LocationSample | null;
  speedKmh: number;
  highSpeed: boolean;
  priority: LocationPriority;
  consumers: Readonly<Record<LocationConsumer, number>>;
  watching: boolean;
  error: unknown | null;
  attempts: number;
};

type Listener = (snapshot: LocationControllerSnapshot) => void;
const emptyConsumers = (): Record<LocationConsumer, number> => ({ map: 0, ride: 0, navigation: 0 });

function removeWatcher(watcher: ForegroundLocationWatcher | null) {
  if (!watcher) return;
  if (typeof watcher === 'function') watcher();
  else watcher.remove();
}

export class ForegroundLocationController {
  private readonly adapter: ForegroundLocationAdapter;
  private readonly listeners = new Set<Listener>();
  private consumers = emptyConsumers();
  private watcher: ForegroundLocationWatcher | null = null;
  private watcherGeneration = 0;
  private sample: LocationSample | null = null;
  private smoothedSpeed = 0;
  private highSpeed = false;
  private requestedPriority: LocationPriority = 'balanced';
  private actualPriority: LocationPriority = 'balanced';
  private startPromise: Promise<void> | null = null;
  private highPriorityConsumers = 0;
  private watchError: unknown | null = null;
  private attempts = 0;
  private cachedSnapshot = this.snapshot();

  constructor(adapter: ForegroundLocationAdapter) { this.adapter = adapter; }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    listener(this.cachedSnapshot);
    return () => this.listeners.delete(listener);
  }
  acquire(consumer: LocationConsumer, priority: LocationPriority = consumer === 'navigation' || consumer === 'ride' ? 'high' : 'balanced') {
    this.consumers[consumer] += 1;
    if (priority === 'high') this.highPriorityConsumers += 1;
    this.requestedPriority = this.priorityForConsumers();
    this.reconcileSafely();
    let released = false;
    return () => {
      if (released) return;
      released = true;
      this.consumers[consumer] = Math.max(0, this.consumers[consumer] - 1);
      if (priority === 'high') this.highPriorityConsumers = Math.max(0, this.highPriorityConsumers - 1);
      this.requestedPriority = this.priorityForConsumers();
      this.reconcileSafely();
    };
  }
  getSnapshot() { return this.cachedSnapshot; }
  get currentSample() { return this.sample; }
  reset() {
    this.sample = null; this.smoothedSpeed = 0; this.highSpeed = false;
    this.watchError = null;
    this.attempts = 0;
    this.emit();
  }
  dispose() {
    this.consumers = emptyConsumers();
    this.highPriorityConsumers = 0;
    this.watcherGeneration++;
    removeWatcher(this.watcher);
    this.watcher = null;
    this.startPromise = null;
    this.watchError = null;
    this.attempts = 0;
    this.emit();
  }
  private priorityForConsumers(): LocationPriority {
    if (this.highPriorityConsumers > 0) return 'high';
    return 'balanced';
  }
  private reconcileSafely() {
    void this.reconcile().catch((error: unknown) => {
      this.handleFailure(error);
    });
  }
  private handleFailure(error: unknown) {
    this.watchError = error;
    this.attempts += 1;
    this.watcher = null;
    this.emit();
  }
  private handleWatcherError(error: unknown, generation: number) {
    if (generation !== this.watcherGeneration) return;
    this.watcherGeneration++;
    const failedWatcher = this.watcher;
    this.watcher = null;
    removeWatcher(failedWatcher);
    this.handleFailure(error);
  }
  async retry(): Promise<void> {
    if (this.consumers.map + this.consumers.ride + this.consumers.navigation === 0) return;
    if (this.startPromise) {
      await this.startPromise.catch(() => undefined);
      return;
    }
    this.watchError = null;
    this.emit();
    await this.reconcile().catch((error: unknown) => this.handleFailure(error));
  }
  private async reconcile() {
    if (this.consumers.map + this.consumers.ride + this.consumers.navigation === 0) {
      this.watcherGeneration++;
      removeWatcher(this.watcher); this.watcher = null; this.startPromise = null;
      this.watchError = null;
      this.attempts = 0;
      this.emit(); return;
    }
    // A pending creation is the single owner of the watcher. A later acquire
    // only changes demand; it must not start a second native watcher.
    if (this.startPromise) {
      await this.startPromise;
      if (this.consumers.map + this.consumers.ride + this.consumers.navigation > 0 &&
          this.actualPriority !== this.requestedPriority) this.reconcileSafely();
      return;
    }
    if (this.watcher && this.actualPriority === this.requestedPriority) return;
    const generation = ++this.watcherGeneration;
    const previous = this.watcher;
    this.watcher = null; removeWatcher(previous);
    const started = (async () => {
      // Let synchronous acquire calls settle before touching the platform.
      // This coalesces map + ride/navigation demand into one creation.
      await Promise.resolve();
      if (generation !== this.watcherGeneration) return;
      // Capture only when creation is actually invoked. Synchronous acquires
      // before this point are coalesced; later changes reconcile on resolve.
      const startupPriority = this.requestedPriority;
      this.actualPriority = startupPriority;
      let creationError: unknown | null = null;
      const watcher = await this.adapter.createWatcher({
        priority: startupPriority,
        onSample: (raw) => {
          if (generation === this.watcherGeneration) this.receive(raw);
        },
        onError: (error) => {
          creationError = error;
          this.handleWatcherError(error, generation);
        },
      });
      // Adapters may report a synchronous failure before returning their
      // handle. Do not publish that failed handle as an active watcher.
      if (creationError != null) {
        removeWatcher(watcher);
        if (generation === this.watcherGeneration) this.handleFailure(creationError);
        return;
      }
      if (generation !== this.watcherGeneration ||
          this.consumers.map + this.consumers.ride + this.consumers.navigation === 0 ||
          this.requestedPriority !== startupPriority) {
        removeWatcher(watcher); return;
      }
      this.actualPriority = startupPriority;
      this.watchError = null;
      this.watcher = watcher; this.emit();
    })().finally(() => { if (this.startPromise === started) this.startPromise = null; });
    this.startPromise = started;
    await started;
  }
  private receive(raw: LocationSample) {
    const sample = normalizeLocationSample(raw);
    if (!sample) return;
    this.sample = sample;
    this.attempts = 0;
    this.watchError = null;
    this.smoothedSpeed = calculateSmoothedSpeedKmh(this.smoothedSpeed, sample);
    this.highSpeed = applySpeedHysteresis(this.highSpeed, this.smoothedSpeed);
    this.emit();
  }
  private snapshot(): LocationControllerSnapshot {
    return { sample: this.sample, speedKmh: this.smoothedSpeed, highSpeed: this.highSpeed,
      priority: this.actualPriority, consumers: { ...this.consumers }, watching: this.watcher != null,
      error: this.watchError, attempts: this.attempts };
  }
  private emit() {
    this.cachedSnapshot = this.snapshot();
    this.listeners.forEach((listener) => listener(this.cachedSnapshot));
  }
}

export function createForegroundLocationController(adapter: ForegroundLocationAdapter) {
  return new ForegroundLocationController(adapter);
}