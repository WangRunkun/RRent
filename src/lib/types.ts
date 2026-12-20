export type SchoolArea = "um" | "sunway" | "upm" | "ukm";

export type FeedbackCategory =
  | "suggestion"
  | "add_school"
  | "bug"
  | "cooperation"
  | "other";

export interface FeedbackMessage {
  id: string;
  userId?: string;
  senderName?: string;
  senderContact?: string;
  category: FeedbackCategory;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export interface CreateFeedbackInput {
  senderName: string;
  senderContact: string;
  category: FeedbackCategory;
  content: string;
}

export type RoomType =
  | "master"
  | "medium"
  | "small"
  | "studio"
  | "whole"
  | "partition";

export type GenderPref = "female" | "male" | "any";

export type LandlordConsent = "approved" | "negotiable" | "transfer";

export type DepositType =
  | "zero"
  | "deposit_1_1"
  | "deposit_2_1"
  | "takeover_deposit"
  | "negotiable";

export type UtilityType = "included" | "submeter_ac" | "shared";

export type ListingStatus = "active" | "rented" | "expired";

export interface DemoUser {
  id: string;
  name: string;
  email: string;
  schoolTag: string;
  avatarColor: string;
}

/**
 * 公开房源信息（对应 Supabase public.listings 表）
 * 不包含任何联系方式，保障匿名浏览零泄密
 */
export interface Listing {
  id: string;
  userId: string;
  authorName: string;
  authorSchoolTag?: string;
  schoolArea: SchoolArea;
  condoName: string;
  title: string;
  roomType: RoomType;
  monthlyRentRm: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD (强制 <= startDate + 365 天)
  genderPref: GenderPref;
  landlordConsent: LandlordConsent;
  depositType: DepositType;
  utilityType: UtilityType;
  tags: string[];
  description: string;
  imageUrls: string[];
  /** 仅告知前端支持哪些联系渠道，不暴露具体账号 */
  availableChannels: {
    wechat: boolean;
    whatsapp: boolean;
    xiaohongshu: boolean;
  };
  status: ListingStatus;
  expiresAt: string; // ISO string, 默认 +30 天
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  unlockCount: number;
}

/**
 * 隐私联系方式表（对应 Supabase public.listing_contacts 表）
 * 仅在方案 A 鉴权通过 + 每日 10 次限流检查后返回
 */
export interface ListingContact {
  listingId: string;
  wechatId?: string;
  whatsappNumber?: string;
  xiaohongshuId?: string;
}

export interface UnlockLog {
  viewerId: string;
  listingId: string;
  unlockDate: string; // YYYY-MM-DD
  createdAt: string;
}

export interface CreateListingInput {
  schoolArea: SchoolArea;
  condoName: string;
  title: string;
  roomType: RoomType;
  monthlyRentRm: number;
  startDate: string;
  endDate: string;
  genderPref: GenderPref;
  landlordConsent: LandlordConsent;
  depositType: DepositType;
  utilityType: UtilityType;
  tags: string[];
  description: string;
  imageUrls: string[];
  wechatId: string;
  whatsappNumber: string;
  xiaohongshuId: string;
}

export type UnlockResult =
  | {
      ok: true;
      contact: ListingContact;
      remainingToday: number;
      alreadyUnlocked: boolean;
    }
  | {
      ok: false;
      reason: "LOGIN_REQUIRED" | "LISTING_UNAVAILABLE" | "DAILY_LIMIT_REACHED" | "NOT_FOUND";
      message: string;
    };
