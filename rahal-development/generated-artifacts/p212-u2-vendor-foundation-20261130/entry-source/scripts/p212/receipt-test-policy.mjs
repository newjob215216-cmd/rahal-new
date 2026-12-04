/** Disposable filesystem tests ONLY. Never imported by production or launcher. */
export const receiptTestPolicy={
 raw:{maxDepth:32,maxNodes:10000,maxEncodedObservationBytes:100000,maxArrayLength:1000,maxObjectEntries:1000},
 parser:{maxBytes:4096,maxDepth:32,maxTokens:10000,maxContainerEntries:1000,maxStringCodeUnits:4096},
 maxActiveSessions:32,maxStreamsPerSession:16,maxStreams:256,maxCoordinatorInFlight:8,maxPendingOperations:8,maxPendingBytes:800000,
 maxPreparedRecords:256,maxPreparedBytes:8000000,maxPublishedRecords:1024,maxPublishedBytes:16000000,
 maxSessionRecords:512,maxSessionBytes:12000000,maxAccountRecords:1024,maxAccountBytes:16000000,
 maxRepositoryRecords:1024,maxRepositoryBytes:16000000,recoveryPageSize:2,maxRecoveryConcurrency:1,
 operationBudgetMs:5000,drainBudgetMs:1000,recoveryBudgetMs:10000,maxMetadataRows:2048,maxWalBytes:33554432,maxDatabaseBytes:67108864,
 maxInspectionSnapshotBytes:4194304,maxInspectionScratchBytes:8388608,maxInspectionSnapshots:1,maxInspectionProcesses:1,
 maxInspectionOutputBytes:4096,maxInspectionBufferBytes:64,inspectionCopyChunkBytes:16,inspectionScratchAllowanceBytes:65536,
 inspectionLockWaitMs:100,inspectionBudgetMs:20000,inspectionLeaseBudgetMs:30000,
};
