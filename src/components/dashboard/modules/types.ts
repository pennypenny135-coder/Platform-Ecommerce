import type { DashboardMetrics } from "@/lib/metrics";

export interface ModulePanelProps {
  query: string;
  metrics: DashboardMetrics;
  onToast: (message: string) => void;
  onNavigate: (key: string) => void;
  onOpenDataManager?: () => void;
}
