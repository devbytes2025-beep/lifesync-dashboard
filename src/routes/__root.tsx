import { useEffect, type ReactNode } from "react";
import { createRootRouteWithContext, HeadContent, Scripts, Outlet, useRouter, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import NotFound from "@/pages/NotFound";
import { reportLovableError } from "@/lib/lovable-error-reporting";
import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({ meta: [
    {
        "title": "LifeSync \u2014 All-in-One Life & Habit Tracker"
    },
    {
        "charSet": "UTF-8"
    },
    {
        "name": "viewport",
        "content": "width=device-width, initial-scale=1.0"
    },
    {
        "name": "description",
        "content": "Track tasks, expenses, moods, challenges, and habits. Build streaks, journal your journey, and unlock your full potential with LifeSync."
    },
    {
        "name": "author",
        "content": "LifeSync"
    },
    {
        "name": "google-site-verification",
        "content": "pqWwCnasAS1GnLpCdCx4wLrctUSwsFmJgwft1QNGImc"
    },
    {
        "property": "og:type",
        "content": "website"
    },
    {
        "property": "og:url",
        "content": "https://lifesynctrack.lovable.app/"
    },
    {
        "property": "og:title",
        "content": "LifeSync \u2014 Master Your Life One Day at a Time"
    },
    {
        "property": "og:description",
        "content": "Track tasks, expenses, moods, and habits. Build streaks, journal your journey, and unlock your full potential with LifeSync."
    },
    {
        "property": "og:image",
        "content": "https://lovable.dev/opengraph-image-p98pqg.png"
    },
    {
        "name": "twitter:card",
        "content": "summary_large_image"
    },
    {
        "name": "twitter:site",
        "content": "@Lovable"
    },
    {
        "name": "twitter:title",
        "content": "LifeSync \u2014 Master Your Life One Day at a Time"
    },
    {
        "name": "twitter:description",
        "content": "Track tasks, expenses, moods, and habits. Build streaks, journal your journey, and unlock your full potential with LifeSync."
    },
    {
        "name": "twitter:image",
        "content": "https://lovable.dev/opengraph-image-p98pqg.png"
    }
], links: [{ rel: "stylesheet", href: appCss }, ...[
    {
        "rel": "canonical",
        "href": "https://lifesynctrack.lovable.app/"
    }
]], scripts: [
    {
        "type": "application/ld+json",
        "children": "{\n        \"@context\": \"https://schema.org\",\n        \"@type\": \"WebSite\",\n        \"name\": \"LifeSync\",\n        \"url\": \"https://lifesynctrack.lovable.app/\",\n        \"description\": \"Track tasks, expenses, moods, challenges, and habits. Build streaks, journal your journey, and unlock your full potential with LifeSync.\"\n      }"
    },
    {
        "type": "application/ld+json",
        "children": "{\n        \"@context\": \"https://schema.org\",\n        \"@type\": \"Organization\",\n        \"name\": \"LifeSync\",\n        \"url\": \"https://lifesynctrack.lovable.app/\",\n        \"logo\": \"https://lovable.dev/opengraph-image-p98pqg.png\"\n      }"
    }
] }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFound,
  errorComponent: RootError,
});
function RootShell({ children }: { children: ReactNode }) {
  return <html lang="en" suppressHydrationWarning><head><HeadContent /></head><body>{children}<Scripts /></body></html>;
}
function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return <QueryClientProvider client={queryClient}><ThemeProvider attribute="class" defaultTheme="light"><TooltipProvider><Toaster /><Sonner /><Outlet /></TooltipProvider></ThemeProvider></QueryClientProvider>;
}
function RootError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  useEffect(() => { console.error(error); reportLovableError(error, { boundary: "tanstack_root_error_component" }); }, [error]);
  return <main className="min-h-screen flex items-center justify-center bg-background text-foreground p-6"><div className="text-center space-y-4"><h1 className="text-2xl font-bold">This page didn't load</h1><p className="text-muted-foreground">Please try again, or return to LifeSync.</p><button className="bg-primary text-primary-foreground rounded-lg px-4 py-2" onClick={() => { void router.invalidate(); reset(); }}>Try again</button><Link className="block text-primary underline" to="/">Go home</Link></div></main>;
}
