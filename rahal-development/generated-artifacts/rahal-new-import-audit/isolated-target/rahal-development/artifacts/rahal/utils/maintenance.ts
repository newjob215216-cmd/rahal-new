export type MaintenanceSchedule = {
  id: string; motorcycleId: string; name: string; mileageInterval?: number; timeIntervalDays?: number;
  nextMileage?: number; nextAt?: string; lastCompletedMileage?: number; lastCompletedAt?: string;
  sourceLabel?: string; sourceUri?: string; isVerified: boolean; revision?: number;
};

export type MaintenanceRecord = {
  id: string; motorcycleId: string; scheduleId: string; completedAt: string; completedMileage: number;
  cost?: number; workshop?: string; notes?: string; parts?: string[]; receiptUri?: string;
  evidenceTier?: 'VERIFIED_OCR' | 'SELF_REPORTED' | null;
};

/**
 * Compatibility shape for existing completion forms. Phase 7 sends this data
 * as one canonical server completion request; it is not used to calculate a
 * next interval locally.
 */
export type CompletionInput = Omit<MaintenanceRecord, 'id' | 'motorcycleId' | 'scheduleId'> & {
  work?: string;
  severeUseConditions?: string[];
  /** One-time workshop bearer input; never include in durable mobile state. */
  workshopQrCredential?: string;
};
