"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

export interface FormField {
  key: string;
  label: string;
  type?: "text" | "number" | "select" | "date" | "textarea" | "tags";
  options?: string[];
  required?: boolean;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  readOnly?: boolean;
  hint?: string;
}

/** 欄位驅動的通用資料輸入表單：新增／編輯各模組明細紀錄 */
export function RecordFormDialog({
  open,
  onOpenChange,
  title,
  description,
  fields,
  initial,
  submitLabel = "儲存",
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  fields: FormField[];
  initial?: Record<string, unknown> | null;
  submitLabel?: string;
  onSubmit: (values: Record<string, unknown>) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    const next: Record<string, string> = {};
    for (const f of fields) {
      const raw = initial?.[f.key];
      if (f.type === "tags" && Array.isArray(raw)) next[f.key] = raw.join("、");
      else next[f.key] = raw === undefined || raw === null ? "" : String(raw);
    }
    setValues(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    for (const f of fields) {
      if (f.required && !String(values[f.key] ?? "").trim()) {
        setError(`請填寫「${f.label}」`);
        return;
      }
    }
    const out: Record<string, unknown> = {};
    for (const f of fields) {
      const raw = String(values[f.key] ?? "").trim();
      if (f.type === "number") {
        const n = Number(raw);
        if (!Number.isFinite(n)) {
          setError(`「${f.label}」須為有效數字`);
          return;
        }
        out[f.key] = n;
      } else if (f.type === "tags") {
        out[f.key] = raw.split(/[、,，]/).map((s) => s.trim()).filter(Boolean);
      } else {
        out[f.key] = raw;
      }
    }
    setError(null);
    onSubmit(out);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {fields.map((f) => (
            <label key={f.key} className={f.type === "textarea" ? "block sm:col-span-2" : "block"}>
              <span className="mb-1 block text-xs font-medium text-slate-700">
                {f.label}
                {f.required ? <span className="ml-0.5 text-rose-500">*</span> : null}
              </span>
              {f.type === "select" ? (
                <select
                  value={values[f.key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">請選擇</option>
                  {(f.options ?? []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : f.type === "textarea" ? (
                <textarea
                  rows={2}
                  value={values[f.key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              ) : (
                <input
                  type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                  min={f.min}
                  max={f.max}
                  step={f.step}
                  readOnly={f.readOnly}
                  value={values[f.key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                  placeholder={f.placeholder}
                  className={`h-9 w-full rounded-lg border border-slate-200 px-2.5 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 ${
                    f.readOnly ? "bg-slate-100 text-slate-500" : "bg-white"
                  }`}
                />
              )}
              {f.hint ? <span className="mt-1 block text-[11px] text-slate-400">{f.hint}</span> : null}
            </label>
          ))}
        </div>
        {error ? <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{error}</p> : null}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
          <Button type="submit">
            <Plus className="h-4 w-4" />
            {submitLabel}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

/** 刪除／清除資料的二次確認 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "確認刪除",
  danger = true,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title}>
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-lg bg-rose-50 p-3 text-xs text-rose-800">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <p className="leading-relaxed">{description}</p>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>取消</Button>
          <Button
            variant={danger ? "danger" : "default"}
            onClick={() => {
              onConfirm();
              onOpenChange(false);
            }}
          >
            <Trash2 className="h-4 w-4" />
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
