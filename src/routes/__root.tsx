import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Outlet, createRootRouteWithContext, useRouterState, HeadContent, Scripts } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useState, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { Toaster } from "@/components/ui/sonner";

import { NotFoundPage } from "@/components/NotFoundPage";
import { ErrorPage } from "@/components/ErrorPage";
import { Telemetry } from "@/lib/telemetry";
import { initWebsiteTranslator } from "@/lib/translator";

const RestrictedUserDialog = lazy(() =>
  import("@/components/RestrictedUserDialog").then((m) => ({ default: m.RestrictedUserDialog })),
);
const GlobalSiteDialog = lazy(() =>
  import("@/components/GlobalSiteDialog").then((m) => ({ default: m.GlobalSiteDialog })),
);

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, maximum-scale=5" },
      { name: "theme-color", content: "#ffffff" },
      { name: "format-detection", content: "telephone=no" },
      { title: "AI Background Remover & Online Image Toolkit | bg.tools" },
      { name: "description", content: "Remove image backgrounds online and export full-resolution transparent PNGs, plus 120+ browser image and PDF tools with free daily credits." },
      { name: "author", content: "bg.tools" },
      { property: "og:site_name", content: "bg.tools" },
      { property: "og:title", content: "AI Background Remover & Online Image Toolkit | bg.tools" },
      { property: "og:description", content: "Remove image backgrounds online and export full-resolution transparent PNGs, plus 120+ browser image and PDF tools with free daily credits." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "google-site-verification", content: "jC5UUl7aRRsi_dD89rywdzNZXQaKTZcVqDJQAUQffIE" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      {
        rel: "preload",
        as: "font",
        type: "font/woff2",
        href: "/fonts/outfit-latin-wght-normal.woff2",
        crossOrigin: "anonymous",
      },
      { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
    ],

  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundPage,
  errorComponent: ErrorPage,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        {/* Canonical Host & Tracking Query Sanitizer */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var l=window.location;var p=l.pathname.length>1?l.pathname.replace(/\\/+$/,""):l.pathname;var u=new URL(l.href);var k=["ref","utm_source","utm_medium","utm_campaign","utm_term","utm_content","utm_id","fbclid","gclid","msclkid","_ga","_gl"];var c=false;for(var i=0;i<k.length;i++){if(u.searchParams.has(k[i])){u.searchParams.delete(k[i]);c=true;}}var qs=u.searchParams.toString();var s=qs?"?"+qs:"";if(l.hostname==="www.bg.tools"){l.replace("https://bg.tools"+p+s+l.hash);return;}if((c||p!==l.pathname)&&window.history&&window.history.replaceState){window.history.replaceState(null,"",p+s+l.hash);}}catch(e){}})();`,
          }}
        />
        {/* Google tag (gtag.js) — queue immediately, load external script after window load + idle */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-RP1JF6Q4TY');(function(){var loaded=false;function loadGtag(){if(loaded)return;loaded=true;var s=document.createElement('script');s.async=true;s.src='https://www.googletagmanager.com/gtag/js?id=G-RP1JF6Q4TY';document.head.appendChild(s);}function schedule(){if('requestIdleCallback' in window){requestIdleCallback(loadGtag,{timeout:2500});}else{setTimeout(loadGtag,1500);}}if(document.readyState==='complete'){schedule();}else{window.addEventListener('load',schedule,{once:true});}})();`,
          }}
        />
        {/* Day / Night Theme Initializer: Defaults to Day Mode unless user explicitly saved Night mode */}
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem("bg.theme.v1");if(t==="dark"){document.documentElement.classList.add("dark");}else{document.documentElement.classList.remove("dark");}}catch(e){}})();`,
          }}
        />
      </head>
      <body>
        <div id="google_translate_element" style={{ display: "none" }} className="notranslate" aria-hidden="true" />
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const routerState = useRouterState();
  const currentPath = routerState.location.pathname;

  useEffect(() => {
    // Initialize full website translation engine with regional auto-detection
    initWebsiteTranslator();

    // Track Real Page View on Route change
    Telemetry.trackPageView(currentPath, document.title);

    // Track Google Analytics 4 pageview on route change (SPA navigation)
    if (typeof window !== "undefined" && typeof (window as any).gtag === "function") {
      (window as any).gtag("config", "G-RP1JF6Q4TY", {
        page_path: currentPath,
        page_title: typeof document !== "undefined" ? document.title : "",
      });
    }

    // Heartbeat every 20s to keep real-time live visitors counter accurate
    const timer = setInterval(() => {
      Telemetry.sendHeartbeat(currentPath);
    }, 20000);

    // Global Error & Promise Rejection listener to auto-send crash logs to Admin
    const handleGlobalError = (event: ErrorEvent) => {
      const msg = event.message || "";
      if (msg.includes("Hydration failed") || msg.includes("hydrating") || msg.includes("Minified React error #418")) {
        return; // Filter out non-fatal React hydration warnings
      }

      import("@/admin/lib/admin-store").then(({ AdminStore }) => {
        AdminStore.addErrorLog({
          url: window.location.pathname,
          errorName: event.error?.name || "GlobalWindowError",
          message: event.message || "Uncaught window exception",
          stack: event.error?.stack,
          userAgent: navigator.userAgent,
          userFeedback: "Auto-captured global browser exception",
          severity: "critical",
        });
      });
    };

    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      import("@/admin/lib/admin-store").then(({ AdminStore }) => {
        AdminStore.addErrorLog({
          url: window.location.pathname,
          errorName: "UnhandledPromiseRejection",
          message: String(event.reason?.message || event.reason || "Unhandled async rejection"),
          stack: event.reason?.stack,
          userAgent: navigator.userAgent,
          userFeedback: "Auto-captured async promise rejection",
          severity: "warning",
        });
      });
    };

    window.addEventListener("error", handleGlobalError);
    window.addEventListener("unhandledrejection", handleUnhandledRejection);

    return () => {
      clearInterval(timer);
      window.removeEventListener("error", handleGlobalError);
      window.removeEventListener("unhandledrejection", handleUnhandledRejection);
    };
  }, [currentPath]);

  const isAdminRoute = currentPath.startsWith("/admin");
  const [dialogsReady, setDialogsReady] = useState(false);

  useEffect(() => {
    if (isAdminRoute) return;
    let cancelled = false;
    const enable = () => {
      if (!cancelled) setDialogsReady(true);
    };
    const w = window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number; cancelIdleCallback?: (id: number) => void };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(enable, { timeout: 3000 });
      return () => {
        cancelled = true;
        w.cancelIdleCallback?.(id);
      };
    }
    const t = setTimeout(enable, 2000);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [isAdminRoute]);

  return (
    <QueryClientProvider client={queryClient}>
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      <Toaster />
      {!isAdminRoute && dialogsReady && (
        <Suspense fallback={null}>
          <RestrictedUserDialog />
          <GlobalSiteDialog />
        </Suspense>
      )}
    </QueryClientProvider>
  );
}
