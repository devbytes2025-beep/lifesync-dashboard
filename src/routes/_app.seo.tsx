import { createFileRoute } from "@tanstack/react-router";
import SeoPage from "@/pages/SeoPage";
import { AdminRoute } from "@/components/AdminRoute";

export const Route = createFileRoute("/_app/seo")({ component: () => <AdminRoute><SeoPage /></AdminRoute> });
