import {beforeEach,describe,it,expect,vi} from "vitest";
import {PgDialect} from "drizzle-orm/pg-core";
import {calculateHealth,HEALTH_CATEGORIES} from "./healthEngine";
const mocked=vi.hoisted(()=>({
  current:vi.fn(),accessible:vi.fn(),comparison:vi.fn(),
}));
vi.mock("./healthProtection",()=>({protectHealth:async()=>true,assertCanonicalStorage:async()=>{}}));
vi.mock("./garageAccess",()=>({
  resolveAccessibleMotorcycle:mocked.accessible,PLUS_STATUSES:new Set(["ACTIVE"]),
  GarageLockedError:class extends Error{},
}));
vi.mock("./healthPhaseExecutor",()=>({establishProtectedCollection:()=>{}}));
vi.mock("./healthLiveAdmission",()=>({
  computedHealth:(v:any)=>v,admitLiveFrame:mocked.current,assertCaptureCurrent:mocked.comparison,
}));
vi.mock("./aiCredits",()=>({provisionDevelopmentMockCredits:async()=>{}}));
vi.mock("./developmentMockAuth",()=>({DEVELOPMENT_MOCK_USER_ID:"mock"}));
vi.mock("../routes/healthIntelligence",()=>({
  loadHealthSourceFrame:async()=>({}),
  healthSnapshotDto:(row:any,categories:any[])=>({resultKind:"STORED",
    calculatedAt:row.calculated_at,categories,motorcycleId:row.motorcycle_id}),
  healthCategoryDto:(c:any)=>c,
}));
import {createHealthActions} from "./healthPhaseActions";
const at=Date.parse("2026-10-06T10:07:00Z");
function setup(storedAt:number|null,categoryCount=HEALTH_CATEGORIES.length) {
  const scope={owner:"owner",bike:"bike",instant:at,request:{query:{}}};
  const capture={epoch:"epoch",digest:"a".repeat(64),ownershipStartedAt:new Date(0),
    context:{variant:"UNKNOWN",market:"UNKNOWN",language:"en"},conditions:[]};
  const result=calculateHealth({asOf:new Date(at),currentMileage:0,evidence:[{
    id:"document",sourceKey:"document",category:"service_history",provenance:"DOCUMENT_VERIFIED",
    health:80,recordedAt:"2026-04-11T10:07:00Z",
  }]});
  const computed={...scope,capture,result};
  mocked.current.mockReturnValue(capture);
  const rows=storedAt===null?[]:[{id:"saved",motorcycle_id:"bike",calculated_at:new Date(storedAt)}];
  const original=structuredClone(rows);
  const writes:string[]=[];
  const dialect=new PgDialect();
  const db={execute:async(statement:any)=>{
    const text=dialect.sqlToQuery(statement).sql;
    if(text.includes("select garage_access_type"))return {rows:[{garage_access_type:"PERMANENT"}]};
    if(text.includes("select * from health_snapshots"))return {rows};
    if(text.includes("insert into health_snapshots")) {
      writes.push("snapshot");const row={id:"new",motorcycle_id:"bike",calculated_at:new Date(at)};
      rows.push(row);return {rows:[row]};
    }
    if(text.includes("insert into health_category_results")) {writes.push("category");return {rows:[]};}
    if(text.includes("select * from health_category_results"))return {rows:HEALTH_CATEGORIES.slice(0,categoryCount)
      .map(category_id=>({category_id}))};
    throw Error("Unexpected mocked operation: "+text);
  }};
  const query=async(text:string)=>({rows:text==="show DateStyle"?[{DateStyle:"ISO, MDY"}]:
    text==="show TimeZone"?[{TimeZone:"UTC"}]:[{acquired:true}]});
  return {cap:createHealthActions(db,query,scope,"current",()=>true),computed,rows,original,writes};
}
describe("controlled temporal action branches; not native admission/lock qualification",()=>{
  beforeEach(()=>{vi.clearAllMocks();mocked.accessible.mockResolvedValue(true);mocked.comparison.mockImplementation(()=>{});});
  it("eligible different-instant winner yields independent LIVE_ONLY without any writes",async()=>{
    const s=setup(at-1);
    const value=await s.cap.current(s.computed);
    expect(value.resultKind).toBe("LIVE_ONLY");
    expect(Date.parse(value.calculatedAt)).toBe(at);
    expect(value.categories.find((c:any)=>c.id==="service_history").confidence).toBe(50);
    expect(s.rows).toEqual(s.original);expect(s.writes).toEqual([]);
  });
  it("same-instant winner is STORED and receives no new category rows",async()=>{
    const s=setup(at),value=await s.cap.current(s.computed);
    expect(value.resultKind).toBe("STORED");expect(s.writes).toEqual([]);
  });
  it("absent key stores a complete snapshot exactly once",async()=>{
    const s=setup(null),value=await s.cap.current(s.computed);
    expect(value.resultKind).toBe("STORED");
    expect(s.writes.filter(v=>v==="snapshot")).toHaveLength(1);
    expect(s.writes.filter(v=>v==="category")).toHaveLength(HEALTH_CATEGORIES.length);
  });
  it("an incomplete different-instant winner is not a live-only escape hatch",async()=>{
    const s=setup(at-1,1);
    await expect(s.cap.current(s.computed)).rejects.toMatchObject({code:"HEALTH_CATEGORIES_INCOMPLETE"});
    expect(s.writes).toEqual([]);
  });
  it("Y0 computed state cannot bypass current authorization",async()=>{
    const s=setup(at-1);mocked.accessible.mockResolvedValue(false);
    expect(await s.cap.current(s.computed)).toBeNull();expect(s.writes).toEqual([]);
  });
  it("failed canonical comparison withholds live-only and does not write",async()=>{
    const s=setup(at-1);mocked.comparison.mockImplementation(()=>{throw Error("Health input changed");});
    await expect(s.cap.current(s.computed)).rejects.toThrow("Health input changed");
    expect(s.writes).toEqual([]);
  });
});