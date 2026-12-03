import { useGetAdminSystemHealth } from "@workspace/api-client-react";
import { useI18n } from "@/lib/i18n";
import { Activity, AlertTriangle, CheckCircle2, Server, Database, Cloud } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

export default function SystemHealth() {
  const { t } = useI18n();
  const { data, isLoading, isError } = useGetAdminSystemHealth();

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-destructive" />
        <div>
          <h2 className="text-xl font-bold">{t("page.healthError")}</h2>
          <p className="text-muted-foreground">{t("health.error")}</p>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status.toUpperCase()) {
      case 'HEALTHY':
      case 'OPERATIONAL':
        return 'text-green-500 bg-green-500/10 border-green-500/20';
      case 'DEGRADED':
        return 'text-amber-500 bg-amber-500/10 border-amber-500/20';
      case 'DOWN':
        return 'text-destructive bg-destructive/10 border-destructive/20';
      default:
        return 'text-muted-foreground bg-muted border-border';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toUpperCase()) {
      case 'HEALTHY':
      case 'OPERATIONAL':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'DEGRADED':
        return <AlertTriangle className="w-4 h-4 text-amber-500" />;
      case 'DOWN':
        return <AlertTriangle className="w-4 h-4 text-destructive" />;
      default:
        return <Activity className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("nav.health")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("health.error")}
          </p>
        </div>
        {data && (
          <div className={`flex items-center gap-2 px-3 py-1.5 rounded-md border ${getStatusColor(data.status)}`}>
            {getStatusIcon(data.status)}
            <span className="font-semibold text-sm tracking-wide">
              {data.status}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {isLoading ? (
          <>
            <ServiceSkeleton />
            <ServiceSkeleton />
            <ServiceSkeleton />
          </>
        ) : data?.components ? (
          data.components.map((component, idx) => (
            <Card key={idx} className="border-border">
              <CardHeader className="flex flex-row items-start justify-between pb-2">
                <div className="space-y-1">
                  <CardTitle className="text-base flex items-center gap-2">
                    {component.name === 'DATABASE' ? <Database className="w-4 h-4" /> : 
                     component.name === 'API' ? <Server className="w-4 h-4" /> : 
                     <Cloud className="w-4 h-4" />}
                    {component.name}
                  </CardTitle>
                </div>
                {getStatusIcon(component.status)}
              </CardHeader>
              <CardContent>
                <div className="flex justify-between items-end mt-4">
                  <Badge variant="outline" className={getStatusColor(component.status)}>
                    {component.status}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))
        ) : null}
      </div>
    </div>
  );
}

function ServiceSkeleton() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-4 rounded-full" />
      </CardHeader>
      <CardContent>
        <div className="flex justify-between items-end mt-4">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-4 w-12" />
        </div>
      </CardContent>
    </Card>
  );
}
