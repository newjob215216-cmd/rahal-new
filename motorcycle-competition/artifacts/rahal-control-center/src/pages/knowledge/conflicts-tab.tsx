import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListManufacturerFactConflicts, 
  useReviewManufacturerFactConflict, 
  useCreateManufacturerFactConflict, 
  useListManufacturerSources,
  ManufacturerFactConflict,
  ManufacturerSource,
  ManufacturerConflictCreateRequestConflictType,
  getListManufacturerFactConflictsQueryKey
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, AlertTriangle, ArrowRight, CheckCircle2, Plus } from "lucide-react";

export function ConflictsTab() {
  const { t } = useI18n();
  const [selectedSourceId, setSelectedSourceId] = useState<string>("");
  const { data: sourcesResp, isLoading: sourcesLoading } = useListManufacturerSources({ limit: 100 });
  
  const { data: conflicts, isLoading: conflictsLoading } = useListManufacturerFactConflicts(selectedSourceId, {
    query: { enabled: !!selectedSourceId }
  });

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold flex items-center gap-3">
          Fact Conflicts
          {selectedSourceId && (
            <Badge variant="outline" className="font-mono">
              {conflicts?.length || 0} Open
            </Badge>
          )}
        </h2>
        <RecordConflictDialog selectedSourceId={selectedSourceId} />
      </div>

      <div className="bg-muted/30 p-4 rounded-lg border">
        <Label className="mb-2 block">{t("kb.selectSourceConflicts")}</Label>
        <Select value={selectedSourceId || undefined} onValueChange={setSelectedSourceId}>
          <SelectTrigger className="w-[400px]">
            <SelectValue placeholder={t("kb.selectManufacturerSource")} />
          </SelectTrigger>
          <SelectContent>
            {sourcesResp?.items?.map((s: any) => (
              <SelectItem key={s.id} value={s.id}>{s.title}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {!selectedSourceId ? (
        <div className="text-center p-12 text-muted-foreground border rounded-lg bg-muted/50">
          {t("kb.selectSourceConflicts")}
        </div>
      ) : conflictsLoading ? (
        <div className="flex justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-3">
          {conflicts?.map((conflict: ManufacturerFactConflict) => (
            <Card key={conflict.id} className="border-destructive/20 hover:border-destructive/50 transition-colors">
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                    <span className="font-semibold text-sm">Conflict: {conflict.conflictType}</span>
                    <Badge variant={conflict.status === 'OPEN' ? 'destructive' : 'secondary'} className="text-[10px] uppercase font-bold tracking-wider">
                      {conflict.status}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground font-mono mt-2 flex items-center gap-2">
                    <span className="bg-muted px-1.5 py-0.5 rounded">{conflict.factId.substring(0,8)}</span>
                    <ArrowRight className="h-3 w-3" />
                    <span className="bg-muted px-1.5 py-0.5 rounded">{conflict.conflictingFactId.substring(0,8)}</span>
                  </div>
                </div>
                <ReviewConflictDialog conflict={conflict} sourceId={selectedSourceId} />
              </CardContent>
            </Card>
          ))}
          {!conflicts?.length && (
            <div className="text-center p-12 text-muted-foreground border rounded-lg bg-muted/50 flex flex-col items-center justify-center">
              <CheckCircle2 className="h-10 w-10 text-green-500 mb-3 opacity-80" />
              <h3 className="font-semibold text-foreground mb-1">{t("kb.noConflicts")}</h3>
              <p className="text-sm max-w-md text-center">
                 {t("kb.noConflicts")}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function RecordConflictDialog({ selectedSourceId }: { selectedSourceId: string }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const createConflict = useCreateManufacturerFactConflict();

  const handleRecord = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    
    createConflict.mutate({
      data: {
        operationId: crypto.randomUUID(),
        factId: fd.get("factId") as string,
        conflictingFactId: fd.get("conflictingFactId") as string,
        conflictType: fd.get("conflictType") as ManufacturerConflictCreateRequestConflictType,
        status: "OPEN",
        rationale: fd.get("rationale") as string
      }
    }, {
      onSuccess: () => {
        if (selectedSourceId) {
          queryClient.invalidateQueries({ queryKey: getListManufacturerFactConflictsQueryKey(selectedSourceId) });
        }
        setOpen(false);
        setLoading(false);
      },
      onError: () => {
        setLoading(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="gap-2">
          <Plus className="h-4 w-4" /> {t("kb.recordFactConflict")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleRecord}>
          <DialogHeader>
            <DialogTitle>{t("kb.recordFactConflict")}</DialogTitle>
            <DialogDescription>
              {t("kb.describeConflict")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
              <Label>{t("kb.baseFactId")}</Label>
              <Input name="factId" required placeholder={t("kb.factId")} />
              </div>
              <div className="space-y-2">
              <Label>{t("kb.conflictingFactId")}</Label>
              <Input name="conflictingFactId" required placeholder={t("kb.factId")} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t("kb.conflictType")}</Label>
              <Select name="conflictType" required defaultValue="VALUE_DISAGREEMENT">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="VALUE_DISAGREEMENT">{t("kb.valueDisagreement")}</SelectItem>
                  <SelectItem value="APPLICABILITY_DISAGREEMENT">{t("kb.applicabilityDisagreement")}</SelectItem>
                  <SelectItem value="VERSION_DISAGREEMENT">{t("kb.versionDisagreement")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("kb.initialRationale")}</Label>
              <Textarea 
                name="rationale" 
                placeholder={t("kb.describeConflict")}
                className="h-20 resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {t("kb.recordFactConflict")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ReviewConflictDialog({ conflict, sourceId }: { conflict: ManufacturerFactConflict, sourceId: string }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const reviewConflict = useReviewManufacturerFactConflict();

  const handleResolve = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const rationale = fd.get("rationale") as string;
    
    reviewConflict.mutate({ 
      conflictId: conflict.id,
      data: {
        operationId: crypto.randomUUID(),
        status: "RESOLVED",
        rationale
      }
    }, {
      onSuccess: () => {
        if (sourceId) {
          queryClient.invalidateQueries({ queryKey: getListManufacturerFactConflictsQueryKey(sourceId) });
        }
        setOpen(false);
        setLoading(false);
      },
      onError: () => {
        setLoading(false);
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2 border-destructive/30 text-destructive hover:bg-destructive hover:text-destructive-foreground">
          {t("kb.reviewFactConflict")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleResolve}>
          <DialogHeader>
            <DialogTitle>{t("kb.reviewFactConflict")}</DialogTitle>
            <DialogDescription>
              {t("kb.explainResolution")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="bg-destructive/10 p-3 rounded border border-destructive/20 text-sm">
              <span className="font-semibold text-destructive block mb-1">{t("kb.conflictType")}</span>
              <span className="font-mono">{conflict.conflictType}</span>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="border rounded p-3 text-sm">
                <span className="text-muted-foreground block mb-1 font-semibold text-xs">{t("kb.baseFact")}</span>
                <span className="font-mono bg-muted px-1 rounded text-xs">{conflict.factId}</span>
              </div>
              <div className="border rounded p-3 text-sm">
                <span className="text-muted-foreground block mb-1 font-semibold text-xs">{t("kb.conflictingFact")}</span>
                <span className="font-mono bg-muted px-1 rounded text-xs">{conflict.conflictingFactId}</span>
              </div>
            </div>

            <div className="space-y-2 mt-2">
              <Label>{t("kb.resolutionRationale")}</Label>
              <Textarea 
                name="rationale" 
                required 
                placeholder={t("kb.explainResolution")}
                className="h-24 resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t("common.cancel")}</Button>
            <Button type="submit" variant="destructive" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Resolve Conflict
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
