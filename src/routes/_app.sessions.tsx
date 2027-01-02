import { createFileRoute } from "@tanstack/react-router";
import SessionsPage from "@/pages/SessionsPage";

export const Route = createFileRoute("/_app/sessions")({ component: SessionsPage });
