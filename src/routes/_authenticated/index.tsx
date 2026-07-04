import { createFileRoute } from "@tanstack/react-router";
import { FinanceManager } from "@/components/finance-manager";

export const Route = createFileRoute("/_authenticated/")({
  component: Index,
});

function Index() {
  return <FinanceManager />;
}
