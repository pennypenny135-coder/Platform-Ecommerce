import { Badge, type BadgeTone } from "@/components/ui/badge";
import type { CampaignStatus, TaskStatus } from "@/types/dashboard";

const CAMPAIGN_TONE: Record<CampaignStatus, BadgeTone> = {
  進行中: "emerald",
  待開始: "indigo",
  已結束: "slate",
};

const TASK_TONE: Record<TaskStatus, BadgeTone> = {
  待處理: "amber",
  進行中: "indigo",
  已完成: "emerald",
};

export function CampaignStatusBadge({ status }: { status: CampaignStatus }) {
  return <Badge tone={CAMPAIGN_TONE[status]}>{status}</Badge>;
}

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={TASK_TONE[status]}>{status}</Badge>;
}
