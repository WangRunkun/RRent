import type {
  DepositType,
  FeedbackCategory,
  GenderPref,
  LandlordConsent,
  RoomType,
  SchoolArea,
  UtilityType,
} from "./types";

export const MAX_LEASE_DAYS = 365;
export const DAILY_CONTACT_UNLOCK_LIMIT = 10;
export const LISTING_EXPIRE_DAYS = 30;
export const ADMIN_EMAIL = "runkunwangray1020@gmail.com";
export const AUTHOR_XIAOHONGSHU_ID = "26816585015";
export const SCHOOL_AREA_KEYS: SchoolArea[] = ["um", "sunway", "upm", "ukm"];

export function isAdminEmail(email?: string | null): boolean {
  return (email ?? "").trim().toLowerCase() === ADMIN_EMAIL;
}

export const FEEDBACK_CATEGORY_LABELS: Record<FeedbackCategory, string> = {
  suggestion: "功能建议",
  add_school: "申请新增学校",
  bug: "问题报错",
  cooperation: "合作联系",
  other: "其他留言",
};

export const SCHOOL_AREAS: Record<
  SchoolArea,
  {
    id: SchoolArea;
    label: string;
    shortLabel: string;
    subtitle: string;
    popularCondos: string[];
  }
> = {
  um: {
    id: "um",
    label: "UM 附近",
    shortLabel: "UM",
    subtitle: "UM / Bangsar South / Pantai",
    popularCondos: [
      "South View",
      "KL Gateway",
      "Vista Angkasa",
      "Pantai Panorama",
      "South Link",
      "University Tower",
      "Cubic Botanical",
      "The Park Residences",
    ],
  },
  sunway: {
    id: "sunway",
    label: "Sunway 附近",
    shortLabel: "Sunway",
    subtitle: "Sunway / Taylor's / Monash",
    popularCondos: [
      "Sunway Geo",
      "GeoSense",
      "Nadayu 28",
      "D'Latour",
      "DK Senza",
      "Union Suites",
      "Greenfield Residence",
      "Sunway Lagoon View",
    ],
  },
  upm: {
    id: "upm",
    label: "UPM 附近",
    shortLabel: "UPM",
    subtitle: "Serdang / The Mines / Seri Kembangan",
    popularCondos: [
      "South City",
      "One South",
      "Univ 360",
      "East Lake",
      "The Heritage",
      "Sri Ixora",
      "Vista Impiana",
      "Pangsapuri Putra Raya",
    ],
  },
  ukm: {
    id: "ukm",
    label: "UKM 附近",
    shortLabel: "UKM",
    subtitle: "Bangi / Kajang / Bandar Baru Bangi",
    popularCondos: [
      "Green Villa",
      "Vista Emas",
      "Savanna Executive Suites",
      "Cerrado",
      "Evo Soho",
      "Tiara Imperio",
      "Bangi Sentral",
      "Villa Tropika",
    ],
  },
};

export const ROOM_TYPE_LABELS: Record<RoomType, string> = {
  master: "Master Room 主卧独卫",
  medium: "Medium Room 中房",
  small: "Small Room 小房",
  studio: "Studio 单间公寓",
  whole: "整套 Whole Unit",
  partition: "Partition 隔断房",
};

export const ROOM_TYPE_SHORT: Record<RoomType, string> = {
  master: "主卧独卫",
  medium: "中房",
  small: "小房",
  studio: "Studio",
  whole: "整套",
  partition: "隔断房",
};

export const GENDER_PREF_LABELS: Record<GenderPref, string> = {
  any: "男女不限",
  female: "仅限女生",
  male: "仅限男生",
};

export const LANDLORD_CONSENT_LABELS: Record<LandlordConsent, string> = {
  approved: "原房东/中介已同意转租",
  transfer: "支持直接更换正规租约",
  negotiable: "需与房东进一步沟通确认",
};

export const DEPOSIT_TYPE_LABELS: Record<DepositType, string> = {
  zero: "免押金 / 拎包入住",
  deposit_1_1: "押一付一",
  deposit_2_1: "押二付一",
  takeover_deposit: "交接原押金（退租房东退还）",
  negotiable: "押金方式可商议",
};

export const UTILITY_TYPE_LABELS: Record<UtilityType, string> = {
  included: "包水电网全包",
  submeter_ac: "包水网，冷气独立电表",
  shared: "水电网室友平摊",
};

export const FACILITY_TAGS = [
  "独立卫浴",
  "近 LRT/MRT",
  "有学校班车",
  "可做饭",
  "有洗衣机/烘干机",
  "带阳台",
  "高速 WiFi",
  "拎包入住",
  "有健身房/泳池",
  "租金可小刀",
];

export const DURATION_FILTERS = [
  { id: "all", label: "全部租期" },
  { id: "short", label: "1~3个月 (短期)", minDays: 1, maxDays: 95 },
  { id: "semester", label: "3~6个月 (一学期)", minDays: 96, maxDays: 190 },
  { id: "half_to_year", label: "6~12个月", minDays: 191, maxDays: 365 },
] as const;

export const RENT_FILTERS = [
  { id: "all", label: "全部月租" },
  { id: "under_800", label: "RM 800 以下", min: 0, max: 800 },
  { id: "800_1200", label: "RM 800 - 1200", min: 800, max: 1200 },
  { id: "1200_1800", label: "RM 1200 - 1800", min: 1200, max: 1800 },
  { id: "over_1800", label: "RM 1800 以上", min: 1800, max: 99999 },
] as const;

export function getDaysBetween(startDate: string, endDate: string): number {
  const start = new Date(`${startDate}T00:00:00`);
  const end = new Date(`${endDate}T00:00:00`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0;
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

export function validateLeaseRange(
  startDate: string,
  endDate: string
): { valid: boolean; days: number; error?: string } {
  if (!startDate || !endDate) {
    return { valid: false, days: 0, error: "请选择起租日期和退租日期" };
  }
  const days = getDaysBetween(startDate, endDate);
  if (days <= 0) {
    return { valid: false, days, error: "退租日期必须晚于起租日期" };
  }
  if (days > MAX_LEASE_DAYS) {
    return {
      valid: false,
      days,
      error: `本平台仅面向学生二手转租，租期不能超过 1 年（365 天），当前已选 ${days} 天`,
    };
  }
  return { valid: true, days };
}

export function formatLeaseDuration(startDate: string, endDate: string): string {
  const days = getDaysBetween(startDate, endDate);
  if (days <= 0) return "租期待定";
  if (days < 30) return `${days} 天`;
  const months = Math.floor(days / 30);
  const remDays = days % 30;
  if (remDays < 7) return `约 ${months} 个月`;
  if (remDays >= 23) return `约 ${Math.min(12, months + 1)} 个月`;
  return `约 ${months}.5 个月`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-");
  if (!y || !m || !d) return dateStr;
  return `${y}/${m}/${d}`;
}

export function formatRelativeTime(isoStr: string): string {
  const diffMs = Date.now() - new Date(isoStr).getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  if (diffHours < 1) return "刚刚擦亮";
  if (diffHours < 24) return `${diffHours} 小时前`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 30) return `${diffDays} 天前`;
  return "1 个月前";
}

export function getRemainingExpiryDays(expiresAt: string): number {
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export function buildWhatsAppUrl(
  rawPhone: string,
  condoName: string,
  title: string
): string {
  const digits = rawPhone.replace(/[^\d]/g, "");
  let normalized = digits;
  if (digits.startsWith("0")) {
    normalized = `60${digits.slice(1)}`;
  }
  const text = encodeURIComponent(
    `你好，我在 RRent 看到你发布的【${condoName} - ${title}】转租信息，请问目前还在租吗？`
  );
  return `https://wa.me/${normalized}?text=${text}`;
}

export function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
