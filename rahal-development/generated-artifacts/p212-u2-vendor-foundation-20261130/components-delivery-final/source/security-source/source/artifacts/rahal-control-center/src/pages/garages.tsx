import { useState } from "react";
import { useListAdminGarages } from "@workspace/api-client-react";
import { Search, Loader2, House } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Progress } from "@/components/ui/progress";

export default function Garages() {
  const { t } = useI18n();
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

  const { data, isLoading, isError } = useListAdminGarages({
    q: debouncedSearch || undefined,
    page,
    pageSize,
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("page.garageCapacity")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("page.dashboardUnavailable")}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("garages.search")}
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
              <TableHead className="w-[300px]">{t("garages.ownerId")}</TableHead>
              <TableHead>{t("garages.totalSlots")}</TableHead>
              <TableHead>{t("garages.occupied")}</TableHead>
              <TableHead className="w-[200px]">{t("garages.capacityStatus")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="h-48 text-center">
                  <Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" />
                </TableCell>
              </TableRow>
            ) : isError ? (
              <TableRow>
                <TableCell colSpan={4} className="h-48 text-center text-destructive">
                  {t("health.error")}
                </TableCell>
              </TableRow>
            ) : data?.items?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="h-48 text-center text-muted-foreground">
                   <House className="w-8 h-8 mx-auto mb-2 opacity-50" />
                   {t("page.noActivity")}
                </TableCell>
              </TableRow>
            ) : (
              data?.items?.map((garage) => {
                const occupancy = garage.capacity > 0 ? (garage.motorcycleCount / garage.capacity) * 100 : 0;
                
                return (
                  <TableRow key={garage.garageId} className="hover:bg-muted/30">
                    <TableCell className="font-mono text-xs">
                      {garage.ownerUserId || "Unassigned"}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {garage.capacity}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {garage.motorcycleCount}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={occupancy} className="h-2 flex-1" />
                        <span className="text-xs font-mono w-10 text-right">{Math.round(occupancy)}%</span>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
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
