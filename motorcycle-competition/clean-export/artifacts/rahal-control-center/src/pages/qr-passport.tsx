import { useGetAdminQrPassport } from "@workspace/api-client-react";
import { QrCode, AlertTriangle, ScanLine, Eye, Share2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatNumber, useI18n } from "@/lib/i18n";

export default function QrPassport() {
  const { t, language } = useI18n();
  const { data, isLoading, isError } = useGetAdminQrPassport();

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center h-[50vh] text-center space-y-4">
        <AlertTriangle className="w-12 h-12 text-destructive" />
        <div>
          <h2 className="text-xl font-bold">{t("page.passportError")}</h2>
          <p className="text-muted-foreground">{t("qr.error")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("nav.qr")}</h1>
        <p className="text-sm text-muted-foreground">
            {t("qr.validCodes")}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {isLoading ? (
          <>
            <MetricSkeleton />
            <MetricSkeleton />
            <MetricSkeleton />
          </>
        ) : data ? (
          <>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t("qr.activeCodes")}</CardTitle>
                <QrCode className="w-4 h-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono tracking-tight">{data.metrics.qrActive == null ? "-" : formatNumber(data.metrics.qrActive, language)}</div>
                <p className="text-xs text-muted-foreground mt-1">{t("qr.validCodes")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t("qr.totalIssued")}</CardTitle>
                <ScanLine className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono tracking-tight">{data.metrics.qrIssued == null ? "-" : formatNumber(data.metrics.qrIssued, language)}</div>
                <p className="text-xs text-muted-foreground mt-1">{t("qr.lifetimeIssued")}</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t("qr.activeShares")}</CardTitle>
                <Share2 className="w-4 h-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold font-mono tracking-tight">{data.metrics.passportSharesActive == null ? "-" : formatNumber(data.metrics.passportSharesActive, language)}</div>
                <p className="text-xs text-muted-foreground mt-1">{t("qr.activeLinks")}</p>
              </CardContent>
            </Card>
          </>
        ) : null}
      </div>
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
