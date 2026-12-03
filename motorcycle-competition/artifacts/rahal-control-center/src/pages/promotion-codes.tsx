import { Ticket, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useI18n } from "@/lib/i18n";

export default function PromotionCodes() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-muted p-6 rounded-full">
        <Ticket className="w-16 h-16 text-muted-foreground" />
      </div>
      <div className="max-w-md space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">{t("nav.promotions")}</h1>
        <p className="text-muted-foreground">
          {t("page.unavailable")}
        </p>
      </div>
      <div className="flex items-center gap-2 text-sm text-muted-foreground bg-secondary px-4 py-2 rounded-md font-medium">
        <Clock className="w-4 h-4" />
        {t("common.soon")}
      </div>
      <div className="pt-4">
        <Link href="/">
          <Button variant="outline">{t("page.returnDashboard")}</Button>
        </Link>
      </div>
    </div>
  );
}
