import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListManufacturerSources, 
  useCreateManufacturerSource,
  ManufacturerSource,
  ManufacturerSourceCreateRequestSourceType,
  ManufacturerSourceCreateRequestProvenanceType,
  getListManufacturerSourcesQueryKey
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Search, ChevronRight } from "lucide-react";
import { SourceDetails } from "./source-details";

export function SourcesTab() {
  const { t } = useI18n();
  const { data: sourcesResponse, isLoading } = useListManufacturerSources({ limit: 100 });
  const [selectedSourceId, setSelectedSourceId] = useState<string | null>(null);

  if (selectedSourceId) {
    return (
      <SourceDetails 
        sourceId={selectedSourceId} 
        onBack={() => setSelectedSourceId(null)} 
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">{t("kb.sources")}</h2>
        <CreateSourceDialog />
      </div>

      {isLoading ? (
        <div className="flex justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-3">
          {sourcesResponse?.items?.map((source: ManufacturerSource) => (
            <Card 
              key={source.id} 
              className="cursor-pointer hover:border-primary transition-colors duration-200 group"
              onClick={() => setSelectedSourceId(source.id)}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-base">{source.title}</span>
                    <Badge variant={source.status === 'ACTIVE' ? 'default' : 'secondary'} className="text-[10px] uppercase font-bold">
                      {source.status}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground font-mono space-x-2">
                    <span>{source.manufacturer} {source.model}</span>
                    <span>•</span>
                    <span>{source.sourceType}</span>
                    <span>•</span>
                    <span>{source.provenanceType}</span>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </CardContent>
            </Card>
          ))}
          {!sourcesResponse?.items?.length && (
            <div className="text-center p-8 text-muted-foreground border rounded-lg bg-muted/50">
               {t("kb.sourceNotFound")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

async function computeSha256(text: string) {
  const msgBuffer = new TextEncoder().encode(text);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

function CreateSourceDialog() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const createSource = useCreateManufacturerSource();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const content = fd.get("content") as string;
    const contentChecksum = content ? await computeSha256(content) : undefined;

    const req = {
      operationId: crypto.randomUUID(),
      title: fd.get("title") as string,
      sourceType: fd.get("sourceType") as ManufacturerSourceCreateRequestSourceType,
      manufacturer: fd.get("manufacturer") as string,
      model: fd.get("model") as string,
      modelYear: Number(fd.get("modelYear")),
      engineSize: fd.get("engineSize") as string,
      variant: fd.get("variant") as string,
      market: fd.get("market") as string,
      language: fd.get("language") as string,
      url: (fd.get("url") as string) || undefined,
      provenanceType: fd.get("provenanceType") as ManufacturerSourceCreateRequestProvenanceType,
      legalUse: fd.get("legalUse") as string,
      content,
      contentChecksum,
    };
    
    createSource.mutate({ data: req }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListManufacturerSourcesQueryKey() });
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
        <Button className="gap-2">
          <Plus className="h-4 w-4" />
             {t("kb.registerSource")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t("kb.registerSource")}</DialogTitle>
            <DialogDescription>
              {t("kb.provenance")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>{t("kb.title")}</Label>
              <Input name="title" required placeholder={t("kb.exampleServiceManual")} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t("kb.manufacturer")}</Label>
                <Input name="manufacturer" required placeholder={t("kb.exampleHonda")} />
              </div>
              <div className="space-y-2">
                <Label>{t("kb.model")}</Label>
                <Input name="model" required placeholder={t("kb.exampleCbr")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t("kb.engineSize")}</Label>
                <Input name="engineSize" required placeholder={t("kb.exampleEngineUnknown")} />
              </div>
              <div className="space-y-2">
                <Label>{t("kb.variant")}</Label>
                <Input name="variant" required placeholder={t("kb.exampleVariantUnknown")} />
              </div>
              <div className="space-y-2">
                <Label>{t("kb.market")}</Label>
                <Input name="market" required placeholder={t("kb.exampleMarket")} />
              </div>
              <div className="space-y-2">
                <Label>{t("common.language")}</Label>
                <Input name="language" required placeholder={t("kb.exampleLanguage")} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>{t("kb.modelYear")}</Label>
                <Input name="modelYear" type="number" required placeholder={t("kb.exampleYear2024")} min={1885} max={2200} />
              </div>
              <div className="space-y-2">
                <Label>{t("kb.sourceType")}</Label>
                <Select name="sourceType" required defaultValue="SERVICE_MANUAL">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="SERVICE_MANUAL">{t("kb.serviceManual")}</SelectItem>
                    <SelectItem value="OWNER_MANUAL">{t("kb.ownerManual")}</SelectItem>
                    <SelectItem value="OFFICIAL_CATALOG">{t("kb.officialCatalog")}</SelectItem>
                    <SelectItem value="OFFICIAL_SPECIFICATION">{t("kb.officialSpecification")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>{t("kb.provenanceType")}</Label>
              <Select name="provenanceType" required defaultValue="MANUAL_UPLOAD">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="MANUAL_UPLOAD">{t("kb.manualUpload")}</SelectItem>
                  <SelectItem value="URL_RETRIEVED">{t("kb.urlRetrieved")}</SelectItem>
                  <SelectItem value="MANUFACTURER_PORTAL">{t("kb.manufacturerPortal")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t("kb.legalJustification")}</Label>
              <Input name="legalUse" required placeholder={t("kb.exampleFairUse")} />
            </div>
            <div className="space-y-2">
              <Label>{t("kb.sourceUrlRequired")}</Label>
              <Input name="url" type="url" placeholder="https://manufacturer.example/manual" />
            </div>
            <div className="space-y-2">
              <Label>{t("kb.authorizedContent")}</Label>
              <Textarea name="content" required className="min-h-32" placeholder={t("kb.pasteLegalText")} />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Register
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
