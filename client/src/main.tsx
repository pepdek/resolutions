import { trpc } from "@/lib/trpc";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import { initAnalytics } from "@/lib/analytics";
import "@fontsource/alfa-slab-one/latin-400.css";
import "@fontsource/atkinson-hyperlegible/latin-400.css";
import "@fontsource/atkinson-hyperlegible/latin-700.css";
import displayFont from "@fontsource/alfa-slab-one/files/alfa-slab-one-latin-400-normal.woff2?url";
import "./index.css";

const preload = Object.assign(document.createElement("link"), { rel: "preload", as: "font", type: "font/woff2", href: displayFont, crossOrigin: "" });
document.head.appendChild(preload);

initAnalytics();

const queryClient = new QueryClient();
const trpcClient = trpc.createClient({ links: [httpBatchLink({ url: "/api/trpc", transformer: superjson })] });

createRoot(document.getElementById("root")!).render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);
