# Generated source-reference appendix

All paths are document copies under b/, not installed files.

## b/artifacts/api-server/src/routes/healthIntelligence.ts

- L79: export async function loadHealthSourceFrame(db: any, motorcycleId: string, ownerId: string, asOf: Date, request: Request) {
- L149: return registerLiveFrame(db, {bike:loaded.bike,ownership,context:loaded.context,
- L166: export async function calculateAndPersist(db: any, motorcycleId: string, ownerId: string, request: Request) {
- L254: router.get("/motorcycles/:motorcycleId/health/history", async (req, res) => {

## b/artifacts/api-server/src/routes/maintenance.ts

- L81: v.version_number, v.source_id as version_source_id,
- L82: ch.source_version_id as chunk_source_version_id
- L148: const completionOrigins = new Map<string,{kind: "postgres-json-text" | "synthetic-iso";branch: "numeric-anchor" | "legacy-anchor" | "no-anchor"}>();
- L200: completionOrigins.set(row.id, anchor
- L210: return { bike, context, facts, conflicts: conflictRows, history, calculationHistory, requestedSevereUseConditions, completionOrigins };

## b/artifacts/api-server/src/lib/healthPhaseExecutor.ts

- L27: export function installQualifiedHealthPolicy(p:Policy, verifier:(p:Policy)=>boolean) {
- L47: export function establishProtectedCollection(db:object, scope:Scope, style:string) {
- L59: export function protectedFrameReceipt(db:object,frame:any) {
- L136: export async function ownedHealthPhase<T>(
- L159: const bounded=<R>(work:()=>Promise<R>,ms:number,late?:(r:R)=>void):Promise<R>=>new Promise((resolve,reject)=>{
- L187: const run=async(statement:any,args?:any[])=>{
- L211: operation="BEGIN";
- L227: operation="PRECOMMIT";cap.checkDelivery();
- L242: operation="ROLLBACK";

## b/artifacts/api-server/src/lib/healthPhaseActions.ts

- L15: export function createHealthActions(db:any,query:any,scope:Scope,phase:Phase,active:()=>boolean) {
- L24: const authorize=async()=>{
- L39: const collect=async()=>{
- L47: const checkDelivery=()=>{
- L55: bootstrap:()=>once(["bootstrap"],async()=>{
- L63: capture:()=>once(["capture"],async()=>{
- L68: current:(computed:object)=>once(["current"],async()=>{
- L121: const expected=[...HEALTH_CATEGORIES];
- L129: history:()=>once(["history"],async()=>{

## b/artifacts/api-server/src/lib/healthLiveAdmission.ts

- L8: export function registerLiveFrame(db:object,frame:any) {
- L53: export function admitLiveFrame(handle: any, instant: number) {
- L131: const guard = JSON.stringify({configurationId:frame.bike.configuration_id,
- L152: const captures=new WeakMap<object,{scope:Scope;guard:string}>();
- L154: export function assertCaptureCurrent(initial:any,current:any,scope:Scope) {
- L162: export function calculateDetachedHealth(capture:any):object {
- L173: export function computedHealth(handle:object) {

## b/artifacts/api-server/src/lib/healthProtection.ts

- L4: export async function protectHealth(db:any,query:any,owner:string,bike:string):Promise<boolean> {
- L30: const required=[
- L60: export async function assertCanonicalStorage(query:any) {
- L87: const expected=[
- L101: for(const table of ["health_snapshots","health_category_results"])if(!triggers.some((r:any)=>

## b/artifacts/api-server/src/lib/healthRuntime.ts

- L7: export function isHealthRequest(req:{path:string;method:string}):boolean {
- L13: export function healthScope(owner:string,bike:string,req:any,instant=Date.now()):Scope {
- L17: export async function captureOwnedHealth(pool:Pool,scope:Scope) {
- L20: export async function calculateOwnedHealth(pool:Pool,bike:string,owner:string,req:any) {
- L28: export async function readOwnedHealthHistory(pool:Pool,bike:string,owner:string) {

## b/artifacts/api-server/src/middlewares/healthIngress.ts

- L9: export async function healthIngress(req:Request,res:Response,next:NextFunction) {

## b/artifacts/api-server/src/lib/healthPhaseExecutor.test.ts

- L32: it.each(["55P03","40P01","40001","57014"])("retains %s and acknowledged rollback",async(state)=>{
- L39: it("public capability has no SQL/ORM/transaction surface",async()=>{
- L54: it.each(["BEGIN","SETTINGS","COMMIT","ROLLBACK"])("bounds a never-settling %s",async(op)=>{
- L63: it.each([false,true])("reports UNKNOWN when COMMIT acknowledgement is lost, committed=%s",async(committed)=>{
- L70: it("acquisition returns bounded NOT_STARTED and discards a late client",async()=>{
- L79: it("discards acquisition resolved after the phase deadline before timer dispatch",async()=>{
- L92: it.each(["CONFIGURATION_UNRESOLVED","CONFIGURATION_UNAVAILABLE","INVALID_APPLICABILITY_CONTEXT",

## b/artifacts/api-server/src/lib/healthAdmission.test.ts

- L8: it("unprotected data and caller-supplied flags cannot create an admitted capture",()=>{
- L14: it("genuine decoded Date remains an explicitly legacy fixture, not a raw-query claim",()=>{
- L24: it.each([

## b/artifacts/api-server/src/lib/healthRuntime.integration.test.ts

- L1: import { beforeEach,afterEach,describe,expect,it,vi } from "vitest";
- L80: beforeEach(async()=>{
- L110: afterEach(async()=>{
- L116: it("pristine result uses independent category/status/score oracle and exact-instant reuse",async()=>{
- L126: it.each(["numeric-anchor","legacy-anchor","no-anchor"])("real %s retains exact producer text",async(branch)=>{
- L139: it("mixed producers preserve independent branch and source-kind pairs",async()=>{
- L151: it("forged registration, capture and computed handles never become certificates",async()=>{
- L156: it("saved context changes with no facts are rejected before lookup",async()=>{
- L164: it.each(["mileage","maintenance","evidence","history","tombstone","A→B","A→B→A"])(
- L197: it("real classification assignment rolls back on unsupported native timestamp admission",async()=>{
- L222: it("third category violates a real native check; first two and snapshot roll back",async()=>{
- L241: it("subscription-only history denies explicit downgrade without relying on population order",async()=>{
- L248: it("different exact instant in the same bucket never silently returns the old numerical result",async()=>{
- L255: it.each([["GET",""],["HEAD",""],["GET","/categories"],["GET","/explanation"],
- L262: it.each(["ordinary writer","REINDEX","implicit index","uniqueness","FK"])(
- L293: it("same owned client runs all phase SQL; caller cannot request another checkout",async()=>{
- L315: it.each(["READ","COMMIT_ACK"])("expiry at %s withholds history DTO",async(point)=>{
- L339: it("generic revision alone remains outside Option B and its separate context guard",async()=>{
- L345: it("foreign owner's locked children cannot cause Health authorization contention",async()=>{
- L354: it("missing category denies canonical reuse with an exact failure class",async()=>{
- L364: it.each(["snapshot UPDATE","snapshot DELETE","category UPDATE","category DELETE"])(
- L379: it.each(["descriptor","decoded-Date"])("actual producer %s fault is rejected by production admission",async(kind)=>{

## b/artifacts/api-server/src/test/healthV9Oracle/mappingBoundary.test.ts

- L7: // Mapping-only observation: guards are explicitly mocked; this suite proves
- L50: async function observe() {

