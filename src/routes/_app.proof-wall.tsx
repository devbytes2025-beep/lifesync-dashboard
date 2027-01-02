import { createFileRoute } from "@tanstack/react-router";
import ProofWallPage from "@/pages/ProofWallPage";

export const Route = createFileRoute("/_app/proof-wall")({ component: ProofWallPage });
