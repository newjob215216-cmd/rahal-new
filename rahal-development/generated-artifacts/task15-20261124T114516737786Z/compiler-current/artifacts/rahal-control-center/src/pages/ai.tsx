import { useGetAdminAi } from "@workspace/api-client-react";
import { BrainCircuit, Loader2, AlertTriangle, Zap, MessageSquare, Database } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatDate, formatNumber, useI18n } from "@/lib/i18n";

export default function AiAnalytics() {
  const { t, language } = useI18n();
  const { data, isLoading, isError } = useGetAdminAi();

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-destructive" />
        <div>
          <h2 className="text-xl font-bold">{t("page.aiError")}</h2>
          <p className="text-muted-foreground">{t("ai.tokenError")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("nav.ai")}</h1>
        <p className="text-sm text-muted-foreground">
          {t("ai.description")}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {isLoading ? (
          <>
            <MetricSkeleton />
            <MetricSkeleton />
            <MetricSkeleton />
          </>
        ) : data && data.aggregates.length > 0 ? (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t("ai.totalRequests")}</CardTitle>
                <Zap className="w-4 h-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono tracking-tight">{data.aggregates[0].requestCount == null ? "-" : formatNumber(data.aggregates[0].requestCount, language)}</div>
                <p className="text-xs text-muted-foreground mt-1">{t("ai.allModels")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t("ai.completedTasks")}</CardTitle>
                <MessageSquare className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono tracking-tight">{data.aggregates[0].completedCount == null ? "-" : formatNumber(data.aggregates[0].completedCount, language)}</div>
                <p className="text-xs text-muted-foreground mt-1">{t("ai.successfulCompletions")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t("ai.averageLatency")}</CardTitle>
                <Database className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono tracking-tight">{data.aggregates[0].averageLatencyMs ? `${Math.round(data.aggregates[0].averageLatencyMs)}ms` : "-"}</div>
                <p className="text-xs text-muted-foreground mt-1">{t("ai.responseTime")}</p>
              </CardContent>
            </Card>
          </>
        ) : (
          <div className="col-span-3 text-center py-8 text-muted-foreground border border-dashed rounded-lg">
            {t("ai.noAggregate")}
          </div>
        )}
      </div>

      <Card className="mt-8 border-border">
        <CardHeader>
          <CardTitle className="text-lg">{t("ai.recentTasks")}</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : data?.tasks?.items?.length ? (
            <div className="space-y-4">
              {data.tasks.items.map((task) => (
                <div key={task.taskId} className="flex items-center justify-between p-3 border rounded-md bg-secondary/20">
                  <div className="font-medium text-sm flex gap-2 items-center">
                    <span className="font-mono bg-muted px-2 py-0.5 rounded text-xs">{task.taskType}</span>
                    <span className={task.status === "COMPLETED" ? "text-green-600" : task.status === "FAILED" ? "text-destructive" : ""}>
                      {task.status}
                    </span>
                  </div>
                  <div className="font-mono text-sm text-muted-foreground">{formatDate(task.createdAt, language)}</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground border border-dashed rounded-lg">
              {t("page.noActivity")}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricSkeleton() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-4 rounded-full" />
      </CardHeader>
      <CardContent>
        <Skeleton className="h-8 w-24 mb-1" />
        <Skeleton className="h-3 w-32" />
      </CardContent>
    </Card>
  );
}
