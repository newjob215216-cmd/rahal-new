import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListManufacturerKnowledgeProfiles, 
  useTransitionManufacturerKnowledgeProfileStatus,
  useLinkManufacturerSourceToProfile,
  useListManufacturerSources,
  KnowledgeProfileStatusRequestStatus,
  ManufacturerSource,
  ManufacturerKnowledgeProfile,
  getListManufacturerKnowledgeProfilesQueryKey
} from "@workspace/api-client-react";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Plus, Settings2, ShieldCheck, ShieldAlert, Link as LinkIcon, Check, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Loader2 } from "lucide-react";

export function ProfileDetails({ profileId, onBack }: { profileId: string; onBack: () => void }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const { data: profilesResp, isLoading } = useListManufacturerKnowledgeProfiles({ limit: 100 });
  const profile = profilesResp?.items?.find((p: ManufacturerKnowledgeProfile) => p.id === profileId);
  const transitionStatus = useTransitionManufacturerKnowledgeProfileStatus();

  if (isLoading) {
    return (
      <div className="flex justify-center p-12">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (!profile) return <div>{t("kb.profileNotFound")}</div>;

  const handleStatusTransition = (status: KnowledgeProfileStatusRequestStatus) => {
    transitionStatus.mutate({ 
      profileId,
      data: {
        operationId: crypto.randomUUID(),
        status
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListManufacturerKnowledgeProfilesQueryKey() });
      }
    });
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
      <div className="flex items-center justify-between border-b pb-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2" aria-label={t("kb.profileDetails")}>
              {t("kb.profileDetails")}
              <Badge variant="outline" className="font-mono text-[10px] bg-muted/50">{profile.id}</Badge>
            </h2>
            <div className="text-sm text-muted-foreground font-mono flex items-center gap-2 mt-1">
              <Settings2 className="h-3 w-3" />
              {profile.configurationId}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Badge variant={
            profile.status === 'VERIFIED' ? 'default' : 
            profile.status === 'STALE' ? 'destructive' : 'secondary'
          } className="uppercase font-bold tracking-wider px-3 py-1">
            {profile.status}
          </Badge>
          <div className="flex gap-2 ml-4">
            {profile.status !== 'VERIFIED' && (
              <Button size="sm" variant="outline" className="gap-2 text-green-600 hover:text-green-700"
                onClick={() => handleStatusTransition("VERIFIED")}>
                 <ShieldCheck className="h-4 w-4" /> {t("kb.verified")}
              </Button>
            )}
            {profile.status !== 'STALE' && (
              <Button size="sm" variant="outline" className="gap-2 text-destructive hover:text-destructive"
                onClick={() => handleStatusTransition("STALE")}>
                 <ShieldAlert className="h-4 w-4" /> {t("kb.unverified")}
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 text-sm bg-muted/20 p-4 rounded-lg border">
        {Object.entries(profile.configuration || {}).map(([key, value]) => (
          <div key={key} className="flex flex-col">
            <span className="text-muted-foreground mb-1 uppercase text-[10px] font-bold tracking-wider">{key}</span>
            <span className="font-mono bg-background border px-2 py-1 rounded w-fit">{String(value)}</span>
          </div>
        ))}
      </div>

      <div>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <LinkIcon className="h-5 w-5" />
             {t("kb.sources")}
          </h3>
          <LinkSourceDialog profileId={profileId} />
        </div>
        {profile.sources.length ? (
          <div className="grid gap-3">
            {profile.sources.map((link) => (
              <Card key={link.sourceId}>
                <CardContent className="p-4 flex items-center justify-between">
                  <span className="font-mono text-sm">{link.sourceId}</span>
                  {link.isPrimary && <Badge>{t("kb.primary")}</Badge>}
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <div className="text-center p-8 text-muted-foreground border rounded-lg bg-muted/50">
            <Info className="h-8 w-8 mx-auto mb-2 text-muted-foreground/50" />
             {t("kb.sourceNotFound")}
          </div>
        )}
      </div>
    </div>
  );
}

function LinkSourceDialog({ profileId }: { profileId: string }) {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { data: sources, isLoading } = useListManufacturerSources({ limit: 50 });
  const linkSource = useLinkManufacturerSourceToProfile();

  const handleLink = (sourceId: string) => {
    setLoading(true);
    linkSource.mutate({
      profileId,
      sourceId,
      data: {
        operationId: crypto.randomUUID(),
        isPrimary: true
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListManufacturerKnowledgeProfilesQueryKey() });
        setLoading(false);
        setOpen(false);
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
          <Plus className="h-4 w-4" /> {t("kb.linkExactSource")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>{t("kb.linkExactSource")}</DialogTitle>
          <DialogDescription>
             {t("kb.selectManufacturerSource")}
          </DialogDescription>
        </DialogHeader>
        <div className="flex-1 overflow-y-auto py-4 space-y-2">
          {isLoading ? (
            <div className="flex justify-center p-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
          ) : (
            sources?.items?.map((source: ManufacturerSource) => (
              <Card key={source.id} className="hover:border-primary transition-colors">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm">{source.title}</div>
                    <div className="text-xs text-muted-foreground font-mono mt-1">
                      {source.manufacturer} {source.model} {source.modelYear}
                    </div>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => handleLink(source.id)} disabled={loading}>
                     {t("kb.linkExactSource")}
                  </Button>
                </CardContent>
              </Card>
            ))
          )}
          {!isLoading && !sources?.items?.length && (
            <div className="text-center p-8 text-muted-foreground text-sm border rounded">
               {t("kb.sourceNotFound")}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
