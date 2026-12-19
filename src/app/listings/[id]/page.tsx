"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  ShieldCheck,
  Wallet,
  Zap,
  Check,
  Copy,
  Lock,
  ExternalLink,
  Share2,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  Users,
  X,
  MessageCircle,
  BookOpen,
  Loader2,
} from "lucide-react";
import { useRRent } from "@/context/RRentContext";
import {
  DAILY_CONTACT_UNLOCK_LIMIT,
  DEPOSIT_TYPE_LABELS,
  GENDER_PREF_LABELS,
  LANDLORD_CONSENT_LABELS,
  ROOM_TYPE_LABELS,
  SCHOOL_AREAS,
  UTILITY_TYPE_LABELS,
  buildWhatsAppUrl,
  formatLeaseDuration,
  formatRelativeTime,
  formatShortDate,
  getDaysBetween,
  getRemainingExpiryDays,
} from "@/lib/constants";

export default function ListingDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const {
    currentUser,
    getListingById,
    getUnlockedContact,
    getRemainingUnlocksToday,
    unlockContact,
    openLoginModal,
  } = useRRent();

  const listing = getListingById(id);

  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [unlocking, setUnlocking] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [pendingUnlockAfterLogin, setPendingUnlockAfterLogin] = useState(false);

  useEffect(() => {
    if (pendingUnlockAfterLogin && currentUser && listing) {
      setPendingUnlockAfterLogin(false);
      setUnlocking(true);
      void unlockContact(listing.id).then((res) => {
        setUnlocking(false);
        if (!res.ok) {
          setUnlockError(res.message);
        }
      });
    }
  }, [pendingUnlockAfterLogin, currentUser, listing, unlockContact]);

  if (!listing) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-zinc-900">未找到该房源</h1>
        <p className="mt-2 text-sm text-zinc-500">
          该转租帖子可能已被房主删除，或链接有误。
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#0f766e] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#115e59]"
        >
          <ArrowLeft className="h-4 w-4" />
          返回找房大厅
        </Link>
      </div>
    );
  }

  const area = SCHOOL_AREAS[listing.schoolArea];
  const isOwner = currentUser?.id === listing.userId;
  const isExpired = new Date(listing.expiresAt).getTime() <= Date.now();
  const isUnavailable = listing.status !== "active" || isExpired;
  const unlockedContact = getUnlockedContact(listing.id);
  const remainingToday = getRemainingUnlocksToday();
  const totalDays = getDaysBetween(listing.startDate, listing.endDate);
  const durationLabel = formatLeaseDuration(listing.startDate, listing.endDate);

  const photos =
    listing.imageUrls.length > 0
      ? listing.imageUrls
      : ["/images/rooms/medium-room.jpg"];

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Fallback
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    await handleCopy("share", url);
  };

  const handleUnlockClick = async () => {
    setUnlockError(null);
    if (!currentUser) {
      setPendingUnlockAfterLogin(true);
      openLoginModal(
        `登录后将自动解锁「${listing.condoName}」转租人的微信 / WhatsApp / 小红书（每人每天限看 ${DAILY_CONTACT_UNLOCK_LIMIT} 套防中介）。`
      );
      return;
    }

    setUnlocking(true);
    const res = await unlockContact(listing.id);
    setUnlocking(false);
    if (!res.ok) {
      setUnlockError(res.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-5 pb-28 sm:px-6 sm:py-8 md:pb-12">
      {/* Top breadcrumb & share */}
      <div className="mb-4 flex items-center justify-between">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          返回找房大厅
        </Link>

        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#eae7e1] bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
        >
          {copiedKey === "share" ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600" />
              链接已复制
            </>
          ) : (
            <>
              <Share2 className="h-3.5 w-3.5" />
              分享房源
            </>
          )}
        </button>
      </div>

      {/* Status warning if rented/expired */}
      {isUnavailable && (
        <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
          <span>
            {listing.status === "rented"
              ? "该房源已由转租人标记为「已转出」，系统已自动隐藏联系方式以保护隐私。"
              : "该房源已超过 30 天未擦亮并自动下架，联系方式已自动隐藏。"}
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Main Column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Photo Gallery */}
          <div className="overflow-hidden rounded-3xl border border-[#eae7e1] bg-white">
            <div className="relative aspect-[16/10] w-full bg-zinc-100">
              <img
                src={photos[activePhotoIndex]}
                alt={`${listing.title} - 图 ${activePhotoIndex + 1}`}
                onClick={() => setLightboxOpen(true)}
                className="h-full w-full cursor-zoom-in object-cover"
              />

              {photos.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIndex((i) =>
                        i === 0 ? photos.length - 1 : i - 1
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white backdrop-blur-xs transition-colors hover:bg-black/70"
                    aria-label="上一张"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setActivePhotoIndex((i) =>
                        i === photos.length - 1 ? 0 : i + 1
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-2 text-white backdrop-blur-xs transition-colors hover:bg-black/70"
                    aria-label="下一张"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                  <span className="absolute bottom-3 right-3 rounded-lg bg-black/65 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
                    {activePhotoIndex + 1} / {photos.length}
                  </span>
                </>
              )}
            </div>

            {photos.length > 1 && (
              <div className="flex gap-2 overflow-x-auto p-3 bg-zinc-50/70">
                {photos.map((src, idx) => (
                  <button
                    key={`${src}-${idx}`}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    className={`relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      idx === activePhotoIndex
                        ? "border-[#0f766e] opacity-100"
                        : "border-transparent opacity-65 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={src}
                      alt={`缩略图 ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Title & Key Specs */}
          <div className="rounded-3xl border border-[#eae7e1] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 border border-teal-200/70">
                {area.label}
              </span>
              <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700">
                <MapPin className="h-3.5 w-3.5 text-zinc-500" />
                {listing.condoName}
              </span>
              <span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 border border-amber-200/70">
                租期已校验 ≤ 1 年
              </span>
            </div>

            <h1 className="mt-3 text-xl font-bold leading-snug text-zinc-900 sm:text-2xl">
              {listing.title}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500">
              <span>更新于 {formatRelativeTime(listing.updatedAt)}</span>
              <span>已有 {listing.unlockCount} 位同学查看联系</span>
              {listing.status === "active" && !isExpired && (
                <span>距离自动下架还剩 {getRemainingExpiryDays(listing.expiresAt)} 天</span>
              )}
            </div>

            {/* 3-stat strip */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-[#fafaf8] p-3.5 border border-[#eae7e1]">
                <span className="text-xs text-zinc-500">月租参考</span>
                <div className="mt-1 flex items-baseline gap-1">
                  <span className="text-xs font-semibold text-[#0f766e]">RM</span>
                  <span className="text-2xl font-bold text-zinc-900">
                    {listing.monthlyRentRm.toLocaleString()}
                  </span>
                  <span className="text-xs text-zinc-500">/月</span>
                </div>
              </div>

              <div className="rounded-2xl bg-[#fafaf8] p-3.5 border border-[#eae7e1]">
                <span className="flex items-center gap-1 text-xs text-zinc-500">
                  <Calendar className="h-3.5 w-3.5" />
                  转租租期（{durationLabel}）
                </span>
                <p className="mt-1.5 text-sm font-semibold text-zinc-900">
                  {formatShortDate(listing.startDate)} 至{" "}
                  {formatShortDate(listing.endDate)}
                </p>
                <p className="text-[11px] text-zinc-500">共 {totalDays} 天</p>
              </div>

              <div className="rounded-2xl bg-[#fafaf8] p-3.5 border border-[#eae7e1]">
                <span className="flex items-center gap-1 text-xs text-zinc-500">
                  <Users className="h-3.5 w-3.5" />
                  房型与室友要求
                </span>
                <p className="mt-1.5 text-sm font-semibold text-zinc-900">
                  {ROOM_TYPE_LABELS[listing.roomType]}
                </p>
                <p className="text-[11px] text-zinc-500">
                  {GENDER_PREF_LABELS[listing.genderPref]}
                </p>
              </div>
            </div>

            {/* Anti-pitfall checklist */}
            <div className="mt-6">
              <h2 className="text-sm font-bold text-zinc-900">
                转租核心信息（防踩坑）
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200/70 bg-emerald-50/50 p-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div>
                    <p className="text-[11px] text-emerald-800/80">房东/中介态度</p>
                    <p className="text-xs font-semibold text-emerald-950">
                      {LANDLORD_CONSENT_LABELS[listing.landlordConsent]}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl border border-[#eae7e1] bg-[#fafaf8] p-3">
                  <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600" />
                  <div>
                    <p className="text-[11px] text-zinc-500">押金方式</p>
                    <p className="text-xs font-semibold text-zinc-900">
                      {DEPOSIT_TYPE_LABELS[listing.depositType]}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5 rounded-2xl border border-[#eae7e1] bg-[#fafaf8] p-3">
                  <Zap className="mt-0.5 h-4 w-4 shrink-0 text-zinc-600" />
                  <div>
                    <p className="text-[11px] text-zinc-500">水电网费用</p>
                    <p className="text-xs font-semibold text-zinc-900">
                      {UTILITY_TYPE_LABELS[listing.utilityType]}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Facility Tags */}
            {listing.tags.length > 0 && (
              <div className="mt-6">
                <h2 className="text-sm font-bold text-zinc-900">房间配套与亮点</h2>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {listing.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-1.5 text-xs font-medium text-zinc-700"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            <div className="mt-6 border-t border-zinc-100 pt-5">
              <h2 className="text-sm font-bold text-zinc-900">房源详细介绍</h2>
              <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-zinc-700">
                {listing.description}
              </p>
            </div>
          </div>
        </div>

        {/* Right Sticky Contact Sidebar (Scheme A) */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-3xl border border-[#eae7e1] bg-white p-5 shadow-xs">
            {/* Poster Info */}
            <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-600 text-base font-bold text-white">
                  {listing.authorName.slice(0, 1)}
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-zinc-900">
                      {listing.authorName}
                    </span>
                    {listing.authorSchoolTag && (
                      <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[11px] font-medium text-teal-800">
                        {listing.authorSchoolTag}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs text-zinc-500">
                    个人转租 · 无中介费
                  </p>
                </div>
              </div>
              {isOwner && (
                <Link
                  href="/my-listings"
                  className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-200"
                >
                  去管理
                </Link>
              )}
            </div>

            {/* Supported channels preview */}
            <div className="mt-4">
              <p className="text-xs font-medium text-zinc-500">
                转租人提供的联系渠道：
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {listing.availableChannels.wechat && (
                  <span className="rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 border border-emerald-200/70">
                    微信 WeChat
                  </span>
                )}
                {listing.availableChannels.whatsapp && (
                  <span className="rounded-lg bg-green-50 px-2.5 py-1 text-xs font-medium text-green-700 border border-green-200/70">
                    WhatsApp
                  </span>
                )}
                {listing.availableChannels.xiaohongshu && (
                  <span className="rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700 border border-rose-200/70">
                    小红书
                  </span>
                )}
              </div>
            </div>

            {/* Contact Unlock State Machine */}
            <div className="mt-5">
              {isUnavailable && !isOwner ? (
                <div className="rounded-2xl bg-zinc-100 p-4 text-center">
                  <Lock className="mx-auto h-5 w-5 text-zinc-400" />
                  <p className="mt-2 text-xs font-medium text-zinc-600">
                    房源已转出或过期，联系方式已自动隐藏
                  </p>
                </div>
              ) : unlockedContact ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-xl bg-teal-50 px-3 py-2 text-xs text-teal-900">
                    <span className="font-medium">
                      {isOwner ? "这是你发布的房源" : "已解锁联系方式"}
                    </span>
                    {!isOwner && (
                      <span>
                        今日剩余 {remainingToday}/{DAILY_CONTACT_UNLOCK_LIMIT} 次
                      </span>
                    )}
                  </div>

                  {unlockedContact.wechatId && (
                    <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                          <MessageCircle className="h-3.5 w-3.5" />
                          微信号
                        </p>
                        <p className="mt-0.5 truncate font-mono text-sm font-bold text-zinc-900">
                          {unlockedContact.wechatId}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy("wechat", unlockedContact.wechatId!)
                        }
                        className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                      >
                        {copiedKey === "wechat" ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            已复制
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            复制
                          </>
                        )}
                      </button>
                    </div>
                  )}

                  {unlockedContact.whatsappNumber && (
                    <div className="rounded-2xl border border-green-200 bg-green-50/40 p-3">
                      <div className="flex items-center justify-between">
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-green-700">
                            WhatsApp
                          </p>
                          <p className="mt-0.5 truncate font-mono text-sm font-bold text-zinc-900">
                            {unlockedContact.whatsappNumber}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleCopy("wa", unlockedContact.whatsappNumber!)
                          }
                          className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-lg border border-green-200 bg-white px-2.5 py-1 text-xs font-medium text-green-700 hover:bg-green-50"
                        >
                          {copiedKey === "wa" ? "已复制" : "复制"}
                        </button>
                      </div>
                      <a
                        href={buildWhatsAppUrl(
                          unlockedContact.whatsappNumber,
                          listing.condoName,
                          listing.title
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-green-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-green-700"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        一键拉起 WhatsApp（自动带入房源询问语）
                      </a>
                    </div>
                  )}

                  {unlockedContact.xiaohongshuId && (
                    <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50/40 p-3">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1 text-[11px] font-medium text-rose-700">
                          <BookOpen className="h-3.5 w-3.5" />
                          小红书号
                        </p>
                        <p className="mt-0.5 truncate text-sm font-bold text-zinc-900">
                          {unlockedContact.xiaohongshuId}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy("xhs", unlockedContact.xiaohongshuId!)
                        }
                        className="ml-2 inline-flex shrink-0 items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-rose-700"
                      >
                        {copiedKey === "xhs" ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            已复制
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            复制
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <button
                    type="button"
                    disabled={unlocking}
                    onClick={() => void handleUnlockClick()}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0f766e] px-4 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#115e59] disabled:opacity-60"
                  >
                    {unlocking ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                    {unlocking
                      ? "正在验证并获取联系方式..."
                      : currentUser
                        ? "查看联系方式"
                        : "Google 一键登录并查看联系方式"}
                  </button>

                  {unlockError && (
                    <p className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                      {unlockError}
                    </p>
                  )}

                  <div className="mt-3 flex items-start gap-2 rounded-xl bg-zinc-50 p-3 text-xs text-zinc-600">
                    <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0f766e]" />
                    <span>
                      方案 A 隐私保护：联系方式仅对登录用户可见，每人每天最多查看{" "}
                      <strong>{DAILY_CONTACT_UNLOCK_LIMIT}</strong> 套房源，防中介批量扒号。
                      {currentUser && (
                        <span className="block mt-1 text-teal-700 font-medium">
                          当前账号今日剩余额度：{remainingToday} /{" "}
                          {DAILY_CONTACT_UNLOCK_LIMIT} 次
                        </span>
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Safety Notice */}
            <div className="mt-5 border-t border-zinc-100 pt-4 text-[11px] leading-relaxed text-zinc-500">
              <strong className="text-zinc-700">安全提醒：</strong>
              请优先线下或视频看房，确认原租约与房东同意转租凭证后再交押金，切勿未看房先大额转账。
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      {!unlockedContact && !isUnavailable && (
        <div className="fixed inset-x-0 bottom-14 z-30 border-t border-[#eae7e1] bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-md items-center justify-between gap-3">
            <div>
              <div className="flex items-baseline gap-0.5">
                <span className="text-xs font-semibold text-[#0f766e]">RM</span>
                <span className="text-lg font-bold text-zinc-900">
                  {listing.monthlyRentRm.toLocaleString()}
                </span>
                <span className="text-xs text-zinc-500">/月</span>
              </div>
              <p className="text-[11px] text-zinc-500">{durationLabel}</p>
            </div>
            <button
              type="button"
              disabled={unlocking}
              onClick={() => void handleUnlockClick()}
              className="flex-1 rounded-xl bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#115e59] disabled:opacity-60"
            >
              {unlocking
                ? "获取中..."
                : currentUser
                  ? "查看联系方式"
                  : "登录查看联系方式"}
            </button>
          </div>
        </div>
      )}

      {/* Fullscreen Image Lightbox */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
            aria-label="关闭大图"
          >
            <X className="h-6 w-6" />
          </button>
          <img
            src={photos[activePhotoIndex]}
            alt="大图预览"
            className="max-h-[85vh] max-w-full rounded-xl object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
