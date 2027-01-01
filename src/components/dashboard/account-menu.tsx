"use client";

import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Database, LogOut, Pencil, Plus, Trash2, UserRound, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/dashboard/modules/record-form-dialog";
import { useWorkspace, type UserProfile } from "@/lib/workspace-store";

const EMPTY_FORM: UserProfile = { id: "", name: "", role: "", email: "", avatar: "" };

export function AccountMenu({ onOpenDataManager, onToast }: { onOpenDataManager: () => void; onToast: (m: string) => void }) {
  const { data, selectAccount, signOut, upsertAccount, removeAccount } = useWorkspace();
  const [open, setOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState<UserProfile>(EMPTY_FORM);
  const [deleteTarget, setDeleteTarget] = useState<UserProfile | null>(null);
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

  const openCreate = () => {
    setForm({ ...EMPTY_FORM });
    setOpen(false);
    setFormOpen(true);
  };

  const openEdit = (account: UserProfile) => {
    setForm({ ...account });
    setOpen(false);
    setFormOpen(true);
  };

  const saveAccount = () => {
    const name = form.name.trim();
    if (!name) return;
    upsertAccount({ ...form, name, avatar: form.avatar.trim() || name.slice(0, 1) });
    setFormOpen(false);
    onToast(form.id ? `已更新帳戶：「${name}」` : `已新增帳戶：「${name}」`);
  };

  const cancelSignIn = () => {
    signOut();
    setOpen(false);
    onToast("已取消目前操作身份，可重新選擇或新增帳戶");
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    removeAccount(deleteTarget.id);
    const wasCurrent = data.signedIn && data.profile.id === deleteTarget.id;
    setDeleteTarget(null);
    setOpen(false);
    onToast(wasCurrent ? `已刪除「${deleteTarget.name}」並取消目前身份` : `已刪除帳戶：「${deleteTarget.name}」`);
  };

  const activeId = data.signedIn ? data.profile.id : null;

  return (
    <>
      <div className="relative" ref={wrapRef}>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-label={data.signedIn ? `帳戶：${data.profile.name}` : "帳戶：未登入"}
          className="flex cursor-pointer items-center gap-2 rounded-lg py-1 pl-1 pr-2 transition-colors hover:bg-slate-100"
        >
          <span
            className={`grid h-9 w-9 place-items-center rounded-full text-sm font-semibold ${
              data.signedIn ? "bg-slate-900 text-white" : "border border-dashed border-slate-300 bg-slate-100 text-slate-400"
            }`}
          >
            {data.signedIn ? data.profile.avatar || data.profile.name.slice(0, 1) : <UserRound className="h-4 w-4" />}
          </span>
          <span className="hidden text-left sm:block">
            <span className="block text-xs font-semibold leading-tight text-slate-900">
              {data.signedIn ? data.profile.name : "未登入"}
            </span>
            <span className="block text-[10px] leading-tight text-slate-500">
              {data.signedIn ? data.profile.role || "操作身份" : "選擇或新增帳戶"}
            </span>
          </span>
          <ChevronDown className={`hidden h-3.5 w-3.5 text-slate-400 sm:block transition-transform ${open ? "rotate-180" : ""}`} />
        </button>

        {open ? (
          <div className="absolute right-0 top-12 z-30 w-80 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 px-4 py-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {data.signedIn ? data.profile.name : "未選擇操作身份"}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {data.signedIn ? data.profile.role || "操作身份" : "可新增帳戶或切換已有身份"}
                </p>
                {data.signedIn && data.profile.email ? (
                  <p className="mt-0.5 truncate text-[11px] text-slate-400">{data.profile.email}</p>
                ) : null}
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
                onClick={openCreate}
                className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-indigo-700 hover:bg-indigo-50"
              >
                <Plus className="h-3.5 w-3.5" />
                新增帳戶
              </button>
              {data.signedIn ? (
                <button
                  type="button"
                  onClick={() => {
                    const current = data.accounts.find((a) => a.id === activeId);
                    if (current) openEdit(current);
                    else {
                      setForm({ ...data.profile });
                      setOpen(false);
                      setFormOpen(true);
                    }
                  }}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5 text-slate-400" />
                  編輯目前帳戶資料
                </button>
              ) : null}
              {data.signedIn ? (
                <button
                  type="button"
                  onClick={cancelSignIn}
                  className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-medium text-rose-700 hover:bg-rose-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  取消目前身份
                </button>
              ) : null}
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
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[11px] font-semibold text-slate-500">帳戶清單（{data.accounts.length}）</p>
                {data.signedIn ? <span className="text-[10px] text-slate-400">點「取消」可取消勾選</span> : null}
              </div>
              {data.accounts.length === 0 ? (
                <p className="rounded-lg bg-slate-50 px-3 py-3 text-center text-[11px] text-slate-500">
                  尚無帳戶，請按上方「新增帳戶」建立
                </p>
              ) : (
                <div className="space-y-1">
                  {data.accounts.map((acc) => {
                    const active = acc.id === activeId;
                    return (
                      <div
                        key={acc.id}
                        className={`flex items-center gap-1 rounded-lg px-1.5 py-1 ${active ? "bg-indigo-50/70" : "hover:bg-slate-50"}`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            selectAccount(acc.id);
                            setOpen(false);
                            onToast(`已切換為「${acc.name}」`);
                          }}
                          aria-label={active ? `目前身份：${acc.name}` : `切換為 ${acc.name}`}
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                        >
                          <span
                            className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold ${
                              active ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {acc.avatar || acc.name.slice(0, 1)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-medium text-slate-800">{acc.name}</span>
                            <span className="block truncate text-[10px] text-slate-400">{acc.role || "未設定職稱"}</span>
                          </span>
                          {active ? <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" /> : null}
                        </button>
                        {active ? (
                          <button
                            type="button"
                            onClick={cancelSignIn}
                            aria-label={`取消 ${acc.name} 的身份`}
                            className="cursor-pointer rounded px-1.5 py-1 text-[10px] font-medium text-rose-600 hover:bg-rose-50"
                          >
                            取消
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => openEdit(acc)}
                          aria-label={`編輯 ${acc.name}`}
                          title="編輯帳戶"
                          className="cursor-pointer rounded p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            setDeleteTarget(acc);
                          }}
                          aria-label={`刪除 ${acc.name}`}
                          title="刪除帳戶"
                          className="cursor-pointer rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
              <p className="mt-2 border-t border-slate-100 pt-2 text-[10px] leading-relaxed text-slate-400">
                帳戶清單自動儲存於此瀏覽器，可於「數據管理」匯出或清除。
              </p>
            </div>
          </div>
        ) : null}
      </div>

      <Dialog
        open={formOpen}
        onOpenChange={setFormOpen}
        title={form.id ? "編輯帳戶" : "新增帳戶"}
        description="帳戶會加入右上角身份清單，可隨時切換、取消或刪除"
      >
        <div className="space-y-3">
          <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-slate-900 text-sm font-semibold text-white">
              {(form.avatar.trim() || form.name.trim().slice(0, 1)) || <UserRound className="h-4 w-4" />}
            </span>
            <p className="text-xs text-slate-500">頭像自動取姓名第一個字，也可自行指定 1–2 個字</p>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-700">姓名 *</span>
            <input
              autoFocus
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="例如：張開發"
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-700">職稱</span>
            <input
              value={form.role}
              onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}
              placeholder="例如：倉儲主管"
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-700">電郵</span>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              placeholder="name@ecom-hk.example"
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-slate-700">頭像文字</span>
            <input
              value={form.avatar}
              onChange={(e) => setForm((f) => ({ ...f, avatar: e.target.value.slice(0, 2) }))}
              placeholder="留空則自動取姓名首字"
              className="h-9 w-full rounded-lg border border-slate-200 px-2.5 text-sm outline-none focus:border-indigo-500"
            />
          </label>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button variant="outline" onClick={() => setFormOpen(false)}>取消</Button>
            <Button onClick={saveAccount} disabled={!form.name.trim()}>{form.id ? "儲存帳戶" : "新增帳戶"}</Button>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={deleteTarget !== null}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="刪除帳戶"
        description={`確定刪除帳戶「${deleteTarget?.name ?? ""}」？${data.signedIn && deleteTarget?.id === data.profile.id ? "此帳戶為目前操作身份，刪除後將自動取消身份。" : ""}此操作無法復原。`}
        confirmLabel="確認刪除帳戶"
        onConfirm={confirmDelete}
      />
    </>
  );
}
