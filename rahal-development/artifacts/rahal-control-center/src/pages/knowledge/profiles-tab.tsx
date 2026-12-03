import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { 
  useListManufacturerKnowledgeProfiles, 
  useCreateOrReuseManufacturerKnowledgeProfile,
  ManufacturerKnowledgeProfile,
  getListManufacturerKnowledgeProfilesQueryKey
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Loader2, Plus, Link as LinkIcon, Settings2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { ProfileDetails } from "./profile-details";

export function ProfilesTab() {
  const { t } = useI18n();
  const { data: profilesResp, isLoading } = useListManufacturerKnowledgeProfiles({ limit: 100 });
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null);

  if (selectedProfileId) {
    return <ProfileDetails profileId={selectedProfileId} onBack={() => setSelectedProfileId(null)} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">{t("kb.profiles")}</h2>
        <CreateProfileDialog />
      </div>

      {isLoading ? (
        <div className="flex justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : (
        <div className="grid gap-3">
          {profilesResp?.items?.map((profile: ManufacturerKnowledgeProfile) => (
            <Card 
              key={profile.id} 
              className="cursor-pointer hover:border-primary transition-colors duration-200 group"
              onClick={() => setSelectedProfileId(profile.id)}
            >
              <CardContent className="p-4 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-sm font-bold bg-muted px-2 py-0.5 rounded">
                      v{profile.profileVersion}
                    </span>
                    <Badge variant={
                      profile.status === 'VERIFIED' ? 'default' : 
                      profile.status === 'STALE' ? 'destructive' : 'secondary'
                    } className="text-[10px] uppercase font-bold tracking-wider">
                      {profile.status}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground font-mono mt-2 flex items-center gap-2">
                    <Settings2 className="h-3 w-3" />
                    Config ID: {profile.configurationId}
                  </div>
                </div>
                <Button variant="ghost" size="icon" className="opacity-0 group-hover:opacity-100">
                  <LinkIcon className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))}
          {!profilesResp?.items?.length && (
            <div className="text-center p-8 text-muted-foreground border rounded-lg bg-muted/50">
               {t("kb.profileNotFound")}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CreateProfileDialog() {
  const { t } = useI18n();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const createProfile = useCreateOrReuseManufacturerKnowledgeProfile();

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const req = {
      operationId: crypto.randomUUID(),
      manufacturer: fd.get("manufacturer") as string,
      model: fd.get("model") as string,
      modelYear: Number(fd.get("modelYear")),
      engineSize: fd.get("engineSize") as string,
      variant: fd.get("variant") as string,
      market: fd.get("market") as string,
      language: fd.get("language") as string,
    };
    
    createProfile.mutate({ data: req }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListManufacturerKnowledgeProfilesQueryKey() });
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
           {t("kb.initializeExactProfile")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{t("kb.initializeExactProfile")}</DialogTitle>
            <DialogDescription>
              {t("kb.profileDetails")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4 grid-cols-2">
            <div className="space-y-2">
              <Label>{t("kb.manufacturer")}</Label>
              <Input name="manufacturer" required placeholder={t("kb.exampleYamaha")} />
            </div>
            <div className="space-y-2">
              <Label>{t("kb.model")}</Label>
              <Input name="model" required placeholder={t("kb.exampleModel")} />
            </div>
            <div className="space-y-2">
              <Label>{t("kb.modelYear")}</Label>
              <Input name="modelYear" type="number" required placeholder={t("kb.exampleYear")} />
            </div>
            <div className="space-y-2">
              <Label>{t("kb.engineSize")}</Label>
              <Input name="engineSize" required placeholder={t("kb.exampleEngine")} />
            </div>
            <div className="space-y-2">
              <Label>{t("kb.variant")}</Label>
              <Input name="variant" required placeholder={t("kb.exampleVariant")} />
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
          <DialogFooter>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Initialize
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
