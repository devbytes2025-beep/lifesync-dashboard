import { createFileRoute } from "@tanstack/react-router";
import SeoPage from "@/pages/SeoPage";

export const Route = createFileRoute("/admin/seo")({ component: SeoPage });
