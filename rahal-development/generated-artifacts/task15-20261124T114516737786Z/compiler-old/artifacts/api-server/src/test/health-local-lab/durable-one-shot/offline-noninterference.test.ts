// Database-free command-boundary control; never adds an offline authority field.
import {it,expect} from "vitest";
import {serializeRideOperation} from "../../../../../rahal/lib/rideOutbox";
it("real offline ride serializer preserves replay identity, not Health authority",()=>{
 const operation:any={
  id:"ride-1",kind:"ride",operationId:"original-operation",clearEpoch:7,createdAt:1,
  value:{id:"ride-1",motorcycleId:"motorcycle-1",clientRequestId:"original-operation",
   startedAt:"2026-01-01T00:00:00.000Z",endedAt:"2026-01-01T00:01:00.000Z",
   distanceKm:1,durationSeconds:60,route:[],syncStatus:"pending",
   lease:"spent-lease",tag:"not-authority",healthPrototypeBoundary:{},authority:{state:"UNKNOWN"}},
  lease:"spent-lease",authority:{state:"UNKNOWN"},
 };
 const first=serializeRideOperation(operation),again=serializeRideOperation(operation);
 expect(first).toEqual(again);
 const body=JSON.parse(first.options.body);
 expect(first.url).toBe("/api/sync/mutate");
 expect(body.operationId).toBe("original-operation");expect(body.clearEpoch).toBe(7);
 expect(first.options.body).not.toContain("spent-lease");
 expect(first.options.body).not.toContain("UNKNOWN");
 expect(first.options.body).not.toContain("healthPrototypeBoundary");
 expect(body.data.id).toBe("ride-1");
});
