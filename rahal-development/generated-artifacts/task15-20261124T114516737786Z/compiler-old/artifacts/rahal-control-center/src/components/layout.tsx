import { useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useClerk, useUser } from "@clerk/react";
import { 
  LayoutDashboard, Users, Bike, House, CreditCard, 
  BrainCircuit, QrCode, Activity, ScrollText, Ticket, 
  LogOut, ShieldAlert, Library, Route
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { languages, useI18n } from "@/lib/i18n";

const navItems = [
  { href: "/", key: "nav.overview", icon: LayoutDashboard, exact: true },
  { href: "/users", key: "nav.users", icon: Users },
  { href: "/motorcycles", key: "nav.fleet", icon: Bike },
  { href: "/garages", key: "nav.garages", icon: House },
  { href: "/subscriptions", key: "nav.subscriptions", icon: CreditCard },
  { href: "/ai", key: "nav.ai", icon: BrainCircuit },
  { href: "/knowledge", key: "nav.knowledge", icon: Library },
  { href: "/golden-roads", key: "nav.goldenRoads", icon: Route },
  { href: "/qr-passport", key: "nav.qr", icon: QrCode },
  { href: "/system-health", key: "nav.health", icon: Activity },
  { href: "/audit-logs", key: "nav.audit", icon: ScrollText },
  { href: "/promotion-codes", key: "nav.promotions", icon: Ticket },
];

export function Layout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { t, language, setLanguage } = useI18n();
  const { signOut } = useClerk();
  const { user } = useUser();
  const [isSigningOut, setIsSigningOut] = useState(false);

  const handleSignOut = async () => {
    setIsSigningOut(true);
    try {
      await signOut({ redirectUrl: import.meta.env.BASE_URL });
    } finally {
      setIsSigningOut(false);
    }
  };

  return (
    <div className="flex h-[100dvh] w-full bg-background overflow-hidden text-foreground">
      {/* Sidebar */}
      <aside className="w-64 flex flex-col border-e bg-sidebar shrink-0 hidden md:flex z-10">
        <div className="h-16 flex items-center px-6 border-b border-sidebar-border bg-sidebar-primary text-sidebar-primary-foreground">
          <div className="flex items-center gap-2 font-bold tracking-wider text-sm uppercase">
            <ShieldAlert className="w-5 h-5" />
            {t("brand.control")}
          </div>
        </div>
        
        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {navItems.map((item) => {
            const isActive = item.exact ? location === item.href : location.startsWith(item.href);
            return (
              <Link key={item.href} href={item.href} className="block">
                <div
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200",
                    isActive 
                      ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm" 
                      : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground"
                  )}
                >
                  <item.icon className={cn("w-4 h-4", isActive ? "text-primary" : "text-muted-foreground")} />
                    {t(item.key)}
                  {item.href === '/promotion-codes' && (
                    <span className="ms-auto text-[10px] uppercase font-bold bg-muted text-muted-foreground px-1.5 py-0.5 rounded-sm">{t("common.soon")}</span>
                  )}
                </div>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-sidebar-border">
          <div className="flex items-center gap-3 mb-4">
            <Avatar className="w-9 h-9 border border-border">
              <AvatarImage src={user?.imageUrl} />
              <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                {user?.firstName?.[0] || 'A'}
              </AvatarFallback>
            </Avatar>
            <div className="flex flex-col flex-1 overflow-hidden">
               <span className="text-sm font-medium truncate">{user?.fullName || t("common.operator")}</span>
              <span className="text-xs text-muted-foreground truncate">{user?.primaryEmailAddress?.emailAddress}</span>
            </div>
          </div>
          <button 
            onClick={handleSignOut}
            disabled={isSigningOut}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground rounded-md transition-colors"
          >
            <LogOut className="w-4 h-4" />
             {isSigningOut ? t("common.signingOut") : t("common.signOut")}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        <header className="h-16 flex items-center px-6 md:px-8 border-b bg-card shrink-0 shadow-sm z-10">
          <div className="flex items-center text-sm text-muted-foreground font-medium">
            {t(navItems.find(item => item.exact ? location === item.href : location.startsWith(item.href))?.key || "common.controlCenter")}
            <label className="ms-auto flex items-center gap-2 text-xs text-muted-foreground" title={t("common.language")}>
              <span className="sr-only">{t("common.language")}</span>
              <select aria-label={t("common.language")} value={language} onChange={(event) => setLanguage(event.target.value as typeof language)} className="rounded border bg-background px-2 py-1 text-foreground">
                {languages.map((item) => <option key={item.code} value={item.code}>{item.nativeLabel}</option>)}
              </select>
            </label>
          </div>
        </header>
        
        <div className="flex-1 overflow-y-auto p-6 md:p-8 relative">
          <div className="max-w-7xl mx-auto">
            {children}
          </div>
        </div>
      </main>
    </div>
  );
}
