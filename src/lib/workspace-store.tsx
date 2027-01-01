"use client";

/**
 * 工作台資料層（單一來源 + 本機持久化）
 * ------------------------------------------------------------
 * 所有模組的業務資料、活動、每日渠道統計與帳戶資料都集中在此，
 * 由 localStorage 持久化；支援 JSON 匯出／匯入／一鍵清除／恢復示範資料。
 * 日後接入 API 時，只需替換 load / persist 兩個函式即可。
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { MOCK_AB_TESTS, MOCK_BUDGET_ITEMS, MOCK_CAMPAIGNS, MOCK_DAILY_STATS, MOCK_TASKS } from "@/lib/mock-data";
import {
  CUSTOMERS,
  ORDERS,
  PRODUCTS,
  REPORTS,
  STOCK_MOVES,
  TICKETS,
  WAREHOUSES,
  type CustomerRow,
  type OrderRow,
  type ProductRow,
  type ReportRow,
  type StockMoveRow,
  type TicketRow,
  type WarehouseRow,
} from "@/lib/module-data";
import type { ABTest, BudgetItem, Campaign, DailyChannelStat, TaskItem } from "@/types/dashboard";

export const STORAGE_KEY = "ecom-workbench-v1";

export interface UserProfile {
  id: string;
  name: string;
  role: string;
  email: string;
  avatar: string;
}

export interface WorkspaceData {
  version: 1;
  profile: UserProfile;
  accounts: UserProfile[];
  signedIn: boolean;
  campaigns: Campaign[];
  tasks: TaskItem[];
  dailyStats: DailyChannelStat[];
  budgetItems: BudgetItem[];
  abTests: ABTest[];
  products: ProductRow[];
  orders: OrderRow[];
  warehouses: WarehouseRow[];
  stockMoves: StockMoveRow[];
  customers: CustomerRow[];
  tickets: TicketRow[];
  reports: ReportRow[];
}

export type CollectionKey = Exclude<keyof WorkspaceData, "version" | "profile" | "accounts" | "signedIn">;
export type RowOf<K extends CollectionKey> = WorkspaceData[K][number];

export const COLLECTION_LABELS: Record<CollectionKey, string> = {
  campaigns: "活動",
  tasks: "待辦",
  dailyStats: "每日渠道統計",
  budgetItems: "預算額度",
  abTests: "A/B 測試",
  products: "商品",
  orders: "訂單",
  warehouses: "倉別",
  stockMoves: "入出庫流水",
  customers: "會員",
  tickets: "售後工單",
  reports: "報表",
};

const DEFAULT_PROFILE: UserProfile = {
  id: "acc-lin",
  name: "林運營",
  role: "電商運營主管",
  email: "lin.ops@ecom-hk.example",
  avatar: "林",
};

export const ACCOUNT_PRESETS: UserProfile[] = [
  DEFAULT_PROFILE,
  { id: "acc-chan", name: "陳美玲", role: "活動與商品負責人", email: "chan.merch@ecom-hk.example", avatar: "陳" },
  { id: "acc-wong", name: "王曉彤", role: "數據分析師", email: "wong.data@ecom-hk.example", avatar: "王" },
];

export function makeProfile(input: Partial<UserProfile>, fallbackId = ""): UserProfile {
  const name = typeof input.name === "string" && input.name.trim() ? input.name.trim() : "未命名帳戶";
  const id = typeof input.id === "string" && input.id.trim() ? input.id.trim() : fallbackId || `acc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    name,
    role: typeof input.role === "string" ? input.role.trim() : "",
    email: typeof input.email === "string" ? input.email.trim() : "",
    avatar: typeof input.avatar === "string" && input.avatar.trim() ? input.avatar.trim().slice(0, 2) : name.slice(0, 1),
  };
}

/** 各集合的業務主鍵（支援複合鍵，讓同一套 upsert/remove API 處理全部資料） */
const ROW_KEY: Record<CollectionKey, (row: never) => string> = {
  campaigns: (r: Campaign) => r.id,
  tasks: (r: TaskItem) => r.id,
  dailyStats: (r: DailyChannelStat) => `${r.statDate}|${r.channel}|${r.campaignId ?? ""}`,
  budgetItems: (r: BudgetItem) => `${r.period}|${r.category}`,
  abTests: (r: ABTest) => r.id,
  products: (r: ProductRow) => r.sku,
  orders: (r: OrderRow) => r.no,
  warehouses: (r: WarehouseRow) => r.code,
  stockMoves: (r: StockMoveRow) => r.no,
  customers: (r: CustomerRow) => r.id,
  tickets: (r: TicketRow) => r.id,
  reports: (r: ReportRow) => r.name,
};

export function rowKeyOf<K extends CollectionKey>(key: K, row: RowOf<K>): string {
  return (ROW_KEY[key] as (r: RowOf<K>) => string)(row);
}

const COLLECTION_KEYS = Object.keys(COLLECTION_LABELS) as CollectionKey[];

function createDefaultWorkspace(): WorkspaceData {
  return {
    version: 1,
    profile: { ...DEFAULT_PROFILE },
    accounts: ACCOUNT_PRESETS.map((a) => ({ ...a })),
    signedIn: true,
    campaigns: MOCK_CAMPAIGNS.map((r) => ({ ...r, channels: [...r.channels] })),
    tasks: MOCK_TASKS.map((r) => ({ ...r })),
    dailyStats: MOCK_DAILY_STATS.map((r) => ({ ...r, segments: { ...r.segments } })),
    budgetItems: MOCK_BUDGET_ITEMS.map((r) => ({ ...r })),
    abTests: MOCK_AB_TESTS.map((r) => ({
      ...r,
      variantA: { ...r.variantA },
      variantB: { ...r.variantB },
    })),
    products: PRODUCTS.map((r) => ({ ...r })),
    orders: ORDERS.map((r) => ({ ...r })),
    warehouses: WAREHOUSES.map((r) => ({ ...r })),
    stockMoves: STOCK_MOVES.map((r) => ({ ...r })),
    customers: CUSTOMERS.map((r) => ({ ...r, tags: [...r.tags] })),
    tickets: TICKETS.map((r) => ({ ...r })),
    reports: REPORTS.map((r) => ({ ...r })),
  };
}

function createEmptyWorkspace(): WorkspaceData {
  return {
    version: 1,
    profile: { ...DEFAULT_PROFILE },
    accounts: [],
    signedIn: false,
    campaigns: [],
    tasks: [],
    dailyStats: [],
    budgetItems: [],
    abTests: [],
    products: [],
    orders: [],
    warehouses: [],
    stockMoves: [],
    customers: [],
    tickets: [],
    reports: [],
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

/** 校驗並正規化匯入／讀取的資料，避免髒資料造成畫面崩潰 */
export function normalizeWorkspace(input: unknown): WorkspaceData | null {
  if (!isRecord(input)) return null;
  if (input.version !== undefined && input.version !== 1) return null;
  const fallback = createDefaultWorkspace();
  const next: WorkspaceData = { ...fallback };

  const rawAccounts = Array.isArray(input.accounts) ? input.accounts.filter(isRecord) : null;
  const accounts = (rawAccounts ?? ACCOUNT_PRESETS).map((a, index) => {
    const preset = ACCOUNT_PRESETS[index];
    return makeProfile(a, preset?.id ?? "");
  });
  // 去重 id，避免舊資料或手動編輯造成兩個相同 id 的帳戶
  const seen = new Set<string>();
  next.accounts = accounts.map((a) => {
    if (seen.has(a.id)) a = { ...a, id: `${a.id}-${seen.size}` };
    seen.add(a.id);
    return a;
  });
  const p = isRecord(input.profile) ? input.profile : {};
  next.profile = makeProfile(p, next.accounts.find((a) => a.name === p.name)?.id ?? DEFAULT_PROFILE.id);
  next.signedIn = typeof input.signedIn === "boolean" ? input.signedIn : true;
  if (next.signedIn && !next.accounts.some((a) => a.id === next.profile.id)) {
    next.signedIn = false;
  }

  for (const key of COLLECTION_KEYS) {
    const value = input[key];
    if (value === undefined) continue;
    if (!Array.isArray(value)) return null;
    // 合併時以物件形式保留，型別由各模組自行收斂；過濾非物件項目
    (next as unknown as Record<string, unknown>)[key] = value.filter(isRecord);
  }
  return next;
}

export function countRows(data: WorkspaceData): number {
  return COLLECTION_KEYS.reduce((sum, key) => sum + data[key].length, 0);
}

interface WorkspaceContextValue {
  data: WorkspaceData;
  ready: boolean;
  savedAt: string | null;
  upsert: <K extends CollectionKey>(key: K, row: RowOf<K>) => void;
  remove: <K extends CollectionKey>(key: K, rowKey: string) => void;
  setProfile: (patch: Partial<UserProfile>) => void;
  selectAccount: (id: string) => void;
  signOut: () => void;
  upsertAccount: (account: UserProfile) => void;
  removeAccount: (id: string) => void;
  replaceAll: (next: WorkspaceData) => void;
  clearAll: () => void;
  resetDemo: () => void;
  exportJson: () => void;
  importJson: (text: string) => { ok: boolean; message: string };
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<WorkspaceData>(() => createDefaultWorkspace());
  const [ready, setReady] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);

  // 掛載後讀取本機資料（避免 SSR / Client 不一致）
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = normalizeWorkspace(JSON.parse(raw));
        if (parsed) setData(parsed);
      }
    } catch {
      // 損毀資料時改用示範資料，不阻塞畫面
    }
    setReady(true);
  }, []);

  // 資料變動即時寫回本機
  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      setSavedAt(new Date().toISOString());
    } catch {
      setSavedAt(null);
    }
  }, [data, ready]);

  const upsert = useCallback(<K extends CollectionKey>(key: K, row: RowOf<K>) => {
    const id = rowKeyOf(key, row);
    setData((prev) => {
      const list = prev[key] as RowOf<K>[];
      const idx = list.findIndex((item) => rowKeyOf(key, item) === id);
      const nextList = idx >= 0
        ? list.map((item, i) => (i === idx ? row : item))
        : [row, ...list];
      return { ...prev, [key]: nextList };
    });
  }, []);

  const remove = useCallback(<K extends CollectionKey>(key: K, rowKey: string) => {
    setData((prev) => {
      const list = prev[key] as RowOf<K>[];
      return { ...prev, [key]: list.filter((item) => rowKeyOf(key, item) !== rowKey) };
    });
  }, []);

  const setProfile = useCallback((patch: Partial<UserProfile>) => {
    setData((prev) => {
      const profile = makeProfile({ ...prev.profile, ...patch }, prev.profile.id);
      const accounts = prev.accounts.map((a) => (a.id === profile.id ? profile : a));
      return { ...prev, profile, accounts };
    });
  }, []);

  const selectAccount = useCallback((id: string) => {
    setData((prev) => {
      const found = prev.accounts.find((a) => a.id === id);
      return found ? { ...prev, profile: { ...found }, signedIn: true } : prev;
    });
  }, []);

  const signOut = useCallback(() => {
    setData((prev) => ({ ...prev, signedIn: false }));
  }, []);

  const upsertAccount = useCallback((account: UserProfile) => {
    const normalized = makeProfile(account, account.id);
    setData((prev) => {
      const idx = prev.accounts.findIndex((a) => a.id === normalized.id);
      const accounts = idx >= 0
        ? prev.accounts.map((a, i) => (i === idx ? normalized : a))
        : [normalized, ...prev.accounts];
      const profile = prev.signedIn && prev.profile.id === normalized.id ? { ...normalized } : prev.profile;
      return { ...prev, accounts, profile };
    });
  }, []);

  const removeAccount = useCallback((id: string) => {
    setData((prev) => {
      const accounts = prev.accounts.filter((a) => a.id !== id);
      const isCurrent = prev.profile.id === id;
      return {
        ...prev,
        accounts,
        profile: isCurrent ? { ...DEFAULT_PROFILE } : prev.profile,
        signedIn: isCurrent ? false : prev.signedIn,
      };
    });
  }, []);

  const replaceAll = useCallback((next: WorkspaceData) => setData(next), []);
  const clearAll = useCallback(() => setData(createEmptyWorkspace()), []);
  const resetDemo = useCallback(() => setData(createDefaultWorkspace()), []);

  const exportJson = useCallback(() => {
    const payload = { ...data, exportedAt: new Date().toISOString() };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ecom-workbench-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }, [data]);

  const importJson = useCallback((text: string): { ok: boolean; message: string } => {
    try {
      const parsed = normalizeWorkspace(JSON.parse(text));
      if (!parsed) return { ok: false, message: "檔案格式不符：需為本工作台匯出的 JSON 資料" };
      setData(parsed);
      return { ok: true, message: `已匯入 ${countRows(parsed)} 筆資料，所有模組已同步更新` };
    } catch {
      return { ok: false, message: "無法解析 JSON 檔案，請確認內容完整" };
    }
  }, []);

  const value = useMemo<WorkspaceContextValue>(
    () => ({ data, ready, savedAt, upsert, remove, setProfile, selectAccount, signOut, upsertAccount, removeAccount, replaceAll, clearAll, resetDemo, exportJson, importJson }),
    [data, ready, savedAt, upsert, remove, setProfile, selectAccount, signOut, upsertAccount, removeAccount, replaceAll, clearAll, resetDemo, exportJson, importJson],
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used inside WorkspaceProvider");
  return ctx;
}
