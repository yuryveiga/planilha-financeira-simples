import { createFileRoute } from "@tanstack/react-router";
import { FinanceManager } from "@/components/finance-manager";

export const Route = createFileRoute("/")({
  component: Index,
});

function Index() {
  return <FinanceManager />;
}
