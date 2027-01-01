/**
 * 七大模組的明細 Mock 資料
 * ------------------------------------------------------------
 * 匯總型指標（GMV、訂單、渠道、人群、預算、漏斗）由 metrics.ts 從
 * daily_channel_stats 聚合而來；本檔只提供各業務模組的明細紀錄，
 * 並保持與活動中心相同的渠道、負責人、活動與人群口徑。
 */

export interface ProductRow {
  sku: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  sold: number;
  channel: string;
  status: "在售" | "低庫存" | "積壓";
}

export interface OrderRow {
  no: string;
  channel: string;
  customer: string;
  items: number;
  amount: number;
  pay: "已付款" | "待付款" | "已退款";
  ship: "待出貨" | "配送中" | "已出貨" | "已完成" | "售後中" | "未出貨";
  time: string;
  warehouse: string;
}

export interface WarehouseRow {
  name: string;
  code: string;
  units: number;
  value: number;
  capacity: number;
  monthlyOut: string;
}

export interface StockMoveRow {
  date: string;
  no: string;
  type: string;
  sku: string;
  warehouse: string;
  qty: number;
  by: string;
}

export interface CustomerRow {
  id: string;
  name: string;
  tier: string;
  segment: string;
  orders: number;
  spend: number;
  lastOrder: string;
  channel: string;
  tags: string[];
  state: "活躍" | "沉睡";
}

export interface TicketRow {
  id: string;
  type: string;
  order: string;
  customer: string;
  priority: "高" | "中" | "低";
  status: "待處理" | "進行中" | "已完成";
  owner: string;
  sla: string;
  time: string;
}

export interface ReportRow {
  name: string;
  frequency: string;
  owner: string;
  subscribers: number;
  status: "正常" | "延遲 12 分";
  description: string;
}

export const PRODUCTS: ProductRow[] = [
  { sku: "HK-GF-1001", name: "皇家燕盞禮盒 4 兩", category: "保健禮盒", price: 1280, cost: 640, stock: 142, sold: 1860, channel: "Shopify", status: "在售" },
  { sku: "HK-BT-2018", name: "藍牙降噪耳機 Pro", category: "數碼配件", price: 699, cost: 356, stock: 38, sold: 2740, channel: "HKTVmall", status: "低庫存" },
  { sku: "HK-SK-3042", name: "玻尿酸保濕精華 30ml", category: "美妝護膚", price: 328, cost: 118, stock: 512, sold: 4820, channel: "Shopify", status: "在售" },
  { sku: "HK-HM-4105", name: "有機棉居家四件套", category: "家居生活", price: 890, cost: 420, stock: 76, sold: 1180, channel: "HKTVmall", status: "在售" },
  { sku: "HK-SN-5023", name: "手工堅果曲奇禮盒", category: "食品特產", price: 188, cost: 72, stock: 24, sold: 6350, channel: "Shopee", status: "低庫存" },
  { sku: "HK-FS-6088", name: "便攜式蒸汽掛燙機", category: "家電", price: 459, cost: 238, stock: 214, sold: 1590, channel: "Shopee", status: "在售" },
  { sku: "HK-MB-7012", name: "輕量防水後背包", category: "服飾配件", price: 349, cost: 142, stock: 18, sold: 2120, channel: "Meta Ads", status: "低庫存" },
  { sku: "HK-CT-8021", name: "陶瓷手沖咖啡壺組", category: "家居生活", price: 428, cost: 186, stock: 186, sold: 940, channel: "Google Ads", status: "在售" },
  { sku: "HK-SK-3099", name: "SPF50+ 防曬乳液", category: "美妝護膚", price: 198, cost: 68, stock: 1120, sold: 3280, channel: "Shopify", status: "在售" },
  { sku: "HK-GF-1090", name: "花旗蔘蜜禮盒", category: "保健禮盒", price: 468, cost: 210, stock: 64, sold: 1420, channel: "其他", status: "在售" },
  { sku: "HK-BT-2099", name: "65W 氮化鎵快充頭", category: "數碼配件", price: 159, cost: 66, stock: 940, sold: 5210, channel: "Shopee", status: "在售" },
  { sku: "HK-HM-4190", name: "香薰蠟燭禮盒（過季）", category: "家居生活", price: 238, cost: 96, stock: 680, sold: 120, channel: "其他", status: "積壓" },
  { sku: "HK-SN-5077", name: "抹茶夾心蛋捲", category: "食品特產", price: 138, cost: 52, stock: 32, sold: 2890, channel: "HKTVmall", status: "低庫存" },
  { sku: "HK-MB-7055", name: "亞麻夏季寬鬆襯衫", category: "服飾配件", price: 268, cost: 102, stock: 420, sold: 760, channel: "Meta Ads", status: "在售" },
];

export const WAREHOUSES: WarehouseRow[] = [
  { name: "香港主倉", code: "HK-W1", units: 48200, value: 16840000, capacity: 0.78, monthlyOut: "2.4 萬單/月" },
  { name: "九龍備貨倉", code: "HK-W2", units: 21600, value: 7420000, capacity: 0.61, monthlyOut: "1.1 萬單/月" },
  { name: "澳門前置倉", code: "MO-F1", units: 5400, value: 1980000, capacity: 0.52, monthlyOut: "2,800 單/月" },
  { name: "台灣海外倉", code: "TW-O1", units: 8900, value: 3260000, capacity: 0.44, monthlyOut: "4,100 單/月" },
  { name: "在途調撥", code: "TRANSIT", units: 6200, value: 2310000, capacity: 0, monthlyOut: "補貨在途" },
];

export const STOCK_MOVES: StockMoveRow[] = [
  { date: "06-15", no: "IN-270615-08", type: "採購入庫", sku: "HK-SK-3042", warehouse: "香港主倉", qty: 1200, by: "王曉彤" },
  { date: "06-15", no: "OUT-270615-31", type: "訂單出庫", sku: "HK-BT-2018", warehouse: "香港主倉", qty: -186, by: "系統" },
  { date: "06-14", no: "TR-270614-04", type: "倉間調撥", sku: "HK-SN-5023", warehouse: "九龍備貨倉", qty: 600, by: "張嘉豪" },
  { date: "06-14", no: "OUT-270614-19", type: "訂單出庫", sku: "HK-GF-1001", warehouse: "香港主倉", qty: -64, by: "系統" },
  { date: "06-13", no: "IN-270613-11", type: "退貨入庫", sku: "HK-MB-7012", warehouse: "香港主倉", qty: 12, by: "客服組" },
  { date: "06-13", no: "ADJ-270613-02", type: "盤點調整", sku: "HK-HM-4190", warehouse: "九龍備貨倉", qty: -8, by: "陳美玲" },
];

export const CUSTOMERS: CustomerRow[] = [
  { id: "C-108842", name: "陳小姐", tier: "鑽石會員", segment: "會員老客", orders: 34, spend: 28640, lastOrder: "2027-06-14", channel: "Shopify", tags: ["高價值", "禮盒偏好"], state: "活躍" },
  { id: "C-209317", name: "李先生", tier: "金卡會員", segment: "高潛用戶", orders: 16, spend: 12480, lastOrder: "2027-06-13", channel: "HKTVmall", tags: ["數碼控"], state: "活躍" },
  { id: "C-311024", name: "黃女士", tier: "銀卡會員", segment: "新客拉新", orders: 2, spend: 1180, lastOrder: "2027-06-12", channel: "Shopee", tags: ["618 首單"], state: "活躍" },
  { id: "C-405881", name: "張先生", tier: "普通會員", segment: "價格敏感", orders: 7, spend: 2310, lastOrder: "2027-05-28", channel: "Shopee", tags: ["券偏好"], state: "活躍" },
  { id: "C-502190", name: "林小姐", tier: "金卡會員", segment: "會員老客", orders: 21, spend: 16240, lastOrder: "2027-06-15", channel: "Shopify", tags: ["美妝", "復購"], state: "活躍" },
  { id: "C-607733", name: "吳先生", tier: "普通會員", segment: "沉睡喚醒", orders: 3, spend: 890, lastOrder: "2027-02-18", channel: "其他", tags: ["120天未下單"], state: "沉睡" },
  { id: "C-704512", name: "周女士", tier: "銀卡會員", segment: "高潛用戶", orders: 9, spend: 6420, lastOrder: "2027-06-10", channel: "HKTVmall", tags: ["家居"], state: "活躍" },
  { id: "C-806644", name: "鄭先生", tier: "普通會員", segment: "新客拉新", orders: 1, spend: 468, lastOrder: "2027-06-15", channel: "Meta Ads", tags: ["新客首單"], state: "活躍" },
];

export const ORDERS: OrderRow[] = [
  { no: "SO-270615-8842", channel: "Shopify", customer: "陳小姐", items: 3, amount: 2480, pay: "已付款", ship: "待出貨", time: "06-15 14:32", warehouse: "香港主倉" },
  { no: "HM-270615-7719", channel: "HKTVmall", customer: "李先生", items: 1, amount: 699, pay: "已付款", ship: "配送中", time: "06-15 13:58", warehouse: "香港主倉" },
  { no: "SP-270615-6603", channel: "Shopee", customer: "黃女士", items: 2, amount: 326, pay: "已付款", ship: "待出貨", time: "06-15 13:20", warehouse: "九龍備貨倉" },
  { no: "SO-270615-6401", channel: "Shopify", customer: "林小姐", items: 4, amount: 1652, pay: "已付款", ship: "已出貨", time: "06-15 12:47", warehouse: "香港主倉" },
  { no: "MA-270615-5510", channel: "Meta Ads", customer: "鄭先生", items: 1, amount: 468, pay: "已付款", ship: "待出貨", time: "06-15 11:55", warehouse: "香港主倉" },
  { no: "GA-270615-4902", channel: "Google Ads", customer: "周女士", items: 2, amount: 856, pay: "待付款", ship: "未出貨", time: "06-15 11:12", warehouse: "九龍備貨倉" },
  { no: "HM-270615-4128", channel: "HKTVmall", customer: "張先生", items: 1, amount: 138, pay: "已付款", ship: "已完成", time: "06-15 10:36", warehouse: "香港主倉" },
  { no: "SP-270615-3855", channel: "Shopee", customer: "吳先生", items: 3, amount: 677, pay: "已退款", ship: "售後中", time: "06-15 09:48", warehouse: "澳門前置倉" },
  { no: "SO-270614-9920", channel: "Shopify", customer: "陳小姐", items: 2, amount: 2560, pay: "已付款", ship: "已完成", time: "06-14 21:14", warehouse: "香港主倉" },
  { no: "OT-270614-8841", channel: "其他", customer: "林小姐", items: 1, amount: 198, pay: "已付款", ship: "配送中", time: "06-14 19:02", warehouse: "台灣海外倉" },
];

export const TICKETS: TicketRow[] = [
  { id: "TK-270615-041", type: "物流異常", order: "SP-270615-3855", customer: "吳先生", priority: "高", status: "待處理", owner: "客服 A 組", sla: "剩 1h 20m", time: "06-15 14:05" },
  { id: "TK-270615-038", type: "退貨申請", order: "SO-270614-9920", customer: "陳小姐", priority: "高", status: "進行中", owner: "王曉彤", sla: "剩 2h 45m", time: "06-15 12:40" },
  { id: "TK-270615-035", type: "商品損毀", order: "HM-270615-7719", customer: "李先生", priority: "中", status: "待處理", owner: "客服 B 組", sla: "剩 4h 10m", time: "06-15 11:18" },
  { id: "TK-270615-029", type: "退款查詢", order: "SP-270615-6603", customer: "黃女士", priority: "中", status: "進行中", owner: "林子晴", sla: "剩 6h 00m", time: "06-15 10:02" },
  { id: "TK-270614-912", type: "換貨申請", order: "SO-270615-6401", customer: "林小姐", priority: "低", status: "待處理", owner: "客服 A 組", sla: "剩 18h 30m", time: "06-14 18:22" },
  { id: "TK-270614-908", type: "訂單查詢", order: "GA-270615-4902", customer: "周女士", priority: "低", status: "已完成", owner: "客服 B 組", sla: "已結案", time: "06-14 16:50" },
];

export const REPORTS: ReportRow[] = [
  { name: "全渠道日報", frequency: "每日 09:00", owner: "數據組", subscribers: 18, status: "正常", description: "GMV／訂單／轉化／渠道貢獻" },
  { name: "活動 ROI 月報", frequency: "每月 1 日", owner: "林子晴", subscribers: 12, status: "正常", description: "活動歸因成交、花費與 ROI" },
  { name: "渠道投放歸因表", frequency: "每週一", owner: "李志豪", subscribers: 9, status: "正常", description: "Meta／Google／平台貨架歸因" },
  { name: "庫存週轉與補貨建議", frequency: "每週三", owner: "陳美玲", subscribers: 7, status: "正常", description: "低庫存、積壓與安全庫存" },
  { name: "會員 RFM 分層報表", frequency: "每月 5 日", owner: "王曉彤", subscribers: 11, status: "正常", description: "分層人數、ARPU、復購率" },
  { name: "售後 SLA 與退貨分析", frequency: "每週五", owner: "客服主管", subscribers: 6, status: "延遲 12 分", description: "工單時效、退貨原因分佈" },
];

/** 產生近 n 天標籤（1..n 日，以 6 月為基準） */
export function dayLabels(n: number): string[] {
  return Array.from({ length: n }, (_, i) => `6/${String(i + 1).padStart(2, "0")}`);
}

/** 固定種子偽隨機，確保每次渲染曲線一致（避免 SSR / Client 不一致） */
export function seededTrend(base: number, seed: number, count: number, growth = 0.028, jitter = 0.14): number[] {
  let d = seed;
  const rand = () => {
    d |= 0;
    d = (d + 0x6d2b79f5) | 0;
    let t = Math.imul(d ^ (d >>> 15), 1 | d);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return Array.from({ length: count }, (_, i) => base * (0.72 + i * growth) * (1 + (rand() - 0.5) * jitter));
}

export function matchQuery(query: string, fields: (string | number)[]): boolean {
  if (!query.trim()) return true;
  const q = query.trim().toLowerCase();
  return fields.some((f) => String(f).toLowerCase().includes(q));
}
