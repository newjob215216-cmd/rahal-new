import { useState } from "react";
import { useListAdminUsers } from "@workspace/api-client-react";
import { Search, Loader2, UserX } from "lucide-react";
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

export default function Users() {
  const { t, language } = useI18n();
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  // Manual debounce for search
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
    setPage(1);
    const timer = setTimeout(() => {
      setDebouncedSearch(e.target.value);
    }, 500);
    return () => clearTimeout(timer);
  };

  const { data, isLoading, isError } = useListAdminUsers({
    q: debouncedSearch || undefined,
    page,
    pageSize,
  });

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("page.platformUsers")}</h1>
          <p className="text-sm text-muted-foreground">
            {t("users.search")}
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("users.search")}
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
              <TableHead className="w-[250px]">{t("users.identity")}</TableHead>
              <TableHead>{t("common.status")}</TableHead>
              <TableHead>{t("users.garages")}</TableHead>
              <TableHead>{t("users.motorcycles")}</TableHead>
              <TableHead className="text-right">{t("users.createdAt")}</TableHead>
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
                  <UserX className="w-8 h-8 mx-auto mb-2 opacity-50" />
                   {t("page.noActivity")}
                </TableCell>
              </TableRow>
            ) : (
              data?.items?.map((user) => (
                <TableRow key={user.userId} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-xs">
                    {user.userId}
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.status === "ACTIVE" ? "default" : "secondary"}>
                      {user.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {user.garageCount ?? "-"}
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {user.motorcycleCount ?? "-"}
                  </TableCell>
                  <TableCell className="text-right text-xs text-muted-foreground">
                    {formatDate(user.createdAt, language)}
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
