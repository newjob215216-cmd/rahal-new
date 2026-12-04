import { useGetAdminDashboard, useGetAdminIdentity } from "@workspace/api-client-react";
import { 
  Users, Bike, Activity, ShieldAlert, AlertTriangle, CheckCircle2 
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { useI18n, formatDate } from "@/lib/i18n";

export default function Dashboard() {
  const { t, language } = useI18n();
  const { data: identity, isLoading: isIdentityLoading } = useGetAdminIdentity();
  const { data: dashboard, isLoading: isDashboardLoading, isError } = useGetAdminDashboard();

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-destructive" />
        <div>
          <h2 className="text-xl font-bold">{t("page.dashboardError")}</h2>
          <p className="text-muted-foreground">{t("page.dashboardUnavailable")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
             {t("page.dashboard")}
          </h1>
          <p className="text-muted-foreground mt-1">
            {isIdentityLoading ? (
              <Skeleton className="h-5 w-48" />
            ) : (
               <span>{t("page.session")}: {identity?.role || 'ADMIN'}</span>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm bg-accent/50 text-accent-foreground px-3 py-1.5 rounded-md border border-accent/20">
          <Activity className="w-4 h-4" />
           <span className="font-medium">{t("page.live")}</span>
        </div>
      </div>

      {isDashboardLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-1" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : dashboard ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
             title={t("page.totalUsers")}
            metric={dashboard.metrics.users}
            icon={Users}
            href="/users"
          />
          <MetricCard
             title={t("page.totalMotorcycles")}
            metric={dashboard.metrics.motorcycles}
            icon={Bike}
            href="/motorcycles"
          />
          <MetricCard
             title={t("page.subscriptions")}
            metric={dashboard.metrics.subscriptions}
            icon={CheckCircle2}
            href="/subscriptions"
          />
          <MetricCard
             title={t("page.aiActivity")}
            metric={dashboard.metrics.ai}
            icon={ShieldAlert}
            href="/ai"
          />
        </div>
      ) : null}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-lg">{t("page.recent")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboard?.recentActivity?.length ? (
                dashboard.recentActivity.map((activity, i) => (
                  <div key={i} className="flex items-start gap-4 p-3 rounded-lg hover:bg-muted/50 transition-colors">
                    <div className="mt-0.5 bg-primary/10 text-primary p-2 rounded-full">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <p className="text-sm font-medium">{activity.summary}</p>
                      <p className="text-xs text-muted-foreground font-mono mt-1">
                         {formatDate(activity.occurredAt, language)}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-muted-foreground text-sm border border-dashed rounded-lg">
                   {t("page.noActivity")}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border">
          <CardHeader>
            <CardTitle className="text-lg">{t("page.quickActions")}</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Link href="/users">
              <div className="flex flex-col items-center justify-center p-6 bg-secondary/50 hover:bg-secondary rounded-lg border border-border cursor-pointer transition-colors group">
                <Users className="w-8 h-8 text-muted-foreground group-hover:text-foreground mb-3 transition-colors" />
                 <span className="font-medium text-sm">{t("page.reviewUsers")}</span>
              </div>
            </Link>
            <Link href="/system-health">
              <div className="flex flex-col items-center justify-center p-6 bg-secondary/50 hover:bg-secondary rounded-lg border border-border cursor-pointer transition-colors group">
                <Activity className="w-8 h-8 text-muted-foreground group-hover:text-foreground mb-3 transition-colors" />
                 <span className="font-medium text-sm">{t("nav.health")}</span>
              </div>
            </Link>
            <Link href="/qr-passport">
              <div className="flex flex-col items-center justify-center p-6 bg-secondary/50 hover:bg-secondary rounded-lg border border-border cursor-pointer transition-colors group">
                <ShieldAlert className="w-8 h-8 text-muted-foreground group-hover:text-foreground mb-3 transition-colors" />
                 <span className="font-medium text-sm">{t("page.passport")}</span>
              </div>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({ 
  title, metric, icon: Icon, href
}: { 
  title: string;
  metric: { available: boolean; value: number | string | null; label: string };
  icon: any;
  href: string;
}) {
  const { t } = useI18n();
  return (
    <Link href={href} className="block">
      <Card className="hover:border-primary/50 transition-colors cursor-pointer">
        <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            {title}
          </CardTitle>
          <Icon className="w-4 h-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold font-mono tracking-tight">
             {metric.available ? metric.value ?? "0" : t("page.unavailable")}
          </div>
          <p className="text-xs text-muted-foreground mt-1">{metric.label}</p>
        </CardContent>
      </Card>
    </Link>
  );
}
