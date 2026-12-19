"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  DAILY_CONTACT_UNLOCK_LIMIT,
  LISTING_EXPIRE_DAYS,
  getTodayDateString,
  validateLeaseRange,
} from "@/lib/constants";
import { DEMO_USERS, INITIAL_CONTACTS, INITIAL_LISTINGS } from "@/lib/mockData";
import type {
  CreateListingInput,
  DemoUser,
  Listing,
  ListingContact,
  UnlockLog,
  UnlockResult,
} from "@/lib/types";

const STORAGE_KEY = "rrent_mvp_state_v1";

interface PersistedState {
  listings: Listing[];
  contacts: Record<string, ListingContact>;
  unlockLogs: UnlockLog[];
  currentUserId: string | null;
}

interface RRentContextValue {
  hydrated: boolean;
  currentUser: DemoUser | null;
  demoUsers: DemoUser[];
  listings: Listing[];
  loginModalOpen: boolean;
  loginPromptMessage: string | null;
  openLoginModal: (promptMessage?: string, onSuccess?: () => void) => void;
  closeLoginModal: () => void;
  loginAs: (userId: string) => void;
  logout: () => void;
  getListingById: (id: string) => Listing | undefined;
  getOwnerContactForEdit: (listingId: string) => ListingContact | null;
  getUnlockedContact: (listingId: string) => ListingContact | null;
  getRemainingUnlocksToday: () => number;
  unlockContact: (listingId: string) => UnlockResult;
  createListing: (input: CreateListingInput) => { ok: true; listing: Listing } | { ok: false; error: string };
  updateListing: (
    listingId: string,
    input: CreateListingInput
  ) => { ok: true; listing: Listing } | { ok: false; error: string };
  markAsRented: (listingId: string) => void;
  relistListing: (listingId: string) => void;
  renewListing: (listingId: string) => void;
  deleteListing: (listingId: string) => void;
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

export function RRentProvider({ children }: { children: React.ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [listings, setListings] = useState<Listing[]>(INITIAL_LISTINGS);
  const [contacts, setContacts] = useState<Record<string, ListingContact>>(INITIAL_CONTACTS);
  const [unlockLogs, setUnlockLogs] = useState<UnlockLog[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginPromptMessage, setLoginPromptMessage] = useState<string | null>(null);
  const [pendingAfterLogin, setPendingAfterLogin] = useState<(() => void) | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedState;
        if (Array.isArray(parsed.listings) && parsed.contacts) {
          setListings(normalizeExpiredListings(parsed.listings));
          setContacts(parsed.contacts);
          setUnlockLogs(Array.isArray(parsed.unlockLogs) ? parsed.unlockLogs : []);
          setCurrentUserId(parsed.currentUserId ?? null);
        }
      }
    } catch {
      // Fallback to initial mock state
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      const state: PersistedState = {
        listings,
        contacts,
        unlockLogs,
        currentUserId,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, listings, contacts, unlockLogs, currentUserId]);

  const currentUser = useMemo(
    () => DEMO_USERS.find((u) => u.id === currentUserId) ?? null,
    [currentUserId]
  );

  const openLoginModal = useCallback((promptMessage?: string, onSuccess?: () => void) => {
    setLoginPromptMessage(promptMessage ?? null);
    setPendingAfterLogin(() => onSuccess ?? null);
    setLoginModalOpen(true);
  }, []);

  const closeLoginModal = useCallback(() => {
    setLoginModalOpen(false);
    setLoginPromptMessage(null);
    setPendingAfterLogin(null);
  }, []);

  const loginAs = useCallback(
    (userId: string) => {
      setCurrentUserId(userId);
      setLoginModalOpen(false);
      setLoginPromptMessage(null);
      const cb = pendingAfterLogin;
      setPendingAfterLogin(null);
      if (cb) {
        // Defer callback so state updates flush first
        setTimeout(() => cb(), 0);
      }
    },
    [pendingAfterLogin]
  );

  const logout = useCallback(() => {
    setCurrentUserId(null);
  }, []);

  const getListingById = useCallback(
    (id: string) => listings.find((item) => item.id === id),
    [listings]
  );

  const getOwnerContactForEdit = useCallback(
    (listingId: string): ListingContact | null => {
      if (!currentUser) return null;
      const listing = listings.find((item) => item.id === listingId);
      if (!listing || listing.userId !== currentUser.id) return null;
      return contacts[listingId] ?? null;
    },
    [currentUser, listings, contacts]
  );

  const getRemainingUnlocksToday = useCallback((): number => {
    if (!currentUser) return DAILY_CONTACT_UNLOCK_LIMIT;
    const today = getTodayDateString();
    const todayCount = unlockLogs.filter(
      (log) => log.viewerId === currentUser.id && log.unlockDate === today
    ).length;
    return Math.max(0, DAILY_CONTACT_UNLOCK_LIMIT - todayCount);
  }, [currentUser, unlockLogs]);

  const getUnlockedContact = useCallback(
    (listingId: string): ListingContact | null => {
      if (!currentUser) return null;
      const listing = listings.find((item) => item.id === listingId);
      if (!listing) return null;

      // 房主本人总是可以看到自己的联系方式
      if (listing.userId === currentUser.id) {
        return contacts[listingId] ?? null;
      }

      // 非在租或已过期，彻底隐藏联系方式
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
    (listingId: string): UnlockResult => {
      if (!currentUser) {
        return {
          ok: false,
          reason: "LOGIN_REQUIRED",
          message: "为保护同学隐私与防中介扒号，请先一键登录 Google 账号后查看联系方式。",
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

      const isExpired = new Date(listing.expiresAt).getTime() <= Date.now();
      if (listing.userId !== currentUser.id && (listing.status !== "active" || isExpired)) {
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

      // 房主看自己的不计次数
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

      const newLog: UnlockLog = {
        viewerId: currentUser.id,
        listingId,
        unlockDate: today,
        createdAt: new Date().toISOString(),
      };
      setUnlockLogs((prev) => [...prev, newLog]);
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
        remainingToday: Math.max(0, DAILY_CONTACT_UNLOCK_LIMIT - (todayCount + 1)),
        alreadyUnlocked: false,
      };
    },
    [currentUser, listings, contacts, unlockLogs, getRemainingUnlocksToday]
  );

  const validateCreateInput = (input: CreateListingInput): string | null => {
    if (!input.condoName.trim()) return "请填写公寓名称";
    if (!input.title.trim()) return "请填写房源标题";
    if (!input.monthlyRentRm || input.monthlyRentRm < 100 || input.monthlyRentRm > 20000) {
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
    (input: CreateListingInput) => {
      if (!currentUser) {
        return { ok: false as const, error: "请先登录后再发布房源" };
      }
      const err = validateCreateInput(input);
      if (err) return { ok: false as const, error: err };

      const id = `lst-${Date.now().toString(36)}`;
      const nowIso = new Date().toISOString();
      const expiresAt = new Date(
        Date.now() + LISTING_EXPIRE_DAYS * 86400_000
      ).toISOString();

      const imageUrls =
        input.imageUrls.length > 0
          ? input.imageUrls
          : ["/images/rooms/medium-room.jpg"];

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
    [currentUser]
  );

  const updateListing = useCallback(
    (listingId: string, input: CreateListingInput) => {
      if (!currentUser) {
        return { ok: false as const, error: "请先登录" };
      }
      const existing = listings.find((l) => l.id === listingId);
      if (!existing || existing.userId !== currentUser.id) {
        return { ok: false as const, error: "无权编辑该房源" };
      }
      const err = validateCreateInput(input);
      if (err) return { ok: false as const, error: err };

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
        imageUrls:
          input.imageUrls.length > 0 ? input.imageUrls : existing.imageUrls,
        availableChannels: {
          wechat: Boolean(input.wechatId.trim()),
          whatsapp: Boolean(input.whatsappNumber.trim()),
          xiaohongshu: Boolean(input.xiaohongshuId.trim()),
        },
        updatedAt: new Date().toISOString(),
      };

      const updatedContact: ListingContact = {
        listingId,
        wechatId: input.wechatId.trim() || undefined,
        whatsappNumber: input.whatsappNumber.trim() || undefined,
        xiaohongshuId: input.xiaohongshuId.trim() || undefined,
      };

      setListings((prev) =>
        prev.map((item) => (item.id === listingId ? updated : item))
      );
      setContacts((prev) => ({ ...prev, [listingId]: updatedContact }));
      return { ok: true as const, listing: updated };
    },
    [currentUser, listings]
  );

  const markAsRented = useCallback(
    (listingId: string) => {
      if (!currentUser) return;
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId && item.userId === currentUser.id
            ? { ...item, status: "rented", updatedAt: new Date().toISOString() }
            : item
        )
      );
    },
    [currentUser]
  );

  const relistListing = useCallback(
    (listingId: string) => {
      if (!currentUser) return;
      const nextExpiry = new Date(
        Date.now() + LISTING_EXPIRE_DAYS * 86400_000
      ).toISOString();
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId && item.userId === currentUser.id
            ? {
                ...item,
                status: "active",
                expiresAt: nextExpiry,
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );
    },
    [currentUser]
  );

  const renewListing = useCallback(
    (listingId: string) => {
      if (!currentUser) return;
      const nextExpiry = new Date(
        Date.now() + LISTING_EXPIRE_DAYS * 86400_000
      ).toISOString();
      setListings((prev) =>
        prev.map((item) =>
          item.id === listingId && item.userId === currentUser.id
            ? {
                ...item,
                status: "active",
                expiresAt: nextExpiry,
                updatedAt: new Date().toISOString(),
              }
            : item
        )
      );
    },
    [currentUser]
  );

  const deleteListing = useCallback(
    (listingId: string) => {
      if (!currentUser) return;
      const target = listings.find((item) => item.id === listingId);
      if (!target || target.userId !== currentUser.id) return;
      setListings((prev) => prev.filter((item) => item.id !== listingId));
      setContacts((prev) => {
        const copy = { ...prev };
        delete copy[listingId];
        return copy;
      });
    },
    [currentUser, listings]
  );

  const resetDemoData = useCallback(() => {
    setListings(INITIAL_LISTINGS);
    setContacts(INITIAL_CONTACTS);
    setUnlockLogs([]);
    setCurrentUserId(null);
    window.localStorage.removeItem(STORAGE_KEY);
  }, []);

  const value: RRentContextValue = {
    hydrated,
    currentUser,
    demoUsers: DEMO_USERS,
    listings,
    loginModalOpen,
    loginPromptMessage,
    openLoginModal,
    closeLoginModal,
    loginAs,
    logout,
    getListingById,
    getOwnerContactForEdit,
    getUnlockedContact,
    getRemainingUnlocksToday,
    unlockContact,
    createListing,
    updateListing,
    markAsRented,
    relistListing,
    renewListing,
    deleteListing,
    resetDemoData,
  };

  return <RRentContext.Provider value={value}>{children}</RRentContext.Provider>;
}

export function useRRent() {
  const ctx = useContext(RRentContext);
  if (!ctx) throw new Error("useRRent must be used inside RRentProvider");
  return ctx;
}
