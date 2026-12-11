import { lazy, Suspense, useEffect } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
const isNddBuild = import.meta.env.DEV || import.meta.env.MODE === "development";
const DeveloperDiagnostics = isNddBuild
  ? lazy(() => import("./pages/DeveloperDiagnostics"))
  : null;
import { recordDiagnosticEvent } from "@/diagnostics/ndd";

const queryClient = new QueryClient();

const App = () => {
  useEffect(() => {
    if (!import.meta.env.DEV && import.meta.env.MODE !== "development") return;

    recordDiagnosticEvent("app-session-started", {
      mode: import.meta.env.MODE,
      online: navigator.onLine,
      language: navigator.language,
    });

    const onError = (event: ErrorEvent) => {
      recordDiagnosticEvent("uncaught-application-error", {
        message: String(event.message || "Unknown error").slice(0, 500),
        source: String(event.filename || "").slice(-240),
        line: event.lineno || 0,
        column: event.colno || 0,
      });
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const message = reason instanceof Error
        ? reason.message
        : typeof reason === "string"
          ? reason
          : "Unhandled promise rejection";
      recordDiagnosticEvent("unhandled-promise-rejection", {
        message: message.slice(0, 500),
      });
    };

    const onConnectivityChange = () => {
      recordDiagnosticEvent("connectivity-changed", { online: navigator.onLine });
    };

    window.addEventListener("online", onConnectivityChange);
    window.addEventListener("offline", onConnectivityChange);
    window.addEventListener("error", onError);
    window.addEventListener("unhandledrejection", onUnhandledRejection);
    return () => {
      window.removeEventListener("online", onConnectivityChange);
      window.removeEventListener("offline", onConnectivityChange);
      window.removeEventListener("error", onError);
      window.removeEventListener("unhandledrejection", onUnhandledRejection);
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            {/* NDD routes are available only in development builds. */}
            {isNddBuild && DeveloperDiagnostics && (
              <>
                <Route path="/ndd" element={<Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading diagnostics…</div>}><DeveloperDiagnostics /></Suspense>} />
                <Route path="/__ndd" element={<Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading diagnostics…</div>}><DeveloperDiagnostics /></Suspense>} />
              </>
            )}
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
