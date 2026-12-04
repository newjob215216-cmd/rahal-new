import { useState } from "react";
import { useListAdminSubscriptions } from "@workspace/api-client-react";
import { Search, Loader2, CreditCard } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { formatDate, useI18n } from "@/lib/i18n";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";

export default function Subscriptions() {
  const { t, language } = useI18n();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
    const timer = setTimeout(() => {
      setDebouncedSearch(e.target.value);
    }, 500);
    return () => clearTimeout(timer);
  };

  const { data, isLoading, isError } = useListAdminSubscriptions({
    q: debouncedSearch || undefined,
    page,
    pageSize,
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("nav.subscriptions")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("subscriptions.search")}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("subscriptions.search")}
            className="pl-9 bg-card border-border"
            value={search}
            onChange={handleSearchChange}
          />
        </div>
      </div>

      <div className="border rounded-md bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead>{t("subscriptions.userId")}</TableHead>
              <TableHead>{t("subscriptions.plan")}</TableHead>
              <TableHead>{t("common.status")}</TableHead>
              <TableHead>{t("subscriptions.provider")}</TableHead>
              <TableHead className="text-right">{t("subscriptions.termEnds")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-48 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={5} className="h-48 text-center text-destructive">
                  {t("health.error")}
                </TableCell>
              </TableRow>
            ) : data?.items?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-48 text-center text-muted-foreground">
                  <CreditCard className="w-8 h-8 mx-auto mb-2 opacity-50" />
                   {t("page.noActivity")}
                </TableCell>
              </TableRow>
            ) : (
              data?.items?.map((sub) => (
                <TableRow key={sub.subscriptionId} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">
                    {sub.userId}
                  </TableCell>
                  <TableCell className="font-medium">
                    {sub.plan}
                  </TableCell>
                  <TableCell>
                    <Badge variant={sub.status === "ACTIVE" ? "default" : "secondary"}>
                      {sub.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {sub.provider}
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {sub.currentPeriodEndsAt ? formatDate(sub.currentPeriodEndsAt, language) : "-"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {data && data.total > pageSize && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground font-mono">
            Showing {(page - 1) * pageSize + 1} to {Math.min(page * pageSize, data.total)} of {data.total}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
            >
              {t("ui.previous")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page * pageSize >= data.total}
              onClick={() => setPage(p => p + 1)}
            >
              {t("ui.next")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
