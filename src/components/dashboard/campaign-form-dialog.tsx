"use client";

import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea } from "@/components/ui/input";
import { CAMPAIGN_TYPE_OPTIONS, CHANNELS, CURRENCY_SYMBOL, OWNER_OPTIONS } from "@/lib/config";
import { cn } from "@/lib/utils";
import type { Campaign, CampaignType, ChannelKey } from "@/types/dashboard";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

/** 表單驗證 Schema（zod） */
export const campaignFormSchema = z
  .object({
    name: z.string().trim().min(2, "活動名稱至少 2 個字").max(40, "活動名稱最多 40 個字"),
    type: z.enum(["promo", "theme", "daily"]),
    startDate: z.string().regex(DATE_RE, "請選擇開始日期"),
    endDate: z.string().regex(DATE_RE, "請選擇結束日期"),
    expectedGmv: z.number().min(0, "預計成交額不可為負數"),
    channels: z.array(z.string()).min(1, "請至少選擇一個渠道"),
    owner: z.string().min(1, "請選擇負責人"),
    description: z.string().max(200, "說明最多 200 字"),
  })
  .refine((v) => v.endDate >= v.startDate, {
    message: "結束日期不可早於開始日期",
    path: ["endDate"],
  });

type FormValues = Omit<Campaign, "id">;
type FieldErrors = Partial<Record<keyof FormValues, string>>;

interface FormState {
  name: string;
  type: CampaignType;
  startDate: string;
  endDate: string;
  expectedGmv: string;
  channels: ChannelKey[];
  owner: string;
  description: string;
}

export function CampaignFormDialog({
  open,
  onOpenChange,
  campaign,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 傳入則為編輯模式，否則為新建模式 */
  campaign: Campaign | null;
  onSubmit: (values: FormValues, editingId: string | null) => void;
}) {
  const isEdit = Boolean(campaign);
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? "編輯活動" : "新建活動"}
      description={isEdit ? "修改後將即時同步至列表與日曆" : "填寫基本資料，建立後即時顯示於列表與日曆"}
    >
      {open ? <CampaignForm campaign={campaign} onSubmit={onSubmit} onCancel={() => onOpenChange(false)} /> : null}
    </Dialog>
  );
}

function CampaignForm({
  campaign,
  onSubmit,
  onCancel,
}: {
  campaign: Campaign | null;
  onSubmit: (values: FormValues, editingId: string | null) => void;
  onCancel: () => void;
}) {
  // 掛載時以 props 初始化（Dialog 關閉時會卸載，確保每次打開皆為乾淨狀態）
  const [form, setForm] = useState<FormState>(() =>
    campaign
      ? {
          name: campaign.name,
          type: campaign.type,
          startDate: campaign.startDate,
          endDate: campaign.endDate,
          expectedGmv: String(campaign.expectedGmv),
          channels: campaign.channels,
          owner: campaign.owner,
          description: campaign.description,
        }
      : {
          name: "",
          type: "daily",
          startDate: "2027-06-16",
          endDate: "2027-06-30",
          expectedGmv: "300000",
          channels: ["shopify", "hktvmall"],
          owner: OWNER_OPTIONS[0],
          description: "",
        },
  );
  const [errors, setErrors] = useState<FieldErrors>({});

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const toggleChannel = (key: ChannelKey) => {
    set("channels", form.channels.includes(key) ? form.channels.filter((c) => c !== key) : [...form.channels, key]);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const candidate = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
      expectedGmv: form.expectedGmv === "" ? Number.NaN : Number(form.expectedGmv),
    };
    const result = campaignFormSchema.safeParse(candidate);
    if (!result.success) {
      const next: FieldErrors = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof FormValues | undefined;
        if (key && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    onSubmit(result.data, campaign?.id ?? null);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <div>
        <Label htmlFor="cf-name">活動名稱</Label>
        <Input id="cf-name" value={form.name} placeholder="例如：中秋限定禮盒" onChange={(e) => set("name", e.target.value)} />
        <FieldError message={errors.name} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="cf-type">活動類型</Label>
          <Select id="cf-type" value={form.type} onChange={(e) => set("type", e.target.value as CampaignType)}>
            {CAMPAIGN_TYPE_OPTIONS.map((o) => (
              <option key={o.key} value={o.key}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="cf-owner">負責人</Label>
          <Select id="cf-owner" value={form.owner} onChange={(e) => set("owner", e.target.value)}>
            {OWNER_OPTIONS.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="cf-start">開始日期</Label>
          <Input id="cf-start" type="date" value={form.startDate} onChange={(e) => set("startDate", e.target.value)} />
          <FieldError message={errors.startDate} />
        </div>
        <div>
          <Label htmlFor="cf-end">結束日期</Label>
          <Input id="cf-end" type="date" value={form.endDate} onChange={(e) => set("endDate", e.target.value)} />
          <FieldError message={errors.endDate} />
        </div>
      </div>

      <div>
        <Label htmlFor="cf-gmv">預計成交額（{CURRENCY_SYMBOL}）</Label>
        <Input
          id="cf-gmv"
          type="number"
          min={0}
          step={1000}
          value={form.expectedGmv}
          onChange={(e) => set("expectedGmv", e.target.value)}
        />
        <FieldError message={errors.expectedGmv} />
      </div>

      <div>
        <Label>投放渠道</Label>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map((ch) => {
            const active = form.channels.includes(ch.key);
            return (
              <button
                key={ch.key}
                type="button"
                onClick={() => toggleChannel(ch.key)}
                aria-pressed={active}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  active ? "border-indigo-600 bg-indigo-50 text-indigo-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50",
                )}
              >
                {ch.label}
              </button>
            );
          })}
        </div>
        <FieldError message={errors.channels} />
      </div>

      <div>
        <Label htmlFor="cf-desc">活動說明</Label>
        <Textarea id="cf-desc" value={form.description} onChange={(e) => set("description", e.target.value)} placeholder="簡述活動目標與主要機制" />
        <FieldError message={errors.description} />
      </div>

      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
        <Button variant="outline" onClick={onCancel}>
          取消
        </Button>
        <Button type="submit">{campaign ? "儲存變更" : "建立活動"}</Button>
      </div>
    </form>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-rose-600">{message}</p>;
}
