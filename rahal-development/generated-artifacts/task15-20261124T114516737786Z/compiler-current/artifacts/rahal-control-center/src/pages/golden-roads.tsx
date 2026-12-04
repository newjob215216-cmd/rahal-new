import { useMemo, useState } from "react";
import { useAuth } from "@clerk/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { customFetch } from "@workspace/api-client-react";
import { AlertTriangle, CheckCircle2, Loader2, Map, Pencil, Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useI18n } from "@/lib/i18n";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

type Road = {
  id: string; nameEn?: string; nameAr?: string; nameTr?: string; region?: string; city?: string;
  governorate?: string; category?: string; difficulty?: string; roadType?: string; motorcycleAccess?: boolean | null; motorcycleAccessProofUrls?: string[]; provenance?: string[]; geometryEvidenceUrl?: string;
  startPoint?: { latitude: number; longitude: number } | null; endPoint?: { latitude: number; longitude: number } | null; routeGeometry?: { type: "LineString"; coordinates: [number, number][] } | null;
  routeLengthMeters?: number | null; estimatedRideTimeSeconds?: number | null; safetyNotes?: string | null;
  legalRestrictions?: string | null; sourceUrls?: string[]; sourceType?: string; evidenceLevel?: string;
  verificationStatus?: string; verifiedAt?: string | null; verificationNotes?: string | null; isPublished?: boolean;
};
type Region = { code: string; nameEn: string; nameAr: string; nameTr: string };
type Form = Partial<Road> & { sourceUrlsText: string; proofUrlsText: string; provenanceText: string; startText: string; endText: string; geometryText: string };
const blank: Form = { nameEn: "", nameAr: "", nameTr: "", region: "", city: "", governorate: "", category: "", safetyNotes: "", legalRestrictions: "", sourceType: "", evidenceLevel: "", verificationNotes: "", sourceUrlsText: "", proofUrlsText: "", provenanceText: "", startText: "", endText: "", geometryText: "" };

function errorMessage(_error: unknown, t: (key: string) => string) { return t("gr.requestFailed"); }
function blockers(road: Road, t: (key: string) => string) {
  const list: string[] = [];
  if (!road.nameEn?.trim()) list.push(t("gr.errorName"));
  if (!road.category) list.push(t("gr.errorCategory"));
  if (!road.difficulty) list.push(t("gr.errorDifficulty"));
  if (!road.roadType) list.push(t("gr.errorRoadType"));
  if (!road.sourceUrls?.length) list.push(t("gr.errorSources"));
  if (!road.provenance?.length) list.push(t("gr.errorProvenance"));
  if (road.motorcycleAccess === true && !road.motorcycleAccessProofUrls?.length) list.push(t("gr.errorProof"));
  if (!road.geometryEvidenceUrl) list.push(t("gr.errorGeometryEvidence"));
  if (road.verificationStatus !== "GEOMETRY_VERIFIED" && road.verificationStatus !== "ACCESS_VERIFIED") list.push(t("gr.errorVerification"));
  if (!road.routeGeometry) list.push(t("gr.errorGeometry"));
  return list;
}

export default function GoldenRoads() {
   const { t, language } = useI18n();
   const statusLabel = (status?: string) => status ? ({ DRAFT: t("gr.statusDraft"), RESEARCHED: t("gr.statusResearched"), NEEDS_REVIEW: t("gr.statusNeedsReview"), GEOMETRY_VERIFIED: t("gr.statusGeometryVerified"), ACCESS_VERIFIED: t("gr.statusAccessVerified"), PUBLISHED: t("gr.statusPublished") }[status] || status) : t("gr.draft");
  const { getToken } = useAuth();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<Road | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState<Form>(blank);
  const [failure, setFailure] = useState("");
  const api = async <T,>(url: string, options?: RequestInit) => {
    const token = await getToken();
     if (!token) throw new Error(t("gr.sessionUnavailable"));
    return customFetch<T>(url, { ...options, headers: { ...(options?.headers || {}), Authorization: `Bearer ${token}` }, responseType: "json" });
  };
  const roadsQuery = useQuery({ queryKey: ["golden-roads"], queryFn: () => api<{ roads: Road[] }>("/api/admin/golden-roads") });
   const regionsQuery = useQuery({ queryKey: ["golden-road-regions"], queryFn: () => api<{ regions: Region[] }>("/api/golden-roads/regions") });
  const roads = roadsQuery.data?.roads || [];
   const regions = regionsQuery.data?.regions || [];
   const regionName = (region: Region) => language === "ar" ? region.nameAr : language === "tr" ? region.nameTr : region.nameEn;
  const save = useMutation({
    mutationFn: async () => {
      const payload: Partial<Road> = { nameEn: form.nameEn, nameAr: form.nameAr, nameTr: form.nameTr, region: form.region, city: form.city, governorate: form.governorate, category: form.category, difficulty: form.difficulty, roadType: form.roadType, motorcycleAccess: form.motorcycleAccess === undefined ? null : form.motorcycleAccess, motorcycleAccessProofUrls: form.proofUrlsText.split("\n").map(x => x.trim()).filter(Boolean), provenance: form.provenanceText.split("\n").map(x => x.trim()).filter(Boolean), geometryEvidenceUrl: form.geometryEvidenceUrl, routeLengthMeters: form.routeLengthMeters ? Number(form.routeLengthMeters) : null, estimatedRideTimeSeconds: form.estimatedRideTimeSeconds ? Number(form.estimatedRideTimeSeconds) : null, safetyNotes: form.safetyNotes, legalRestrictions: form.legalRestrictions, sourceType: form.sourceType, evidenceLevel: form.evidenceLevel, verificationNotes: form.verificationNotes, sourceUrls: form.sourceUrlsText.split("\n").map(x => x.trim()).filter(Boolean) };
      if (form.startText.trim()) payload.startPoint = JSON.parse(form.startText);
      if (form.endText.trim()) payload.endPoint = JSON.parse(form.endText);
      if (form.geometryText.trim()) payload.routeGeometry = JSON.parse(form.geometryText);
      return editing ? api(`/api/admin/golden-roads/${editing.id}`, { method: "PATCH", body: JSON.stringify(payload) }) : api("/api/admin/golden-roads", { method: "POST", body: JSON.stringify(payload) });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["golden-roads"] }); setEditing(null); setDialogOpen(false); },
     onError: (e) => setFailure(errorMessage(e, t)),
  });
  const action = useMutation({
    mutationFn: ({ id, action }: { id: string; action: string }) => api(`/api/admin/golden-roads/${id}`, { method: "PATCH", body: JSON.stringify({ action }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["golden-roads"] }),
     onError: (e) => setFailure(errorMessage(e, t)),
  });
  const open = (road?: Road) => { setFailure(""); setEditing(road || null); setDialogOpen(true); setForm(road ? { ...road, sourceUrlsText: road.sourceUrls?.join("\n") || "", proofUrlsText: road.motorcycleAccessProofUrls?.join("\n") || "", provenanceText: road.provenance?.join("\n") || "", startText: road.startPoint ? JSON.stringify(road.startPoint) : "", endText: road.endPoint ? JSON.stringify(road.endPoint) : "", geometryText: road.routeGeometry ? JSON.stringify(road.routeGeometry) : "" } : { ...blank }); };
  const set = (key: keyof Form, value: string) => setForm(f => ({ ...f, [key]: value }));
  const publishedCount = useMemo(() => roads.filter(r => r.isPublished || r.verificationStatus === "PUBLISHED").length, [roads]);
  return <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
    <div className="flex flex-wrap items-start justify-between gap-4">
     <div><div className="flex items-center gap-2"><Map className="size-6 text-primary" /><h1 className="text-2xl font-bold">{t("gr.title")}</h1></div><p className="mt-1 text-sm text-muted-foreground">{t("gr.description")}</p></div>
     <Button onClick={() => open()}><Plus className="me-2 size-4" />{t("gr.add")}</Button>
    </div>
     <div className="grid gap-4 sm:grid-cols-3"><div className="rounded-lg border bg-card p-4"><p className="text-xs uppercase text-muted-foreground">{t("gr.total")}</p><p className="mt-1 text-2xl font-bold">{roads.length}</p></div><div className="rounded-lg border bg-card p-4"><p className="text-xs uppercase text-muted-foreground">{t("gr.published")}</p><p className="mt-1 text-2xl font-bold">{publishedCount}</p></div><div className="rounded-lg border bg-card p-4"><p className="text-xs uppercase text-muted-foreground">{t("gr.review")}</p><p className="mt-1 text-2xl font-bold">{roads.filter(r => ["NEEDS_REVIEW", "DRAFT", "RESEARCHED"].includes(r.verificationStatus || "")).length}</p></div></div>
    {failure && <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"><AlertTriangle className="size-4" />{failure}</div>}
     <div className="overflow-x-auto rounded-lg border bg-card"><table className="w-full text-sm"><thead className="bg-muted/50 text-left"><tr><th className="p-3">{t("gr.road")}</th><th className="p-3">{t("gr.location")}</th><th className="p-3">{t("gr.evidence")}</th><th className="p-3">{t("gr.publication")}</th><th className="p-3 text-right">{t("gr.actions")}</th></tr></thead><tbody>
       {roadsQuery.isLoading ? <tr><td colSpan={5} className="p-10 text-center"><Loader2 className="mx-auto size-6 animate-spin text-primary" /></td></tr> : roadsQuery.isError ? <tr><td colSpan={5} className="p-10 text-center text-destructive">{t("gr.load")} {errorMessage(roadsQuery.error, t)}</td></tr> : roads.length === 0 ? <tr><td colSpan={5} className="p-10 text-center text-muted-foreground">{t("gr.empty")}</td></tr> : roads.map(road => { const blocked = blockers(road, t); return <tr key={road.id} className="border-t align-top"><td className="p-3"><p className="font-semibold">{road.nameEn || t("gr.candidate")}</p><p className="text-xs text-muted-foreground">{road.nameAr || road.nameTr || t("gr.unrecorded")}</p></td><td className="p-3">{[road.city, road.governorate, road.region].filter(Boolean).join(", ") || t("gr.unrecorded")}</td><td className="p-3"><Badge variant="outline">{road.evidenceLevel || t("gr.unclassified")}</Badge><p className="mt-1 text-xs text-muted-foreground">{road.sourceUrls?.length || 0} {t("gr.sources")}</p><p className="text-xs text-muted-foreground">{road.provenance?.length || 0} {t("gr.provenance")}</p></td><td className="p-3">{road.isPublished || road.verificationStatus === "PUBLISHED" ? <Badge className="bg-emerald-600">{t("gr.published")}</Badge> : <Badge variant="secondary">{statusLabel(road.verificationStatus)}</Badge>}<p className="mt-1 text-xs text-muted-foreground">{road.motorcycleAccess ? t("gr.accessYes") : t("gr.accessNo")}</p></td><td className="p-3"><div className="flex flex-wrap justify-end gap-2"><Button size="sm" variant="outline" onClick={() => open(road)} aria-label={t("gr.edit")}><Pencil className="size-3" /></Button>{["DRAFT", "RESEARCHED", "NEEDS_REVIEW"].includes(road.verificationStatus || "") && <Button size="sm" variant="outline" onClick={() => action.mutate({ id: road.id, action: "review" })}>{t("gr.reviewAction")}</Button>}{!["GEOMETRY_VERIFIED", "ACCESS_VERIFIED", "PUBLISHED"].includes(road.verificationStatus || "") && <Button size="sm" variant="outline" onClick={() => action.mutate({ id: road.id, action: "verify" })}><ShieldCheck className="size-3 me-1" />{t("gr.verify")}</Button>}{!road.isPublished && road.verificationStatus !== "PUBLISHED" ? <Button size="sm" disabled={blocked.length > 0} title={blocked.length ? blocked.join("; ") : t("gr.publish")} onClick={() => action.mutate({ id: road.id, action: "publish" })}>{t("gr.publish")}</Button> : <Button size="sm" variant="outline" onClick={() => action.mutate({ id: road.id, action: "unpublish" })}>{t("gr.unpublish")}</Button>}<Button size="sm" variant="ghost" onClick={() => action.mutate({ id: road.id, action: "archive" })}>{t("gr.archive")}</Button></div>{blocked.length > 0 && !road.isPublished && <p className="mt-2 max-w-[240px] text-start text-xs text-amber-700">{t("gr.blocked")}: {blocked.join("; ")}</p>}</td></tr>; })}
    </tbody></table></div>
     <Dialog open={dialogOpen} onOpenChange={openState => { setDialogOpen(openState); if (!openState) setEditing(null); }}><DialogContent className="max-w-3xl"><DialogHeader><DialogTitle>{editing ? t("gr.edit") : t("gr.addTitle")}</DialogTitle><DialogDescription>{t("gr.formDescription")}</DialogDescription></DialogHeader>
        <div className="grid gap-3 sm:grid-cols-3">{[["nameEn","gr.nameEn"],["nameAr","gr.nameAr"],["nameTr","gr.nameTr"],["city","gr.city"],["governorate","gr.governorate"],["routeLengthMeters","gr.routeLength"],["estimatedRideTimeSeconds","gr.rideTime"],["sourceType","gr.sourceType"],["evidenceLevel","gr.evidenceLevel"]].map(([key,label]) => <label key={key} className="space-y-1 text-sm"><span>{t(label)}</span><Input value={String(form[key as keyof Form] || "")} onChange={e => set(key as keyof Form, e.target.value)} /></label>)}<label className="space-y-1 text-sm"><span>{t("gr.region")}</span><select className="h-10 w-full rounded-md border bg-background px-3" value={String(form.region || "")} onChange={e => set("region", e.target.value)} disabled={regionsQuery.isLoading}><option value="">{t("gr.selectRegion")}</option>{regions.map(region => <option key={region.code} value={region.code}>{regionName(region)}</option>)}</select></label><label className="space-y-1 text-sm"><span>{t("gr.category")}</span><select className="h-10 w-full rounded-md border bg-background px-3" value={String(form.category || "")} onChange={e => set("category", e.target.value)}><option value="">{t("gr.selectCategory")}</option><option value="MOUNTAIN_PASS">{t("gr.mountainPass")}</option><option value="COASTAL">{t("gr.coastal")}</option><option value="DESERT">{t("gr.desert")}</option><option value="SCENIC">{t("gr.scenic")}</option><option value="CANYON">{t("gr.canyon")}</option><option value="URBAN">{t("gr.urban")}</option></select></label><label className="space-y-1 text-sm"><span>{t("gr.difficulty")}</span><select className="h-10 w-full rounded-md border bg-background px-3" value={String(form.difficulty || "")} onChange={e => set("difficulty", e.target.value)}><option value="">{t("gr.selectDifficulty")}</option><option value="EASY">{t("gr.easy")}</option><option value="MODERATE">{t("gr.moderate")}</option><option value="HARD">{t("gr.hard")}</option><option value="UNKNOWN">{t("gr.unknown")}</option></select></label><label className="space-y-1 text-sm"><span>{t("gr.roadType")}</span><select className="h-10 w-full rounded-md border bg-background px-3" value={String(form.roadType || "")} onChange={e => set("roadType", e.target.value)}><option value="">{t("gr.selectRoadType")}</option><option value="PAVED">{t("gr.paved")}</option><option value="UNPAVED">{t("gr.unpaved")}</option><option value="MIXED">{t("gr.mixed")}</option><option value="TRAIL">{t("gr.trail")}</option></select></label><label className="space-y-1 text-sm"><span>{t("gr.motorcycleAccess")}</span><select className="h-10 w-full rounded-md border bg-background px-3" value={form.motorcycleAccess === null || form.motorcycleAccess === undefined ? "" : String(form.motorcycleAccess)} onChange={e => setForm(f => ({ ...f, motorcycleAccess: e.target.value === "" ? null : e.target.value === "true" }))}><option value="">{t("gr.unknown")}</option><option value="true">{t("gr.accessVerified")}</option><option value="false">{t("gr.no")}</option></select></label></div>
       <div className="grid gap-3 sm:grid-cols-3"><label className="space-y-1 text-sm"><span>{t("gr.startPoint")}</span><Input value={form.startText} onChange={e => set("startText", e.target.value)} /></label><label className="space-y-1 text-sm"><span>{t("gr.endPoint")}</span><Input value={form.endText} onChange={e => set("endText", e.target.value)} /></label><label className="space-y-1 text-sm"><span>{t("gr.geometry")}</span><Input value={form.geometryText} onChange={e => set("geometryText", e.target.value)} /></label></div>
       <div className="grid gap-3 sm:grid-cols-2"><label className="space-y-1 text-sm"><span>{t("gr.sourceUrls")}</span><Textarea value={form.sourceUrlsText} onChange={e => set("sourceUrlsText", e.target.value)} /></label><label className="space-y-1 text-sm"><span>{t("gr.proofUrls")}</span><Textarea value={form.proofUrlsText} onChange={e => set("proofUrlsText", e.target.value)} /></label><label className="space-y-1 text-sm"><span>{t("gr.provenanceText")}</span><Textarea value={form.provenanceText} onChange={e => set("provenanceText", e.target.value)} /></label><label className="space-y-1 text-sm"><span>{t("gr.geometryEvidence")}</span><Input value={form.geometryEvidenceUrl || ""} onChange={e => set("geometryEvidenceUrl", e.target.value)} /></label></div><div className="grid gap-3 sm:grid-cols-2"><label className="space-y-1 text-sm"><span>{t("gr.safetyNotes")}</span><Textarea value={String(form.safetyNotes || "")} onChange={e => set("safetyNotes", e.target.value)} /></label><label className="space-y-1 text-sm"><span>{t("gr.legalRestrictions")}</span><Textarea value={String(form.legalRestrictions || "")} onChange={e => set("legalRestrictions", e.target.value)} /></label></div><label className="space-y-1 text-sm"><span>{t("gr.verificationNotes")}</span><Textarea value={String(form.verificationNotes || "")} onChange={e => set("verificationNotes", e.target.value)} /></label>
       <DialogFooter><Button variant="outline" onClick={() => { setDialogOpen(false); setEditing(null); }}>{t("gr.cancel")}</Button><Button onClick={() => save.mutate()} disabled={save.isPending}>{save.isPending ? <Loader2 className="me-2 size-4 animate-spin" /> : <CheckCircle2 className="me-2 size-4" />}{t("gr.save")}</Button></DialogFooter>
    </DialogContent></Dialog>
  </div>;
}