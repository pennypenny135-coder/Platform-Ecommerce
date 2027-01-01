"use client";

import { useRef, useState } from "react";
import { Database, Download, RotateCcw, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/dashboard/modules/record-form-dialog";
import { COLLECTION_LABELS, countRows, useWorkspace, type CollectionKey } from "@/lib/workspace-store";

export function DataManagerDialog({
  open,
  onOpenChange,
  onToast,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onToast: (message: string) => void;
}) {
  const { data, savedAt, exportJson, importJson, clearAll, resetDemo } = useWorkspace();
  const fileRef = useRef<HTMLInputElement>(null);
  const [confirmKind, setConfirmKind] = useState<"clear" | "reset" | null>(null);
  const total = countRows(data);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const result = importJson(text);
      onToast(result.message);
    } catch {
      onToast("讀取檔案失敗，請重試");
    } finally {
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={onOpenChange}
        title="數據管理"
        description="匯出／匯入／清除工作台資料｜所有資料保存在本機瀏覽器"
      >
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 font-medium text-slate-700">
              <Database className="h-4 w-4 text-indigo-600" />
              目前共 {total.toLocaleString("zh-HK")} 筆資料
            </span>
            <span className="text-slate-500">
              {savedAt ? `最後自動儲存：${new Date(savedAt).toLocaleTimeString("zh-HK")}` : "尚未儲存"}
            </span>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">備份與轉移</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => {
                  exportJson();
                  onToast("已匯出完整工作台 JSON 備份");
                }}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
              >
                <Download className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">匯出數據</p>
                  <p className="mt-1 text-xs text-slate-500">下載全部模組、帳戶設定與每日渠道統計的 JSON 檔</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-indigo-300 hover:bg-indigo-50/40"
              >
                <Upload className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">匯入數據</p>
                  <p className="mt-1 text-xs text-slate-500">選擇先前匯出的 JSON 備份，覆蓋並同步所有模組</p>
                </div>
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".json,application/json"
                className="hidden"
                aria-label="選擇 JSON 備份檔"
                onChange={(e) => handleFile(e.target.files?.[0])}
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">重置資料</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setConfirmKind("clear")}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-rose-200 bg-rose-50/50 p-4 text-left transition-colors hover:border-rose-300 hover:bg-rose-50"
              >
                <Trash2 className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                <div>
                  <p className="text-sm font-semibold text-rose-800">一鍵清除數據</p>
                  <p className="mt-1 text-xs text-rose-600">清空全部業務資料與帳戶清單，從零開始錄入</p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setConfirmKind("reset")}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <RotateCcw className="mt-0.5 h-5 w-5 shrink-0 text-slate-600" />
                <div>
                  <p className="text-sm font-semibold text-slate-900">恢復示範數據</p>
                  <p className="mt-1 text-xs text-slate-500">重新載入完整示範資料與 3 個示範帳戶，方便體驗功能</p>
                </div>
              </button>
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">各模組資料筆數</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="flex items-center justify-between rounded-lg border border-indigo-100 bg-indigo-50/60 px-2.5 py-1.5 text-xs">
                <span className="text-indigo-700">帳戶清單</span>
                <span className="font-semibold tabular-nums text-indigo-900">{data.accounts.length}</span>
              </div>
              {(Object.keys(COLLECTION_LABELS) as CollectionKey[]).map((key) => (
                <div key={key} className="flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-1.5 text-xs">
                  <span className="text-slate-600">{COLLECTION_LABELS[key]}</span>
                  <span className="font-semibold tabular-nums text-slate-900">{data[key].length}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog
        open={confirmKind === "clear"}
        onOpenChange={(open) => !open && setConfirmKind(null)}
        title="一鍵清除數據"
        description={`即將清空全部 ${total} 筆業務資料（含活動、訂單、商品、庫存、會員、工單與每日渠道統計）及 ${data.accounts.length} 個帳戶，並取消目前身份，此操作無法復原。建議先按「匯出數據」建立備份。`}
        confirmLabel="確認清除全部數據"
        onConfirm={() => {
          clearAll();
          onToast("已清除全部業務資料，可開始錄入或匯入備份");
        }}
      />
      <ConfirmDialog
        open={confirmKind === "reset"}
        onOpenChange={(open) => !open && setConfirmKind(null)}
        title="恢復示範數據"
        description="將以完整示範資料覆蓋目前工作台內容，現有已錄入資料會被取代。"
        confirmLabel="確認恢復"
        danger={false}
        onConfirm={() => {
          resetDemo();
          onToast("已恢復完整示範數據");
        }}
      />
    </>
  );
}
