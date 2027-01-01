"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Database, Pencil, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ACCOUNT_PRESETS, useWorkspace, type UserProfile } from "@/lib/workspace-store";

export function AccountMenu({ onOpenDataManager, onToast }: { onOpenDataManager: () => void; onToast: (m: string) => void }) {
  const { data, setProfile } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState<UserProfile>(data.profile);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const openEdit = () => {
    setForm(data.profile);
    setOpen(false);
    setEditOpen(true);
  };

  const saveProfile = () => {
    const name = form.name.trim();
    if (!name) return;
    setProfile({ name, role: form.role.trim(), email: form.email.trim(), avatar: name.slice(0, 1) });
    setEditOpen(false);
    onToast(`已更新帳戶資料：${name}`);
  };

  return (
    <>
      <div className="relative" ref={wrapRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={`帳戶：${data.profile.name}`}
          className="flex cursor-pointer items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition-colors hover:bg-slate-100"
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-slate-900 text-sm font-semibold text-white">
            {data.profile.avatar || data.profile.name.slice(0, 1)}
          </span>
          <span className="hidden text-left sm:block">
            <span className="block text-xs font-semibold leading-tight text-slate-900">{data.profile.name}</span>
            <span className="block text-[10px] leading-tight text-slate-500">{data.profile.role}</span>
          </span>
          <ChevronDown className={`hidden h-3.5 w-3.5 text-slate-400 sm:block transition-transform ${open ? "rotate-180" : ""}`} />
        </button>

        {open ? (
          <div className="absolute right-0 top-12 z-30 w-72 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">{data.profile.name}</p>
                <p className="truncate text-xs text-slate-500">{data.profile.role}</p>
                <p className="mt-0.5 truncate text-[11px] text-slate-400">{data.profile.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="關閉帳戶選單"
                className="cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="px-2 py-2">
              <button
                type="button"
                onClick={openEdit}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Pencil className="h-3.5 w-3.5 text-slate-400" />
                編輯帳戶資料
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenDataManager();
                }}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Database className="h-3.5 w-3.5 text-slate-400" />
                數據管理（匯入／匯出／清除）
              </button>
            </div>
            <div className="border-t border-slate-100 px-4 py-2.5">
              <p className="mb-1.5 text-[11px] font-semibold text-slate-500">切換操作身份</p>
              <div className="space-y-1">
                {ACCOUNT_PRESETS.map((p) => {
                  const active = p.name === data.profile.name;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setProfile(p);
                        setOpen(false);
                        onToast(`已切換為「${p.name}」`);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-slate-50"
                    >
                      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700">
                        {p.avatar}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium text-slate-800">{p.name}</span>
                        <span className="block truncate text-[10px] text-slate-400">{p.role}</span>
                      </span>
                      {active ? <Check className="h-3.5 w-3.5 text-indigo-600" /> : null}
                    </button>
                  );
                })}
              </div>
              <p className="mt-2 border-t border-slate-100 pt-2 text-[10px] leading-relaxed text-slate-400">
                資料自動儲存於此瀏覽器，可於「數據管理」匯出或清除。
              </p>
            </div>
          </div>
        ) : null}
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen} title="編輯帳戶資料" description="修改後會立即顯示於右上角，並隨工作台備份一起匯出">
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-900 text-sm font-semibold text-white">
              {form.name.slice(0, 1) || <UserRound className="h-4 w-4" />}
            </span>
            <p className="text-xs text-slate-500">頭像會自動取姓名第一個字</p>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-700">姓名 *</span>
            <input
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-700">職稱</span>
            <input
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-700">電郵</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button variant="outline" onClick={() => { setOpen(false); setEditOpen(false); }}>取消</Button>
            <Button onClick={saveProfile}>儲存帳戶</Button>
          </div>
        </div>
      </Dialog>
    </>
  );
}
