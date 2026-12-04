import { useEffect, useRef, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useGetAdminIdentity } from '@workspace/api-client-react';
import { ErrorBoundary } from '@/components/error-boundary';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ClerkLoaded, ClerkProvider, Show, SignIn, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { Link, Route, Switch, useLocation, Router as WouterRouter } from 'wouter';
import { Layout } from '@/components/layout';
import { Loader2, LogIn, ShieldAlert, WifiOff } from 'lucide-react';
import { languages, useI18n } from '@/lib/i18n';

import Dashboard from '@/pages/dashboard';
import Users from '@/pages/users';
import Motorcycles from '@/pages/motorcycles';
import Garages from '@/pages/garages';
import Subscriptions from '@/pages/subscriptions';
import AiAnalytics from '@/pages/ai';
import QrPassport from '@/pages/qr-passport';
import SystemHealth from '@/pages/system-health';
import AuditLogs from '@/pages/audit-logs';
import PromotionCodes from '@/pages/promotion-codes';
import Knowledge from '@/pages/knowledge';
import GoldenRoads from '@/pages/golden-roads';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();
const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

if (!clerkPubKey) {
  throw new Error('VITE_CLERK_PUBLISHABLE_KEY is required');
}

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || '/'
    : path;
}

function ClerkQueryCacheInvalidator() {
  const { addListener } = useClerk();
  const previousUserId = useRef<string | null | undefined>(undefined);

  useEffect(() => addListener(({ user }) => {
    const userId = user?.id ?? null;
    if (previousUserId.current !== undefined && previousUserId.current !== userId) {
      queryClient.clear();
    }
    previousUserId.current = userId;
  }), [addListener]);

  return null;
}

function AuthenticatedApp() {
  const { t } = useI18n();
  const { isLoading, isError, error } = useGetAdminIdentity();

  if (isLoading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <div className="space-y-4 text-center">
          <Loader2 className="mx-auto size-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">{t("auth.verifying")}</p>
        </div>
      </div>
    );
  }

  if (isError) {
    const status = typeof error === 'object' && error !== null && 'status' in error
      ? (error as { status?: number }).status
      : undefined;
    const unauthenticated = status === 401;
    const forbidden = status === 403;
    return (
      <div className="grid min-h-screen place-items-center bg-background px-6">
        <div className="w-full max-w-lg rounded-xl border bg-card p-10 text-center shadow-sm">
          <div className="mx-auto mb-5 grid size-14 place-items-center rounded-full bg-destructive/10 text-destructive">
            {unauthenticated ? <LogIn className="size-7" /> : forbidden ? <ShieldAlert className="size-7" /> : <WifiOff className="size-7" />}
          </div>
          <p className="font-mono text-xs font-bold uppercase tracking-[0.2em] text-primary">
            {unauthenticated ? t("auth.sessionExpired") : forbidden ? t("auth.accessDenied") : t("auth.unavailable")}
          </p>
          <h1 className="mt-3 text-2xl font-bold">
            {unauthenticated ? t("auth.signInAgain") : forbidden ? t("auth.adminRequired") : t("auth.serviceUnavailable")}
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {unauthenticated
               ? t("auth.signInAgain")
              : forbidden
                 ? t("auth.adminRequired")
                 : t("auth.serviceUnavailable")}
          </p>
          {unauthenticated ? (
            <Link className="mt-6 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline" href="/sign-in">
              {t("auth.signIn")}
            </Link>
          ) : (
            <button
              type="button"
              className="mt-6 text-sm font-semibold text-primary underline-offset-4 hover:underline"
              onClick={() => window.location.reload()}
            >
              {t("auth.tryAgain")}
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/users" component={Users} />
        <Route path="/motorcycles" component={Motorcycles} />
        <Route path="/garages" component={Garages} />
        <Route path="/subscriptions" component={Subscriptions} />
        <Route path="/ai" component={AiAnalytics} />
        <Route path="/qr-passport" component={QrPassport} />
        <Route path="/system-health" component={SystemHealth} />
        <Route path="/audit-logs" component={AuditLogs} />
        <Route path="/promotion-codes" component={PromotionCodes} />
        <Route path="/knowledge" component={Knowledge} />
         <Route path="/golden-roads" component={GoldenRoads} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function SignedOutLanding() {
  const { t, language, setLanguage } = useI18n();
  return (
     <div className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top_left,hsl(var(--accent)),transparent_36%),hsl(var(--background))] px-6 py-12">
      <div className="w-full max-w-2xl">
        <label className="mb-8 block text-end text-xs text-muted-foreground">
           <span className="sr-only">{t("common.language")}</span>
           <select aria-label={t("common.language")} value={language} onChange={(event) => setLanguage(event.target.value as typeof language)} className="rounded border bg-background px-2 py-1 text-foreground">
            {languages.map((item) => <option key={item.code} value={item.code}>{item.nativeLabel}</option>)}
          </select>
        </label>
        <p className="font-mono text-xs font-bold uppercase tracking-[0.24em] text-primary">
           {t("brand.control")}
        </p>
        <h1 className="mt-4 text-4xl font-bold leading-tight sm:text-5xl">
           {t("auth.secure")}
        </h1>
        <p className="mt-5 max-w-xl text-base leading-7 text-muted-foreground">
           {t("auth.identifies")}
        </p>
        <Link
          className="mt-7 inline-flex rounded-md bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
          href="/sign-in"
        >
           {t("auth.signInCenter")}
        </Link>
      </div>
    </div>
  );
}

function SignInPage() {
  const { language, setLanguage, t } = useI18n();
  return (
    <div className="grid min-h-screen place-items-center bg-background px-6 py-12">
      <label className="absolute end-6 top-6 text-xs text-muted-foreground">
         <span className="sr-only">{t("common.language")}</span>
         <select aria-label={t("common.language")} value={language} onChange={(event) => setLanguage(event.target.value as typeof language)} className="rounded border bg-background px-2 py-1 text-foreground">
          {languages.map((item) => <option key={item.code} value={item.code}>{item.nativeLabel}</option>)}
        </select>
      </label>
      <SignIn routing="path" path={`${basePath}/sign-in`} fallbackRedirectUrl={basePath || '/'} />
    </div>
  );
}

function Router() {
  const [, setLocation] = useLocation();
  return (
    <RoutedErrorBoundary>
      <ClerkProvider
        publishableKey={clerkPubKey}
        proxyUrl={clerkProxyUrl}
        signInUrl={`${basePath}/sign-in`}
        routerPush={(to) => setLocation(stripBase(to))}
        routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
      >
        <ClerkLoaded>
          <ClerkQueryCacheInvalidator />
          <Switch>
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route>
              <Show when="signed-in">
                <AuthenticatedApp />
              </Show>
              <Show when="signed-out">
                <SignedOutLanding />
              </Show>
            </Route>
          </Switch>
        </ClerkLoaded>
      </ClerkProvider>
    </RoutedErrorBoundary>
  );
}

function RoutedErrorBoundary({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  return <ErrorBoundary resetKey={location}>{children}</ErrorBoundary>;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={200}>
        <WouterRouter base={basePath}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
