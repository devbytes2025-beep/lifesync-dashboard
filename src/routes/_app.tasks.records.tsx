import { createFileRoute } from "@tanstack/react-router";
import TaskRecordsPage from "@/pages/TaskRecordsPage";

export const Route = createFileRoute("/_app/tasks/records")({ component: TaskRecordsPage });
