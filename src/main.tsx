import "@fontsource-variable/plus-jakarta-sans";
import "./styles.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { Toaster } from "sonner";
import { App } from "./app";
import { AuthProvider } from "./lib/auth";
import { watchSystemTheme } from "./lib/theme";

const client = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
});

watchSystemTheme();
if ("serviceWorker" in navigator) void navigator.serviceWorker.register("/sw.js").catch(() => {});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
      <Toaster
        position="bottom-center"
        duration={2200}
        offset={24}
        mobileOffset={{ bottom: 84 }}
        toastOptions={{
          style: {
            background: "var(--card)",
            color: "var(--ink)",
            border: "1px solid var(--line)",
            borderRadius: 14,
          },
        }}
      />
    </QueryClientProvider>
  </StrictMode>,
);
