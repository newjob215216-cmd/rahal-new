import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useI18n } from "@/lib/i18n";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center space-y-6 animate-in fade-in zoom-in duration-300">
      <div className="bg-destructive/10 p-6 rounded-full">
        <AlertCircle className="w-16 h-16 text-destructive" />
      </div>
      <div className="max-w-md space-y-2">
         <h1 className="text-3xl font-bold tracking-tight">{t("page.notFound")}</h1>
        <p className="text-muted-foreground">
           {t("page.notFoundDescription")}
        </p>
      </div>
      <div className="pt-4">
        <Link href="/">
           <Button variant="default">{t("page.returnDashboard")}</Button>
        </Link>
      </div>
    </div>
  );
}
