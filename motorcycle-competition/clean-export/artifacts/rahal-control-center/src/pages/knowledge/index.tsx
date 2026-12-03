import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SourcesTab } from "./sources-tab";
import { ProfilesTab } from "./profiles-tab";
import { ConflictsTab } from "./conflicts-tab";
import { Library, Link as LinkIcon, AlertTriangle } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export default function Knowledge() {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = useState("sources");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t("nav.knowledge")}</h1>
        <p className="text-muted-foreground mt-2">
          {t("kb.provenance")}
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-4">
          <TabsTrigger value="sources" className="flex items-center gap-2">
            <Library className="h-4 w-4" />
            {t("kb.sources")}
          </TabsTrigger>
          <TabsTrigger value="profiles" className="flex items-center gap-2">
            <LinkIcon className="h-4 w-4" />
            {t("kb.profiles")}
          </TabsTrigger>
          <TabsTrigger value="conflicts" className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            {t("kb.noConflicts")}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="sources">
          <SourcesTab />
        </TabsContent>
        <TabsContent value="profiles">
          <ProfilesTab />
        </TabsContent>
        <TabsContent value="conflicts">
          <ConflictsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
