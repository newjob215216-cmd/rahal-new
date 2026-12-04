import type { Policy } from './model.ts';
import { A24_U2_ENVELOPE } from './inspectionEnvelopeA24.node.ts';
/** Disposable qualification configuration only; not product capacity. */
export const A24_FIXTURE_POLICY={
  raw:{maxDepth:32,maxNodes:10000,maxEncodedObservationBytes:100000,maxArrayLength:1000,maxObjectEntries:1000},
  parser:{maxBytes:100000,maxDepth:128,maxTokens:50000,maxContainerEntries:2000,maxStringCodeUnits:50000},
  maxActiveSessions:32,maxStreamsPerSession:16,maxStreams:256,maxCoordinatorInFlight:8,maxPendingOperations:8,maxPendingBytes:800000,
  maxPreparedRecords:256,maxPreparedBytes:8000000,maxPublishedRecords:1024,maxPublishedBytes:16000000,
  maxSessionRecords:512,maxSessionBytes:12000000,maxAccountRecords:1024,maxAccountBytes:16000000,
  maxRepositoryRecords:1024,maxRepositoryBytes:16000000,recoveryPageSize:2,maxRecoveryConcurrency:1,
  operationBudgetMs:5000,drainBudgetMs:1000,recoveryBudgetMs:10000,maxMetadataRows:2048,maxWalBytes:33554432,maxDatabaseBytes:67108864,
  maxInspectionSnapshotBytes:4194304,maxInspectionScratchBytes:8388608,maxInspectionSnapshots:1,maxInspectionProcesses:1,
  maxInspectionOutputBytes:Number(A24_U2_ENVELOPE.maximumFrame),maxInspectionBufferBytes:65536,
  inspectionCopyChunkBytes:65536,inspectionScratchAllowanceBytes:65536,
  inspectionLockWaitMs:100,inspectionBudgetMs:20000,inspectionLeaseBudgetMs:30000,
} satisfies Policy;
