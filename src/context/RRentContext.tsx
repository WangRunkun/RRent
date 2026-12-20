"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User as SupabaseUser } from "@supabase/supabase-js";
import {
  DAILY_CONTACT_UNLOCK_LIMIT,
  LISTING_EXPIRE_DAYS,
  getTodayDateString,
  isAdminEmail,
  validateLeaseRange,
} from "@/lib/constants";
import { DEMO_USERS, INITIAL_CONTACTS, INITIAL_LISTINGS } from "@/lib/mockData";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";
import type {
  CreateFeedbackInput,
  CreateListingInput,
  DemoUser,
  FeedbackCategory,
  FeedbackMessage,
  Listing,
  ListingContact,
  ListingStatus,
  UnlockLog,
  UnlockResult,
} from "@/lib/types";

const STORAGE_KEY = "rrent_mvp_state_v1";

interface PersistedState {
  listings: Listing[];
  contacts: Record<string, ListingContact>;
  unlockLogs: UnlockLog[];
  feedbackMessages?: FeedbackMessage[];
  currentUserId: string | null;
}

interface DbFeedbackRow {
  id: string;
  user_id: string | null;
  sender_name: string | null;
  sender_contact: string | null;
  category: FeedbackCategory;
  content: string;
  is_read: boolean;
  created_at: string;
}

interface DbListingRow {
  id: string;
  user_id: string;
  author_name: string;
  author_school_tag: string | null;
  school_area: Listing["schoolArea"];
  condo_name: string;
  title: string;
  room_type: Listing["roomType"];
  monthly_rent_rm: number;
  start_date: string;
  end_date: string;
  gender_pref: Listing["genderPref"];
  landlord_consent: Listing["landlordConsent"];
  deposit_type: Listing["depositType"];
  utility_type: Listing["utilityType"];
  tags: string[];
  description: string;
  image_urls: string[];
  has_wechat: boolean;
  has_whatsapp: boolean;
  has_xiaohongshu: boolean;
  status: ListingStatus;
  unlock_count: number;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

interface RRentContextValue {
  backendMode: "supabase" | "demo";
  hydrated: boolean;
  loadingListings: boolean;
  currentUser: DemoUser | null;
  isAdmin: boolean;
  demoUsers: DemoUser[];
  listings: Listing[];
  feedbackMessages: FeedbackMessage[];
  loadingFeedback: boolean;
  loginModalOpen: boolean;
  loginPromptMessage: string | null;
  openLoginModal: (promptMessage?: string, onSuccess?: () => void) => void;
  closeLoginModal: () => void;
  loginAs: (userId: string) => void;
  loginWithGoogle: (redirectPath?: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshListings: () => Promise<void>;
  refreshFeedback: () => Promise<void>;
  getListingById: (id: string) => Listing | undefined;
  getOwnerContactForEdit: (listingId: string) => ListingContact | null;
  getAdminContact: (listingId: string) => ListingContact | null;
  getUnlockedContact: (listingId: string) => ListingContact | null;
  getRemainingUnlocksToday: () => number;
  unlockContact: (listingId: string) => Promise<UnlockResult>;
  uploadListingImage: (file: File) => Promise<string>;
  createListing: (
    input: CreateListingInput
  ) => Promise<{ ok: true; listing: Listing } | { ok: false; error: string }>;
  updateListing: (
    listingId: string,
    input: CreateListingInput
  ) => Promise<{ ok: true; listing: Listing } | { ok: false; error: string }>;
  markAsRented: (listingId: string) => Promise<void>;
  relistListing: (listingId: string) => Promise<void>;
  renewListing: (listingId: string) => Promise<void>;
  deleteListing: (listingId: string) => Promise<void>;
  submitFeedback: (
    input: CreateFeedbackInput
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  toggleFeedbackRead: (id: string, isRead: boolean) => Promise<void>;
  deleteFeedback: (id: string) => Promise<void>;
  resetDemoData: () => void;
}

const RRentContext = createContext<RRentContextValue | null>(null);

function normalizeExpiredListings(listings: Listing[]): Listing[] {
  const now = Date.now();
  return listings.map((item) => {
    if (item.status === "active" && new Date(item.expiresAt).getTime() <= now) {
      return { ...item, status: "expired" };
    }
    return item;
  });
}

function mapDbRowToListing(row: DbListingRow): Listing {
  return {
    id: row.id,
    userId: row.user_id,
    authorName: row.author_name || "同学",
    authorSchoolTag: row.author_school_tag ?? undefined,
    schoolArea: row.school_area,
    condoName: row.condo_name,
    title: row.title,
    roomType: row.room_type,
    monthlyRentRm: row.monthly_rent_rm,
    startDate: row.start_date,
    endDate: row.end_date,
    genderPref: row.gender_pref,
    landlordConsent: row.landlord_consent,
    depositType: row.deposit_type,
    utilityType: row.utility_type,
    tags: Array.isArray(row.tags) ? row.tags : [],
    description: row.description,
    imageUrls: Array.isArray(row.image_urls) ? row.image_urls : [],
    availableChannels: {
      wechat: Boolean(row.has_wechat),
      whatsapp: Boolean(row.has_whatsapp),
      xiaohongshu: Boolean(row.has_xiaohongshu),
    },
    status: row.status,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    unlockCount: row.unlock_count ?? 0,
  };
}

function deriveSchoolTagFromEmail(email?: string): string {
  const lower = (email ?? "").toLowerCase();
  if (lower.endsWith(".um.edu.my") || lower.endsWith("@um.edu.my")) {
    return "UM 邮箱认证";
  }
  if (lower.includes("sunway.edu.my")) return "Sunway 邮箱认证";
  if (lower.includes("upm.edu.my")) return "UPM 邮箱认证";
  if (lower.includes("ukm.edu.my")) return "UKM 邮箱认证";
  if (lower.includes("taylors.edu.my")) return "Taylor's 邮箱认证";
  if (lower.includes("monash.edu")) return "Monash 邮箱认证";
  if (lower.endsWith(".edu.my")) return "大马高校认证";
  return "Google 已登录";
}

function mapDbFeedbackRow(row: DbFeedbackRow): FeedbackMessage {
  return {
    id: row.id,
    userId: row.user_id ?? undefined,
    senderName: row.sender_name ?? undefined,
    senderContact: row.sender_contact ?? undefined,
    category: row.category,
    content: row.content,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at,
  };
}

function mapSupabaseUser(user: SupabaseUser | null): DemoUser | null {
  if (!user) return null;
  const fullName =
    (user.user_metadata?.full_name as string | undefined) ||
    (user.user_metadata?.name as string | undefined) ||
    user.email?.split("@")[0] ||
    "同学";
  return {
    id: user.id,
    name: fullName,
    email: user.email ?? "",
    schoolTag: deriveSchoolTagFromEmail(user.email),
    avatarColor: "#0f766e",
  };
}

function getMalaysiaDateString(): string {
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kuala_Lumpur",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
    return formatter.format(new Date());
  } catch {
    return getTodayDateString();
  }
}

async function compressImageFile(
  file: File,
  maxWidth = 1200,
  quality = 0.82
): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("解析图片失败"));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("浏览器不支持图片压缩"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL("image/jpeg", quality);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("图片压缩失败"));
              return;
            }
            resolve({ blob, dataUrl });
          },
          "image/jpeg",
          quality
        );
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function RRentProvider({ children }: { children: React.ReactNode }) {
  const supabaseEnabled = isSupabaseConfigured();
  const backendMode: "supabase" | "demo" = supabaseEnabled ? "supabase" : "demo";

  const [hydrated, setHydrated] = useState(false);
  const [loadingListings, setLoadingListings] = useState(supabaseEnabled);
  const [listings, setListings] = useState<Listing[]>(
    supabaseEnabled ? [] : INITIAL_LISTINGS
  );
  const [contacts, setContacts] = useState<Record<string, ListingContact>>(
    supabaseEnabled ? {} : INITIAL_CONTACTS
  );
  const [unlockLogs, setUnlockLogs] = useState<UnlockLog[]>([]);
  const [feedbackMessages, setFeedbackMessages] = useState<FeedbackMessage[]>([]);
  const [loadingFeedback, setLoadingFeedback] = useState(false);
  const [demoUserId, setDemoUserId] = useState<string | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<DemoUser | null>(null);

  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginPromptMessage, setLoginPromptMessage] = useState<string | null>(
    null
  );
  const [pendingAfterLogin, setPendingAfterLogin] = useState<
    (() => void) | null
  >(null);

  const currentUser = useMemo(() => {
    if (supabaseEnabled) return supabaseUser;
    return DEMO_USERS.find((u) => u.id === demoUserId) ?? null;
  }, [supabaseEnabled, supabaseUser, demoUserId]);

  const isAdmin = useMemo(
    () => isAdminEmail(currentUser?.email),
    [currentUser?.email]
  );

  const fetchFeedbackMessages = useCallback(async (userEmail?: string) => {
    if (!isAdminEmail(userEmail)) {
      setFeedbackMessages([]);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoadingFeedback(true);
    try {
      const { data, error } = await supabase
        .from("feedback_messages")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && Array.isArray(data)) {
        setFeedbackMessages((data as DbFeedbackRow[]).map(mapDbFeedbackRow));
      }
    } finally {
      setLoadingFeedback(false);
    }
  }, []);

  const fetchSupabaseData = useCallback(async (uid: string | null) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setLoadingListings(true);
    try {
      const { data: rows, error } = await supabase
        .from("listings")
        .select("*")
        .neq("status", "deleted")
        .order("updated_at", { ascending: false });

      if (!error && rows) {
        setListings(
          normalizeExpiredListings((rows as DbListingRow[]).map(mapDbRowToListing))
        );
      }

      if (uid) {
        const mergedContacts: Record<string, ListingContact> = {};

        // 1. 拉取当前用户已解锁过的联系方式与今日限流记录
        const { data: unlockedRows } = await supabase.rpc("get_my_unlock_state");
        const nextLogs: UnlockLog[] = [];
        if (Array.isArray(unlockedRows)) {
          for (const r of unlockedRows as Array<{
            listing_id: string;
            wechat_id: string | null;
            whatsapp_number: string | null;
            xiaohongshu_id: string | null;
            unlock_date: string;
          }>) {
            mergedContacts[r.listing_id] = {
              listingId: r.listing_id,
              wechatId: r.wechat_id ?? undefined,
              whatsappNumber: r.whatsapp_number ?? undefined,
              xiaohongshuId: r.xiaohongshu_id ?? undefined,
            };
            nextLogs.push({
              viewerId: uid,
              listingId: r.listing_id,
              unlockDate: r.unlock_date,
              createdAt: new Date().toISOString(),
            });
          }
        }
        setUnlockLogs(nextLogs);

        // 2. 拉取房主自己发布房源的联系方式（便于编辑与查看）
        const { data: ownContactRows } = await supabase
          .from("listing_contacts")
          .select("listing_id, wechat_id, whatsapp_number, xiaohongshu_id");

        if (Array.isArray(ownContactRows)) {
          for (const c of ownContactRows as Array<{
            listing_id: string;
            wechat_id: string | null;
            whatsapp_number: string | null;
            xiaohongshu_id: string | null;
          }>) {
            mergedContacts[c.listing_id] = {
              listingId: c.listing_id,
              wechatId: c.wechat_id ?? undefined,
              whatsappNumber: c.whatsapp_number ?? undefined,
              xiaohongshuId: c.xiaohongshu_id ?? undefined,
            };
          }
        }
        setContacts(mergedContacts);
      } else {
        setContacts({});
        setUnlockLogs([]);
      }
    } finally {
      setLoadingListings(false);
      setHydrated(true);
    }
  }, []);

  // Init effect: Supabase mode vs Demo localStorage mode
  useEffect(() => {
    if (!supabaseEnabled) {
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as PersistedState;
          if (Array.isArray(parsed.listings) && parsed.contacts) {
            setListings(normalizeExpiredListings(parsed.listings));
            setContacts(parsed.contacts);
            setUnlockLogs(
              Array.isArray(parsed.unlockLogs) ? parsed.unlockLogs : []
            );
            setFeedbackMessages(
              Array.isArray(parsed.feedbackMessages)
                ? parsed.feedbackMessages
                : []
            );
            setDemoUserId(parsed.currentUserId ?? null);
          }
        }
      } catch {
        // Fallback to initial mock state
      } finally {
        setHydrated(true);
      }
      return;
    }

    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      const mapped = mapSupabaseUser(data.user);
      setSupabaseUser(mapped);
      fetchSupabaseData(mapped?.id ?? null);
      fetchFeedbackMessages(mapped?.email);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      const mapped = mapSupabaseUser(session?.user ?? null);
      setSupabaseUser(mapped);
      fetchSupabaseData(mapped?.id ?? null);
      fetchFeedbackMessages(mapped?.email);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [supabaseEnabled, fetchSupabaseData, fetchFeedbackMessages]);

  // Persist local demo state
  useEffect(() => {
    if (supabaseEnabled || !hydrated) return;
    try {
      const state: PersistedState = {
        listings,
        contacts,
        unlockLogs,
        feedbackMessages,
        currentUserId: demoUserId,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [
    supabaseEnabled,
    hydrated,
    listings,
    contacts,
    unlockLogs,
    feedbackMessages,
    demoUserId,
  ]);

  const refreshListings = useCallback(async () => {
    if (supabaseEnabled) {
      await fetchSupabaseData(currentUser?.id ?? null);
    }
  }, [supabaseEnabled, fetchSupabaseData, currentUser]);

  const refreshFeedback = useCallback(async () => {
    if (supabaseEnabled) {
      await fetchFeedbackMessages(currentUser?.email);
    }
  }, [supabaseEnabled, fetchFeedbackMessages, currentUser?.email]);

  const openLoginModal = useCallback(
    (promptMessage?: string, onSuccess?: () => void) => {
      setLoginPromptMessage(promptMessage ?? null);
      setPendingAfterLogin(() => onSuccess ?? null);
      setLoginModalOpen(true);
    },
    []
  );

  const closeLoginModal = useCallback(() => {
    setLoginModalOpen(false);
    setLoginPromptMessage(null);
    setPendingAfterLogin(null);
  }, []);

  const loginAs = useCallback(
    (userId: string) => {
      setDemoUserId(userId);
      setLoginModalOpen(false);
      setLoginPromptMessage(null);
      const cb = pendingAfterLogin;
      setPendingAfterLogin(null);
      if (cb) {
        setTimeout(() => cb(), 0);
      }
    },
    [pendingAfterLogin]
  );

  const loginWithGoogle = useCallback(async (redirectPath?: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return { ok: false, error: "尚未配置 Supabase 环境变量" };
    }
    const targetPath =
      redirectPath ||
      `${window.location.pathname}${window.location.search}`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
          targetPath
        )}`,
      },
    });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  }, []);

  const logout = useCallback(async () => {
    if (supabaseEnabled) {
      const supabase = getSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
      setSupabaseUser(null);
      setContacts({});
      setUnlockLogs([]);
    } else {
      setDemoUserId(null);
    }
  }, [supabaseEnabled]);

  const getListingById = useCallback(
    (id: string) => listings.find((item) => item.id === id),
    [listings]
  );

  const getOwnerContactForEdit = useCallback(
    (listingId: string): ListingContact | null => {
      if (!currentUser) return null;
      const listing = listings.find((item) => item.id === listingId);
      if (!listing || (listing.userId !== currentUser.id && !isAdmin)) {
        return null;
      }
      return contacts[listingId] ?? null;
    },
    [currentUser, isAdmin, listings, contacts]
  );

  const getAdminContact = useCallback(
    (listingId: string): ListingContact | null => {
      if (!isAdmin) return null;
      return contacts[listingId] ?? null;
    },
    [isAdmin, contacts]
  );

  const getRemainingUnlocksToday = useCallback((): number => {
    if (!currentUser) return DAILY_CONTACT_UNLOCK_LIMIT;
    const today = supabaseEnabled
      ? getMalaysiaDateString()
      : getTodayDateString();
    const todayCount = unlockLogs.filter(
      (log) => log.viewerId === currentUser.id && log.unlockDate === today
    ).length;
    return Math.max(0, DAILY_CONTACT_UNLOCK_LIMIT - todayCount);
  }, [currentUser, unlockLogs, supabaseEnabled]);

  const getUnlockedContact = useCallback(
    (listingId: string): ListingContact | null => {
      if (!currentUser) return null;
      const listing = listings.find((item) => item.id === listingId);
      if (!listing) return null;

      if (listing.userId === currentUser.id) {
        return contacts[listingId] ?? null;
      }

      const isExpired = new Date(listing.expiresAt).getTime() <= Date.now();
      if (listing.status !== "active" || isExpired) {
        return null;
      }

      const alreadyUnlocked = unlockLogs.some(
        (log) => log.viewerId === currentUser.id && log.listingId === listingId
      );
      if (!alreadyUnlocked) return null;
      return contacts[listingId] ?? null;
    },
    [currentUser, listings, contacts, unlockLogs]
  );

  const unlockContact = useCallback(
    async (listingId: string): Promise<UnlockResult> => {
      if (!currentUser) {
        return {
          ok: false,
          reason: "LOGIN_REQUIRED",
          message:
            "为保护同学隐私与防中介扒号，请先一键登录 Google 账号后查看联系方式。",
        };
      }

      const listing = listings.find((item) => item.id === listingId);
      if (!listing) {
        return {
          ok: false,
          reason: "NOT_FOUND",
          message: "该房源不存在或已被删除。",
        };
      }

      if (supabaseEnabled) {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) {
          return {
            ok: false,
            reason: "NOT_FOUND",
            message: "数据库连接异常，请刷新重试。",
          };
        }

        const { data, error } = await supabase.rpc("unlock_listing_contact", {
          p_listing_id: listingId,
        });

        if (error) {
          const msg = error.message || "";
          if (msg.includes("LOGIN_REQUIRED")) {
            return {
              ok: false,
              reason: "LOGIN_REQUIRED",
              message: "登录状态已失效，请重新登录 Google 账号。",
            };
          }
          if (msg.includes("LISTING_UNAVAILABLE")) {
            return {
              ok: false,
              reason: "LISTING_UNAVAILABLE",
              message: "该房源已转出或已过期下架，系统已自动隐藏转租人联系方式。",
            };
          }
          if (msg.includes("DAILY_LIMIT_REACHED")) {
            return {
              ok: false,
              reason: "DAILY_LIMIT_REACHED",
              message: `今日查看联系方式已达上限（${DAILY_CONTACT_UNLOCK_LIMIT} 套/天），为防止中介批量收集同学隐私，请明天再试。`,
            };
          }
          return {
            ok: false,
            reason: "NOT_FOUND",
            message: `获取联系方式失败：${msg}`,
          };
        }

        const row = Array.isArray(data) ? data[0] : data;
        if (!row) {
          return {
            ok: false,
            reason: "NOT_FOUND",
            message: "暂未找到该房源的联系方式。",
          };
        }

        const contact: ListingContact = {
          listingId,
          wechatId: row.wechat_id ?? undefined,
          whatsappNumber: row.whatsapp_number ?? undefined,
          xiaohongshuId: row.xiaohongshu_id ?? undefined,
        };

        setContacts((prev) => ({ ...prev, [listingId]: contact }));

        const alreadyUnlocked = Boolean(row.already_unlocked);
        if (!alreadyUnlocked && listing.userId !== currentUser.id) {
          const today = getMalaysiaDateString();
          setUnlockLogs((prev) => [
            ...prev,
            {
              viewerId: currentUser.id,
              listingId,
              unlockDate: today,
              createdAt: new Date().toISOString(),
            },
          ]);
          setListings((prev) =>
            prev.map((item) =>
              item.id === listingId
                ? { ...item, unlockCount: item.unlockCount + 1 }
                : item
            )
          );
        }

        return {
          ok: true,
          contact,
          remainingToday: Number(row.remaining_today ?? 0),
          alreadyUnlocked,
        };
      }

      // Demo mode fallback
      const isExpired = new Date(listing.expiresAt).getTime() <= Date.now();
      if (
        listing.userId !== currentUser.id &&
        (listing.status !== "active" || isExpired)
      ) {
        return {
          ok: false,
          reason: "LISTING_UNAVAILABLE",
          message: "该房源已转出或已过期下架，系统已自动隐藏转租人联系方式。",
        };
      }

      const contact = contacts[listingId];
      if (!contact) {
        return {
          ok: false,
          reason: "NOT_FOUND",
          message: "暂未找到该房源的联系方式。",
        };
      }

      if (listing.userId === currentUser.id) {
        return {
          ok: true,
          contact,
          remainingToday: getRemainingUnlocksToday(),
          alreadyUnlocked: true,
        };
      }

      const alreadyUnlocked = unlockLogs.some(
        (log) => log.viewerId === currentUser.id && log.listingId === listingId
      );

      const today = getTodayDateString();
      const todayCount = unlockLogs.filter(
        (log) => log.viewerId === currentUser.id && log.unlockDate === today
      ).length;

      if (alreadyUnlocked) {
        return {
          ok: true,
          contact,
          remainingToday: Math.max(0, DAILY_CONTACT_UNLOCK_LIMIT - todayCount),
          alreadyUnlocked: true,
        };
      }

      if (todayCount >= DAILY_CONTACT_UNLOCK_LIMIT) {
        return {
          ok: false,
          reason: "DAILY_LIMIT_REACHED",
          message: `今日查看联系方式已达上限（${DAILY_CONTACT_UNLOCK_LIMIT} 套/天），为防止中介批量收集同学隐私，请明天再试。`,
        };
      }

      setUnlockLogs((prev) => [
        ...prev,
        {
          viewerId: currentUser.id,
          listingId,
          unlockDate: today,
          createdAt: new Date().toISOString(),
        },
      ]);
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId
            ? { ...item, unlockCount: item.unlockCount + 1 }
            : item
        )
      );

      return {
        ok: true,
        contact,
        remainingToday: Math.max(
          0,
          DAILY_CONTACT_UNLOCK_LIMIT - (todayCount + 1)
        ),
        alreadyUnlocked: false,
      };
    },
    [
      currentUser,
      listings,
      contacts,
      unlockLogs,
      supabaseEnabled,
      getRemainingUnlocksToday,
    ]
  );

  const uploadListingImage = useCallback(
    async (file: File): Promise<string> => {
      const { blob, dataUrl } = await compressImageFile(file);

      if (!supabaseEnabled) {
        return dataUrl;
      }

      const supabase = getSupabaseBrowserClient();
      if (!supabase || !currentUser) {
        throw new Error("请先登录后再上传图片");
      }

      const filePath = `${currentUser.id}/${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 8)}.jpg`;

      const { error } = await supabase.storage
        .from("listing-images")
        .upload(filePath, blob, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (error) {
        throw new Error(`图片上传失败：${error.message}`);
      }

      const { data } = supabase.storage
        .from("listing-images")
        .getPublicUrl(filePath);

      return data.publicUrl;
    },
    [supabaseEnabled, currentUser]
  );

  const validateCreateInput = (input: CreateListingInput): string | null => {
    if (!input.condoName.trim()) return "请填写公寓名称";
    if (!input.title.trim()) return "请填写房源标题";
    if (
      !input.monthlyRentRm ||
      input.monthlyRentRm < 100 ||
      input.monthlyRentRm > 20000
    ) {
      return "请填写合理的月租金额（RM 100 - RM 20,000）";
    }
    const leaseCheck = validateLeaseRange(input.startDate, input.endDate);
    if (!leaseCheck.valid) return leaseCheck.error ?? "租期填写有误";

    if (!input.description.trim() || input.description.trim().length < 10) {
      return "请简单介绍一下房间、交通和室友情况（至少 10 个字）";
    }

    const hasContact =
      Boolean(input.wechatId.trim()) ||
      Boolean(input.whatsappNumber.trim()) ||
      Boolean(input.xiaohongshuId.trim());
    if (!hasContact) {
      return "请至少填写一种联系方式（微信、WhatsApp 或小红书）";
    }
    return null;
  };

  const createListing = useCallback(
    async (input: CreateListingInput) => {
      if (!currentUser) {
        return { ok: false as const, error: "请先登录后再发布房源" };
      }
      const err = validateCreateInput(input);
      if (err) return { ok: false as const, error: err };

      const imageUrls =
        input.imageUrls.length > 0
          ? input.imageUrls
          : ["/images/rooms/medium-room.jpg"];

      if (supabaseEnabled) {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) {
          return { ok: false as const, error: "Supabase 未正确初始化" };
        }

        const expiresAt = new Date(
          Date.now() + LISTING_EXPIRE_DAYS * 86400_000
        ).toISOString();

        const { data: inserted, error: insertError } = await supabase
          .from("listings")
          .insert({
            user_id: currentUser.id,
            author_name: currentUser.name.split(" ")[0],
            author_school_tag: currentUser.schoolTag,
            school_area: input.schoolArea,
            condo_name: input.condoName.trim(),
            title: input.title.trim(),
            room_type: input.roomType,
            monthly_rent_rm: Math.round(input.monthlyRentRm),
            start_date: input.startDate,
            end_date: input.endDate,
            gender_pref: input.genderPref,
            landlord_consent: input.landlordConsent,
            deposit_type: input.depositType,
            utility_type: input.utilityType,
            tags: input.tags,
            description: input.description.trim(),
            image_urls: imageUrls,
            has_wechat: Boolean(input.wechatId.trim()),
            has_whatsapp: Boolean(input.whatsappNumber.trim()),
            has_xiaohongshu: Boolean(input.xiaohongshuId.trim()),
            status: "active",
            expires_at: expiresAt,
          })
          .select("*")
          .single();

        if (insertError || !inserted) {
          return {
            ok: false as const,
            error: `发布失败：${insertError?.message || "请检查租期与必填项"}`,
          };
        }

        const { error: contactError } = await supabase
          .from("listing_contacts")
          .insert({
            listing_id: inserted.id,
            wechat_id: input.wechatId.trim() || null,
            whatsapp_number: input.whatsappNumber.trim() || null,
            xiaohongshu_id: input.xiaohongshuId.trim() || null,
          });

        if (contactError) {
          await supabase.from("listings").delete().eq("id", inserted.id);
          return {
            ok: false as const,
            error: `保存联系方式失败：${contactError.message}`,
          };
        }

        const mapped = mapDbRowToListing(inserted as DbListingRow);
        setListings((prev) => [mapped, ...prev]);
        setContacts((prev) => ({
          ...prev,
          [mapped.id]: {
            listingId: mapped.id,
            wechatId: input.wechatId.trim() || undefined,
            whatsappNumber: input.whatsappNumber.trim() || undefined,
            xiaohongshuId: input.xiaohongshuId.trim() || undefined,
          },
        }));
        return { ok: true as const, listing: mapped };
      }

      // Demo mode
      const id = `lst-${Date.now().toString(36)}`;
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(
        Date.now() + LISTING_EXPIRE_DAYS * 86400_000
      ).toISOString();

      const newListing: Listing = {
        id,
        userId: currentUser.id,
        authorName: currentUser.name.split(" ")[0],
        authorSchoolTag: currentUser.schoolTag,
        schoolArea: input.schoolArea,
        condoName: input.condoName.trim(),
        title: input.title.trim(),
        roomType: input.roomType,
        monthlyRentRm: Math.round(input.monthlyRentRm),
        startDate: input.startDate,
        endDate: input.endDate,
        genderPref: input.genderPref,
        landlordConsent: input.landlordConsent,
        depositType: input.depositType,
        utilityType: input.utilityType,
        tags: input.tags,
        description: input.description.trim(),
        imageUrls,
        availableChannels: {
          wechat: Boolean(input.wechatId.trim()),
          whatsapp: Boolean(input.whatsappNumber.trim()),
          xiaohongshu: Boolean(input.xiaohongshuId.trim()),
        },
        status: "active",
        expiresAt,
        createdAt: nowIso,
        updatedAt: nowIso,
        unlockCount: 0,
      };

      const newContact: ListingContact = {
        listingId: id,
        wechatId: input.wechatId.trim() || undefined,
        whatsappNumber: input.whatsappNumber.trim() || undefined,
        xiaohongshuId: input.xiaohongshuId.trim() || undefined,
      };

      setListings((prev) => [newListing, ...prev]);
      setContacts((prev) => ({ ...prev, [id]: newContact }));
      return { ok: true as const, listing: newListing };
    },
    [currentUser, supabaseEnabled]
  );

  const updateListing = useCallback(
    async (listingId: string, input: CreateListingInput) => {
      if (!currentUser) {
        return { ok: false as const, error: "请先登录" };
      }
      const existing = listings.find((l) => l.id === listingId);
      if (!existing || existing.userId !== currentUser.id) {
        return { ok: false as const, error: "无权编辑该房源" };
      }
      const err = validateCreateInput(input);
      if (err) return { ok: false as const, error: err };

      const imageUrls =
        input.imageUrls.length > 0 ? input.imageUrls : existing.imageUrls;

      if (supabaseEnabled) {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) {
          return { ok: false as const, error: "Supabase 未初始化" };
        }

        const { data: updatedRow, error: updateErr } = await supabase
          .from("listings")
          .update({
            school_area: input.schoolArea,
            condo_name: input.condoName.trim(),
            title: input.title.trim(),
            room_type: input.roomType,
            monthly_rent_rm: Math.round(input.monthlyRentRm),
            start_date: input.startDate,
            end_date: input.endDate,
            gender_pref: input.genderPref,
            landlord_consent: input.landlordConsent,
            deposit_type: input.depositType,
            utility_type: input.utilityType,
            tags: input.tags,
            description: input.description.trim(),
            image_urls: imageUrls,
            has_wechat: Boolean(input.wechatId.trim()),
            has_whatsapp: Boolean(input.whatsappNumber.trim()),
            has_xiaohongshu: Boolean(input.xiaohongshuId.trim()),
            updated_at: new Date().toISOString(),
          })
          .eq("id", listingId)
          .eq("user_id", currentUser.id)
          .select("*")
          .single();

        if (updateErr || !updatedRow) {
          return {
            ok: false as const,
            error: `更新失败：${updateErr?.message || "请重试"}`,
          };
        }

        const { error: contactErr } = await supabase
          .from("listing_contacts")
          .upsert({
            listing_id: listingId,
            wechat_id: input.wechatId.trim() || null,
            whatsapp_number: input.whatsappNumber.trim() || null,
            xiaohongshu_id: input.xiaohongshuId.trim() || null,
          });

        if (contactErr) {
          return {
            ok: false as const,
            error: `更新联系方式失败：${contactErr.message}`,
          };
        }

        const mapped = mapDbRowToListing(updatedRow as DbListingRow);
        setListings((prev) =>
          prev.map((item) => (item.id === listingId ? mapped : item))
        );
        setContacts((prev) => ({
          ...prev,
          [listingId]: {
            listingId,
            wechatId: input.wechatId.trim() || undefined,
            whatsappNumber: input.whatsappNumber.trim() || undefined,
            xiaohongshuId: input.xiaohongshuId.trim() || undefined,
          },
        }));
        return { ok: true as const, listing: mapped };
      }

      const updated: Listing = {
        ...existing,
        schoolArea: input.schoolArea,
        condoName: input.condoName.trim(),
        title: input.title.trim(),
        roomType: input.roomType,
        monthlyRentRm: Math.round(input.monthlyRentRm),
        startDate: input.startDate,
        endDate: input.endDate,
        genderPref: input.genderPref,
        landlordConsent: input.landlordConsent,
        depositType: input.depositType,
        utilityType: input.utilityType,
        tags: input.tags,
        description: input.description.trim(),
        imageUrls,
        availableChannels: {
          wechat: Boolean(input.wechatId.trim()),
          whatsapp: Boolean(input.whatsappNumber.trim()),
          xiaohongshu: Boolean(input.xiaohongshuId.trim()),
        },
        updatedAt: new Date().toISOString(),
      };

      setListings((prev) =>
        prev.map((item) => (item.id === listingId ? updated : item))
      );
      setContacts((prev) => ({
        ...prev,
        [listingId]: {
          listingId,
          wechatId: input.wechatId.trim() || undefined,
          whatsappNumber: input.whatsappNumber.trim() || undefined,
          xiaohongshuId: input.xiaohongshuId.trim() || undefined,
        },
      }));
      return { ok: true as const, listing: updated };
    },
    [currentUser, listings, supabaseEnabled]
  );

  const markAsRented = useCallback(
    async (listingId: string) => {
      if (!currentUser) return;
      const nowIso = new Date().toISOString();
      if (supabaseEnabled) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          let query = supabase
            .from("listings")
            .update({ status: "rented", updated_at: nowIso })
            .eq("id", listingId);
          if (!isAdmin) {
            query = query.eq("user_id", currentUser.id);
          }
          await query;
        }
      }
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId && (item.userId === currentUser.id || isAdmin)
            ? { ...item, status: "rented", updatedAt: nowIso }
            : item
        )
      );
    },
    [currentUser, isAdmin, supabaseEnabled]
  );

  const relistListing = useCallback(
    async (listingId: string) => {
      if (!currentUser) return;
      const nowIso = new Date().toISOString();
      const nextExpiry = new Date(
        Date.now() + LISTING_EXPIRE_DAYS * 86400_000
      ).toISOString();
      if (supabaseEnabled) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          let query = supabase
            .from("listings")
            .update({
              status: "active",
              expires_at: nextExpiry,
              updated_at: nowIso,
            })
            .eq("id", listingId);
          if (!isAdmin) {
            query = query.eq("user_id", currentUser.id);
          }
          await query;
        }
      }
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId && (item.userId === currentUser.id || isAdmin)
            ? {
                ...item,
                status: "active",
                expiresAt: nextExpiry,
                updatedAt: nowIso,
              }
            : item
        )
      );
    },
    [currentUser, isAdmin, supabaseEnabled]
  );

  const renewListing = useCallback(
    async (listingId: string) => {
      await relistListing(listingId);
    },
    [relistListing]
  );

  const deleteListing = useCallback(
    async (listingId: string) => {
      if (!currentUser) return;
      if (supabaseEnabled) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          let query = supabase.from("listings").delete().eq("id", listingId);
          if (!isAdmin) {
            query = query.eq("user_id", currentUser.id);
          }
          await query;
        }
      }
      setListings((prev) =>
        prev.filter(
          (item) =>
            !(
              item.id === listingId &&
              (item.userId === currentUser.id || isAdmin)
            )
        )
      );
      setContacts((prev) => {
        const copy = { ...prev };
        delete copy[listingId];
        return copy;
      });
    },
    [currentUser, isAdmin, supabaseEnabled]
  );

  const submitFeedback = useCallback(
    async (input: CreateFeedbackInput) => {
      const content = input.content.trim();
      if (content.length < 2) {
        return { ok: false as const, error: "请填写留言内容（至少 2 个字）" };
      }
      if (content.length > 2000) {
        return { ok: false as const, error: "留言内容请控制在 2000 字以内" };
      }

      const senderName =
        input.senderName.trim() || currentUser?.name || "匿名同学";
      const senderContact =
        input.senderContact.trim() || currentUser?.email || "";

      if (supabaseEnabled) {
        const supabase = getSupabaseBrowserClient();
        if (!supabase) {
          return { ok: false as const, error: "数据库连接异常，请稍后重试" };
        }
        const { error } = await supabase.from("feedback_messages").insert({
          user_id: currentUser?.id ?? null,
          sender_name: senderName || null,
          sender_contact: senderContact || null,
          category: input.category,
          content,
          is_read: false,
        });
        if (error) {
          return { ok: false as const, error: `提交失败：${error.message}` };
        }
        if (isAdmin) {
          void fetchFeedbackMessages(currentUser?.email);
        }
        return { ok: true as const };
      }

      const newMsg: FeedbackMessage = {
        id: `fb-${Date.now().toString(36)}`,
        userId: currentUser?.id,
        senderName,
        senderContact: senderContact || undefined,
        category: input.category,
        content,
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      setFeedbackMessages((prev) => [newMsg, ...prev]);
      return { ok: true as const };
    },
    [currentUser, isAdmin, supabaseEnabled, fetchFeedbackMessages]
  );

  const toggleFeedbackRead = useCallback(
    async (id: string, isRead: boolean) => {
      if (!isAdmin) return;
      if (supabaseEnabled) {
        const supabase = getSupabaseBrowserClient();
        await supabase
          ?.from("feedback_messages")
          .update({ is_read: isRead })
          .eq("id", id);
      }
      setFeedbackMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, isRead } : m))
      );
    },
    [isAdmin, supabaseEnabled]
  );

  const deleteFeedback = useCallback(
    async (id: string) => {
      if (!isAdmin) return;
      if (supabaseEnabled) {
        const supabase = getSupabaseBrowserClient();
        await supabase?.from("feedback_messages").delete().eq("id", id);
      }
      setFeedbackMessages((prev) => prev.filter((m) => m.id !== id));
    },
    [isAdmin, supabaseEnabled]
  );

  const resetDemoData = useCallback(() => {
    if (supabaseEnabled) return;
    setListings(INITIAL_LISTINGS);
    setContacts(INITIAL_CONTACTS);
    setUnlockLogs([]);
    setFeedbackMessages([]);
    setDemoUserId(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }, [supabaseEnabled]);

  const value: RRentContextValue = {
    backendMode,
    hydrated,
    loadingListings,
    currentUser,
    isAdmin,
    demoUsers: DEMO_USERS,
    listings,
    feedbackMessages,
    loadingFeedback,
    loginModalOpen,
    loginPromptMessage,
    openLoginModal,
    closeLoginModal,
    loginAs,
    loginWithGoogle,
    logout,
    refreshListings,
    refreshFeedback,
    getListingById,
    getOwnerContactForEdit,
    getAdminContact,
    getUnlockedContact,
    getRemainingUnlocksToday,
    unlockContact,
    uploadListingImage,
    createListing,
    updateListing,
    markAsRented,
    relistListing,
    renewListing,
    deleteListing,
    submitFeedback,
    toggleFeedbackRead,
    deleteFeedback,
    resetDemoData,
  };

  return (
    <RRentContext.Provider value={value}>{children}</RRentContext.Provider>
  );
}

export function useRRent() {
  const ctx = useContext(RRentContext);
  if (!ctx) throw new Error("useRRent must be used inside RRentProvider");
  return ctx;
}
