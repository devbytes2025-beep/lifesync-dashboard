import { createFileRoute } from "@tanstack/react-router";
import AdminAuthPage from "@/pages/admin/AdminAuthPage";

export const Route = createFileRoute("/admin_/auth")({ component: AdminAuthPage });
