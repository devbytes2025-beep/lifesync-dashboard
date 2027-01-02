import { createFileRoute } from "@tanstack/react-router";
import DiaryPage from "@/pages/DiaryPage";

export const Route = createFileRoute("/_app/diary")({ component: DiaryPage });
