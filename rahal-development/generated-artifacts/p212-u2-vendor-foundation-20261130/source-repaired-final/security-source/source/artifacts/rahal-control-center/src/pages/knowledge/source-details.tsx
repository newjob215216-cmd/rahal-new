import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useGetManufacturerSource, 
  useListManufacturerSourceVersions,
  useCreateManufacturerSourceVersion,
  useListManufacturerSourceChunks,
  useListManufacturerFacts,
  useGetManufacturerSourceProvenance,
  useTransitionManufacturerSourceStatus,
  useTransitionManufacturerSourceVersionStatus,
  useReviewManufacturerSourceVerification,
  useReviewManufacturerSourceVersionVerification,
  useCreateManufacturerSourceChunk,
  useCreateManufacturerFact,
  ManufacturerSourceVersion,
  ManufacturerExtractedChunk,
  ManufacturerFact,
  ManufacturerSource,
  ManufacturerFactCreateRequestEvidenceLevel,
  ManufacturerSourceSourceType,
  ManufacturerSourceProvenanceType,
  ManufacturerSourceVerificationState,
  ManufacturerSourceVersionCreateRequestStatus,
  ManufacturerSourceVersionCreateRequestVerificationState,
  ManufacturerChunkCreateRequestVerificationState,
  ManufacturerFactCreateRequestVerificationState,
  KnowledgeStatusRequestStatus,
  KnowledgeVerificationRequestVerificationState,
  getListManufacturerSourceVersionsQueryKey,
  getGetManufacturerSourceQueryKey,
  getListManufacturerSourceChunksQueryKey,
  getListManufacturerFactsQueryKey,
  getListManufacturerSourcesQueryKey
} from "@workspace/api-client-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus, History, Beaker, FileText, DownloadCloud } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { 
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter 
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

export function SourceDetails({ sourceId, onBack }: { sourceId: string; onBack: () => void }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data: source, isLoading: sourceLoading } = useGetManufacturerSource(sourceId);
  const { data: provenance, isLoading: provenanceLoading } = useGetManufacturerSourceProvenance(sourceId);
  const transitionSource = useTransitionManufacturerSourceStatus();
  const reviewSource = useReviewManufacturerSourceVerification();

  const handleStatusTransition = (status: KnowledgeStatusRequestStatus) => {
    transitionSource.mutate({
      sourceId,
      data: {
        operationId: crypto.randomUUID(),
        status
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetManufacturerSourceQueryKey(sourceId) });
        queryClient.invalidateQueries({ queryKey: getListManufacturerSourcesQueryKey() });
      }
    });
  };
  const handleVerification = (verificationState: KnowledgeVerificationRequestVerificationState) => {
    reviewSource.mutate({ sourceId, data: { operationId: crypto.randomUUID(), verificationState } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetManufacturerSourceQueryKey(sourceId) });
        queryClient.invalidateQueries({ queryKey: getListManufacturerSourcesQueryKey() });
      },
    });
  };

  if (sourceLoading || provenanceLoading) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!source) return <div>{t("kb.sourceNotFound")}</div>;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2" aria-label={t("kb.sourceDetails")}>
              {source.title}
              <Badge variant="outline" className="font-mono text-[10px]">{source.id}</Badge>
            </h2>
            <div className="text-sm text-muted-foreground font-mono">
              {source.manufacturer} {source.model} {source.modelYear}
            </div>
          </div>
        </div>
        <div className="flex gap-2 items-center">
          <Badge variant={source.status === 'ACTIVE' ? 'default' : 'secondary'} className="uppercase font-bold tracking-wider">
            {source.status}
          </Badge>
          <Badge variant="outline" className="uppercase font-bold text-primary border-primary/30 mr-4">
            {source.verificationState}
          </Badge>
          {source.verificationState === "UNVERIFIED" && (
            <Button size="sm" onClick={() => handleVerification(source.provenanceType === "MANUAL_UPLOAD" ? "MANUALLY_VERIFIED" : "OFFICIAL_SOURCE")}>
               {t("kb.officialSource")}
            </Button>
          )}
          {source.status === 'ACTIVE' && (
            <Button size="sm" variant="outline" onClick={() => handleStatusTransition("SUPERSEDED")}>
               {t("kb.versionDisagreement")}
            </Button>
          )}
          {source.status !== 'RETIRED' && (
            <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => handleStatusTransition("RETIRED")}>
               {t("kb.unverified")}
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4 text-sm bg-muted/30 p-4 rounded-lg border">
        <div>
          <span className="text-muted-foreground block mb-1">{t("kb.sourceType")}</span>
          <span className="font-mono">{source.sourceType}</span>
        </div>
        <div>
          <span className="text-muted-foreground block mb-1">{t("kb.provenance")}</span>
          <span className="font-mono">{source.provenanceType}</span>
        </div>
        <div>
          <span className="text-muted-foreground block mb-1">{t("kb.legalUse")}</span>
          <span>{source.legalUse}</span>
        </div>
        <div>
          <span className="text-muted-foreground block mb-1">{t("kb.checksum")}</span>
          <span className="font-mono truncate block" title={source.contentChecksum}>
            {source.contentChecksum?.substring(0, 16)}...
          </span>
        </div>
      </div>

      <Tabs defaultValue="versions">
        <TabsList className="mb-4">
          <TabsTrigger value="versions" className="gap-2"><History className="h-4 w-4" /> {t("kb.versions")}</TabsTrigger>
          <TabsTrigger value="chunks" className="gap-2"><FileText className="h-4 w-4" /> {t("kb.chunks")}</TabsTrigger>
          <TabsTrigger value="facts" className="gap-2"><Beaker className="h-4 w-4" /> {t("kb.facts")}</TabsTrigger>
        </TabsList>
        <TabsContent value="versions">
          <SourceVersions sourceId={sourceId} source={source} />
        </TabsContent>
        <TabsContent value="chunks">
          <SourceChunks sourceId={sourceId} />
        </TabsContent>
        <TabsContent value="facts">
          <SourceFacts sourceId={sourceId} source={source} />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function SourceVersions({ sourceId, source }: { sourceId: string; source: ManufacturerSource }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data: versions, isLoading } = useListManufacturerSourceVersions(sourceId);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const createVersion = useCreateManufacturerSourceVersion();
  const transitionVersion = useTransitionManufacturerSourceVersionStatus();
  const reviewVersion = useReviewManufacturerSourceVersionVerification();

  const handleCreateVersion = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    createVersion.mutate({
      sourceId,
      data: {
        operationId: crypto.randomUUID(),
        versionNumber: (versions?.length || 0) + 1,
        content: fd.get("content") as string,
        sourceVersion: (fd.get("sourceVersion") as string) || undefined,
        status: "ACTIVE" as ManufacturerSourceVersionCreateRequestStatus,
        verificationState: "UNVERIFIED" as ManufacturerSourceVersionCreateRequestVerificationState
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListManufacturerSourceVersionsQueryKey(sourceId) });
        setOpen(false);
        setLoading(false);
      },
      onError: () => {
        setLoading(false);
      }
    });
  };

  if (isLoading) return <div className="p-4 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="gap-2">
               <DownloadCloud className="h-4 w-4" /> {t("kb.addVersion")}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[400px]">
            <form onSubmit={handleCreateVersion}>
              <DialogHeader>
                <DialogTitle>{t("kb.addVersion")}</DialogTitle>
                <DialogDescription>
                   {t("kb.pasteLegalText")}
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>{t("kb.versionLabel")}</Label>
                  <Input name="sourceVersion" placeholder={t("kb.exampleRevision")} />
                </div>
                <div className="space-y-2">
                  <Label>{t("kb.authorizedContent")}</Label>
                  <Textarea name="content" required className="min-h-40" placeholder={t("kb.pasteVersion")} />
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
                <Button type="submit" disabled={loading}>
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                   {t("kb.addVersion")}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-3">
        {versions?.map((v: ManufacturerSourceVersion) => (
          <Card key={v.id} className="bg-card">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono font-bold text-sm">v{v.versionNumber}</span>
                  <Badge variant={v.status === 'ACTIVE' ? 'default' : 'secondary'} className="text-[10px]">{v.status}</Badge>
                </div>
                <div className="text-xs text-muted-foreground">
                  Retrieved: {new Date(v.retrievedAt).toLocaleString()}
                </div>
              </div>
              <div className="text-right flex items-center gap-4">
                <div className="text-xs font-mono bg-muted px-2 py-1 rounded">
                  {v.contentChecksum?.substring(0, 8)}
                </div>
                {v.status === 'ACTIVE' && (
                  <Button size="sm" variant="ghost" className="h-7 text-xs" onClick={() => {
                    transitionVersion.mutate({
                      sourceId,
                      versionId: v.id,
                      data: { operationId: crypto.randomUUID(), status: "SUPERSEDED" as KnowledgeStatusRequestStatus }
                    }, {
                      onSuccess: () => {
                        queryClient.invalidateQueries({ queryKey: getListManufacturerSourceVersionsQueryKey(sourceId) });
                      }
                    });
                  }}>
                     {t("kb.versionDisagreement")}
                  </Button>
                )}
                {v.verificationState === "UNVERIFIED" && (
                  <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => {
                    reviewVersion.mutate({
                      sourceId,
                      versionId: v.id,
                      data: {
                        operationId: crypto.randomUUID(),
                        verificationState: (source.provenanceType === "MANUAL_UPLOAD" ? "MANUALLY_VERIFIED" : "OFFICIAL_SOURCE") as KnowledgeVerificationRequestVerificationState,
                      },
                    }, {
                      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListManufacturerSourceVersionsQueryKey(sourceId) }),
                    });
                  }} disabled={source.verificationState === "UNVERIFIED"} title={source.verificationState === "UNVERIFIED" ? "Approve the parent source first" : undefined}>
                     {t("kb.officialSource")}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {!versions?.length && (
          <div className="text-center p-8 text-muted-foreground border rounded-lg bg-muted/50">
             {t("kb.noChunks")}
          </div>
        )}
      </div>
    </div>
  );
}

function SourceChunks({ sourceId }: { sourceId: string }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data: versions } = useListManufacturerSourceVersions(sourceId);
  const activeVersionId = versions?.find((v) => v.status === 'ACTIVE')?.id;

  const { data: chunks, isLoading } = useListManufacturerSourceChunks(sourceId, activeVersionId || "unknown", {
    query: { enabled: !!activeVersionId }
  });
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const createChunk = useCreateManufacturerSourceChunk();

  const handleCreateChunk = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeVersionId) return;
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    createChunk.mutate({
      sourceId,
      versionId: activeVersionId,
      data: {
        operationId: crypto.randomUUID(),
        chunkIndex: (chunks?.length || 0),
        text: fd.get("text") as string,
        pageNumber: Number(fd.get("pageNumber")),
        verificationState: "SYSTEM_EXTRACTED" as ManufacturerChunkCreateRequestVerificationState
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListManufacturerSourceChunksQueryKey(sourceId, activeVersionId) });
        setOpen(false);
        setLoading(false);
      },
      onError: () => setLoading(false)
    });
  };

  if (!activeVersionId) return <div className="p-8 text-center text-muted-foreground border rounded-lg bg-muted/50">{t("kb.noChunks")}</div>;
  if (isLoading) return <div className="p-4 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="gap-2">
              <Plus className="h-4 w-4" /> {t("kb.addChunk")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleCreateChunk}>
              <DialogHeader>
                <DialogTitle>{t("kb.addChunk")}</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>{t("kb.text")}</Label>
                  <Input name="text" required />
                </div>
                <div className="space-y-2">
                  <Label>{t("kb.pageNumber")}</Label>
                  <Input name="pageNumber" type="number" min={1} required />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={loading}>{t("common.add")}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-3">
        {chunks?.map((chunk: ManufacturerExtractedChunk) => (
          <Card key={chunk.id}>
            <CardContent className="p-4 space-y-2">
              <div className="flex justify-between items-center text-xs text-muted-foreground font-mono border-b pb-2">
                <span>Idx: {chunk.chunkIndex}</span>
                {chunk.pageNumber && <span>Pg: {chunk.pageNumber}</span>}
                <Badge variant="outline" className="text-[10px]">{chunk.verificationState}</Badge>
              </div>
              <p className="text-sm font-medium">{chunk.text}</p>
            </CardContent>
          </Card>
        ))}
        {!chunks?.length && (
          <div className="text-center p-8 text-muted-foreground border rounded-lg bg-muted/50">
             {t("kb.noChunks")}
          </div>
        )}
      </div>
    </div>
  );
}

function SourceFacts({ sourceId, source }: { sourceId: string; source: ManufacturerSource }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data: versions } = useListManufacturerSourceVersions(sourceId);
  const activeVersionId = versions?.find((v) => v.status === 'ACTIVE')?.id;

  const { data: facts, isLoading } = useListManufacturerFacts(sourceId, activeVersionId || "unknown", {
    query: { enabled: !!activeVersionId }
  });
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const createFact = useCreateManufacturerFact();

  const handleCreateFact = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeVersionId) return;
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    createFact.mutate({
      sourceId,
      versionId: activeVersionId,
      data: {
        operationId: crypto.randomUUID(),
        factType: fd.get("factType") as string,
        valueNumeric: Number(fd.get("valueNumeric")),
        unit: fd.get("unit") as string,
        sourceExcerpt: fd.get("sourceExcerpt") as string,
        evidenceLevel: fd.get("evidenceLevel") as ManufacturerFactCreateRequestEvidenceLevel,
        verificationState: fd.get("verificationState") as ManufacturerFactCreateRequestVerificationState,
        applicability: {
          manufacturer: source.manufacturer,
          model: source.model,
          modelYear: source.modelYear ?? "UNKNOWN",
          engineSize: source.engineSize ?? "UNKNOWN",
          variant: source.variant ?? "UNKNOWN",
          market: source.market,
          language: source.language
        }
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListManufacturerFactsQueryKey(sourceId, activeVersionId) });
        setOpen(false);
        setLoading(false);
      },
      onError: () => setLoading(false)
    });
  };

  if (!activeVersionId) return <div className="p-8 text-center text-muted-foreground border rounded-lg bg-muted/50">{t("kb.noFacts")}</div>;
  if (isLoading) return <div className="p-4 text-center"><Loader2 className="h-5 w-5 animate-spin mx-auto text-primary" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="outline" className="gap-2">
              <Plus className="h-4 w-4" /> {t("kb.addFact")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <form onSubmit={handleCreateFact}>
              <DialogHeader>
                <DialogTitle>{t("kb.addFact")}</DialogTitle>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label>{t("kb.factType")}</Label>
                  <Input name="factType" required placeholder={t("kb.exampleFactType")} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t("kb.numericValue")}</Label>
                    <Input name="valueNumeric" type="number" step="0.01" required />
                  </div>
                  <div className="space-y-2">
                    <Label>{t("kb.unit")}</Label>
                    <Input name="unit" required placeholder={t("kb.exampleUnit")} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{t("kb.evidenceLevel")}</Label>
                  <select name="evidenceLevel" defaultValue="DOCUMENTARY" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    <option value="MANUFACTURER_PRIMARY">{t("kb.manufacturerPrimary")}</option>
                    <option value="MANUFACTURER_SECONDARY">{t("kb.manufacturerSecondary")}</option>
                    <option value="DOCUMENTARY">{t("kb.documentary")}</option>
                    <option value="WORKSHOP_VERIFIED">{t("kb.workshopVerified")}</option>
                    <option value="DERIVED">{t("kb.derived")}</option>
                    <option value="GENERAL">{t("kb.general")}</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>{t("kb.reviewState")}</Label>
                  <select name="verificationState" defaultValue="UNVERIFIED" className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm">
                    <option value="UNVERIFIED">{t("kb.unverified")}</option>
                    <option value="VERIFIED">{t("kb.verified")}</option>
                    <option value="OFFICIAL_SOURCE">{t("kb.officialSource")}</option>
                    <option value="MANUALLY_VERIFIED">{t("kb.manuallyVerified")}</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>{t("kb.sourceExcerpt")}</Label>
                  <Textarea name="sourceExcerpt" required className="min-h-24" placeholder={t("kb.pasteExcerpt")} />
                </div>
              </div>
              <DialogFooter>
                <Button type="submit" disabled={loading}>{t("common.add")}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      <div className="grid gap-3">
        {facts?.map((fact: ManufacturerFact) => (
          <Card key={fact.id}>
            <CardContent className="p-4 flex justify-between items-start">
              <div>
                <div className="font-mono text-sm font-bold text-primary mb-1">{fact.factType}</div>
                <div className="text-sm">
                  {fact.valueText || fact.valueNumeric} {fact.unit}
                </div>
                {fact.sourceExcerpt && (
                  <div className="mt-2 text-xs italic text-muted-foreground border-l-2 pl-2">
                    "{fact.sourceExcerpt}"
                  </div>
                )}
              </div>
              <Badge variant="outline" className="text-[10px] uppercase font-bold">{fact.verificationState}</Badge>
            </CardContent>
          </Card>
        ))}
        {!facts?.length && (
          <div className="text-center p-8 text-muted-foreground border rounded-lg bg-muted/50">
             {t("kb.noFacts")}
          </div>
        )}
      </div>
    </div>
  );
}
