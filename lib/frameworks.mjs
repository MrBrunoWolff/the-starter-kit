export function frameworkFiles(framework, name, navigation, date) {
  const page = (component) =>
    `import { ${component} } from "../components/sample-pages";\nexport default ${component};\n`;
  const rootImports = `import { themeInit } from "../theme-init";
import font400 from "@fontsource/space-grotesk/files/space-grotesk-latin-400-normal.woff2?url";
import font500 from "@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff2?url";
import fontCss400 from "@fontsource/space-grotesk/latin-400.css?inline";
import fontCss500 from "@fontsource/space-grotesk/latin-500.css?inline";
import fontCss700 from "@fontsource/space-grotesk/latin-700.css?inline";
import appCss from "../styles/globals.css?inline";
`;
  const shell = navigation ? "AppShell" : "BaseShell";
  const files = {};
  if (framework === "vinext") {
    Object.assign(files, {
      "vite.config.ts": `import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  resolve: { dedupe: ["react", "react-dom"] },
  plugins: [
    tailwindcss(),
    vinext(),
    cloudflare({ viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] } }),
  ],
});
`,
      "cloudflare.config.ts": `import { defineConfig } from "cf/config";
export default defineConfig({
  worker: {
    name: ${JSON.stringify(name)},
    entrypoint: "vinext/server/app-router-entry",
    compatibilityDate: ${JSON.stringify(date)},
    compatibilityFlags: ["nodejs_compat"],
    assets: { notFoundHandling: "none" },
    observability: {
      enabled: true,
      logs: { enabled: true },
      traces: { enabled: true, headSamplingRate: 0.01 },
    },
  },
});
`,
      "next.config.ts": `import type { NextConfig } from "next";
export default {} satisfies NextConfig;
`,
      "src/app/layout.tsx": `import type { ReactNode } from "react";
import type { Metadata } from "next";
import { ${shell} } from "../components/${navigation ? "app-shell" : "base-shell"}";
${rootImports}export const metadata: Metadata = {
  title: ${JSON.stringify(name)},
  description: "Built for the web. Ready for the edge.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/favicon.svg", apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Starter" },
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style
          dangerouslySetInnerHTML={{
            __html: [appCss, fontCss400, fontCss500, fontCss700].join("\\n"),
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <meta name="theme-color" content="#fafafa" />
        <link rel="preload" href={font400} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={font500} as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>
        <${shell}>{children}</${shell}>
      </body>
    </html>
  );
}
`,
      "src/app/page.tsx": page("Page1"),
    });
    if (navigation) {
      files["src/app/page-2/page.tsx"] = page("Page2").replace("../components", "../../components");
      files["src/app/page-3/page.tsx"] = page("Page3").replace("../components", "../../components");
      files["src/router-adapter.tsx"] = `"use client";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { ComponentProps } from "react";
export function Link(props: ComponentProps<"a"> & { href: string }) {
  return <NextLink {...props} />;
}
export function useAppRouter() {
  const pathname = usePathname();
  const router = useRouter();
  return { pathname, push: (href: string) => router.push(href) };
}
`;
    }
  } else {
    Object.assign(files, {
      "vite.config.ts": `import { defineConfig } from "vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tanstackStart(),
    react(),
    tailwindcss(),
  ],
});
`,
      "wrangler.jsonc": `{
  "$schema": "node_modules/wrangler/config-schema.json",
  "name": ${JSON.stringify(name)},
  "main": "@tanstack/react-start/server-entry",
  "compatibility_date": ${JSON.stringify(date)},
  "compatibility_flags": ["nodejs_compat"],
  "observability": {
    "enabled": true,
    "logs": {
      "enabled": true,
    },
    "traces": {
      "enabled": true,
      "head_sampling_rate": 0.01,
    },
  },
}
`,
      "src/client.tsx": `// Load hydration immediately through a small bootstrap, keeping it out of the
// parser-discovered module graph that competes with first-paint fonts.
void Promise.all([
  import("react"),
  import("react-dom/client"),
  import("@tanstack/react-start/client"),
]).then(([{ createElement, StrictMode, startTransition }, { hydrateRoot }, { StartClient }]) => {
  startTransition(() => {
    hydrateRoot(document, createElement(StrictMode, null, createElement(StartClient)));
  });
});
`,
      "src/router.tsx": `import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
export function getRouter() {
  return createRouter({ routeTree, defaultPreload: "intent", scrollRestoration: true });
}
declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
`,
      "src/routes/__root.tsx": `import { createRootRoute, HeadContent, Scripts } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ${shell} } from "../components/${navigation ? "app-shell" : "base-shell"}";
${rootImports}export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: ${JSON.stringify(name)} },
      { name: "description", content: "Built for the web. Ready for the edge." },
    ],
    links: [
      { rel: "icon", href: "/favicon.svg" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
    ],
  }),
  shellComponent: RootDocument,
});
function RootDocument({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <style
          dangerouslySetInnerHTML={{
            __html: [appCss, fontCss400, fontCss500, fontCss700].join("\\n"),
          }}
        />
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
        <meta name="theme-color" content="#fafafa" />
        <link rel="preload" href={font400} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={font500} as="font" type="font/woff2" crossOrigin="anonymous" />
        <HeadContent />
      </head>
      <body>
        <${shell}>{children}</${shell}>
        <Scripts />
      </body>
    </html>
  );
}
`,
      "src/routes/index.tsx": `import { createFileRoute } from "@tanstack/react-router";
import { Page1 } from "../components/sample-pages";
export const Route = createFileRoute("/")({ component: Page1 });
`,
    });
    if (navigation) {
      for (const [path, component] of [
        ["page-2", "Page2"],
        ["page-3", "Page3"],
      ])
        files[`src/routes/${path}.tsx`] = `import { createFileRoute } from "@tanstack/react-router";
import { ${component} } from "../components/sample-pages";
export const Route = createFileRoute("/${path}")({ component: ${component} });
`;
      files["src/router-adapter.tsx"] =
        `import { Link as RouterLink, useRouter, useRouterState } from "@tanstack/react-router";
import type { ComponentProps } from "react";
export function Link({ href, ...props }: ComponentProps<"a"> & { href: string }) {
  return <RouterLink to={href} {...props} />;
}
export function useAppRouter() {
  // resolvedLocation changes only once the new route has rendered, so a page
  // transition never runs its entry animation on the outgoing page.
  const pathname = useRouterState({
    select: (state) => (state.resolvedLocation ?? state.location).pathname,
  });
  const router = useRouter();
  return {
    pathname,
    push: (href: string) => {
      void router.navigate({ to: href });
    },
  };
}
`;
    }
  }
  return files;
}
