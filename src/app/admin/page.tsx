"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ShieldAlert,
  ShieldCheck,
  RefreshCw,
  Download,
  ExternalLink,
  CheckCircle2,
  Trash2,
  Mail,
  MailOpen,
  Building2,
  MessageSquare,
  Search,
  Sparkles,
  Copy,
  Check,
  Eye,
  Lock,
} from "lucide-react";
import { useRRent } from "@/context/RRentContext";
import {
  ADMIN_EMAIL,
  FEEDBACK_CATEGORY_LABELS,
  LISTING_EXPIRE_DAYS,
  ROOM_TYPE_SHORT,
  SCHOOL_AREAS,
  SCHOOL_AREA_KEYS,
  formatShortDate,
  getRemainingExpiryDays,
} from "@/lib/constants";
import type { ListingStatus, SchoolArea } from "@/lib/types";

type AdminTab = "listings" | "feedback";

function escapeCsvCell(value: string | number | undefined | null): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function AdminDashboardPage() {
  const {
    currentUser,
    isAdmin,
    listings,
    feedbackMessages,
    loadingListings,
    loadingFeedback,
    openLoginModal,
    refreshListings,
    refreshFeedback,
    getAdminContact,
    markAsRented,
    relistListing,
    renewListing,
    deleteListing,
    toggleFeedbackRead,
    deleteFeedback,
  } = useRRent();

  const [tab, setTab] = useState<AdminTab>("listings");
  const [areaFilter, setAreaFilter] = useState<"all" | SchoolArea>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | ListingStatus>("all");
  const [keyword, setKeyword] = useState("");
  const [onlyUnread, setOnlyUnread] = useState(false);
  const [confirmDeleteListingId, setConfirmDeleteListingId] = useState<string | null>(null);
  const [confirmDeleteFeedbackId, setConfirmDeleteFeedbackId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore
    }
  };

  const handleRefreshAll = async () => {
    setRefreshing(true);
    await Promise.all([refreshListings(), refreshFeedback()]);
    setRefreshing(false);
    showToast("数据已同步刷新");
  };

  const stats = useMemo(() => {
    const now = Date.now();
    const active = listings.filter(
      (l) => l.status === "active" && new Date(l.expiresAt).getTime() > now
    ).length;
    const rented = listings.filter((l) => l.status === "rented").length;
    const expired = listings.length - active - rented;
    const totalUnlocks = listings.reduce((s, l) => s + l.unlockCount, 0);
    const unreadFeedback = feedbackMessages.filter((m) => !m.isRead).length;
    const bySchool: Record<SchoolArea, number> = {
      um: 0,
      sunway: 0,
      upm: 0,
      ukm: 0,
    };
    for (const l of listings) {
      if (l.schoolArea in bySchool) {
        bySchool[l.schoolArea] += 1;
      }
    }
    return {
      total: listings.length,
      active,
      rented,
      expired,
      totalUnlocks,
      unreadFeedback,
      totalFeedback: feedbackMessages.length,
      bySchool,
    };
  }, [listings, feedbackMessages]);

  const filteredListings = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return listings.filter((item) => {
      if (areaFilter !== "all" && item.schoolArea !== areaFilter) return false;
      if (statusFilter !== "all" && item.status !== statusFilter) return false;
      if (kw) {
        const contact = getAdminContact(item.id);
        const hay = `${item.title} ${item.condoName} ${item.authorName} ${contact?.wechatId ?? ""} ${contact?.whatsappNumber ?? ""} ${contact?.xiaohongshuId ?? ""}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });
  }, [listings, areaFilter, statusFilter, keyword, getAdminContact]);

  const filteredFeedback = useMemo(() => {
    if (!onlyUnread) return feedbackMessages;
    return feedbackMessages.filter((m) => !m.isRead);
  }, [feedbackMessages, onlyUnread]);

  const handleExportCsv = () => {
    const headers = [
      "房源ID",
      "状态",
      "学校片区",
      "公寓名称",
      "标题",
      "房型",
      "月租(RM)",
      "起租日期",
      "退租日期",
      "发布人",
      "查看联系人数",
      "微信",
      "WhatsApp",
      "小红书",
      "发布时间",
    ];
    const rows = listings.map((l) => {
      const c = getAdminContact(l.id);
      return [
        l.id,
        l.status,
        SCHOOL_AREAS[l.schoolArea]?.label ?? l.schoolArea,
        l.condoName,
        l.title,
        ROOM_TYPE_SHORT[l.roomType],
        l.monthlyRentRm,
        l.startDate,
        l.endDate,
        l.authorName,
        l.unlockCount,
        c?.wechatId ?? "",
        c?.whatsappNumber ?? "",
        c?.xiaohongshuId ?? "",
        l.createdAt,
      ]
        .map(escapeCsvCell)
        .join(",");
    });

    // UTF-8 BOM 确保 Excel 直接打开中文不乱码
    const csv = `\uFEFF${headers.join(",")}\n${rows.join("\n")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rrent-listings-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("已导出全站房源 CSV（支持 Excel 直接打开）");
  };

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-3xl border border-[#eae7e1] bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-[#0f766e]">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-zinc-900">
            RRent 管理员后台
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            仅限站长管理员账号登录后访问。请使用管理员 Google 账号登录。
          </p>
          <button
            type="button"
            onClick={() => openLoginModal("请使用管理员 Google 账号登录后台。")}
            className="mt-6 rounded-2xl bg-[#0f766e] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#115e59]"
          >
            管理员 Google 登录
          </button>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16">
        <div className="rounded-3xl border border-rose-200 bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-zinc-900">无权访问管理后台</h1>
          <p className="mt-2 text-sm text-zinc-600">
            当前登录账号（{currentUser.email}）不是管理员账号。此页面仅对站长开放。
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-2xl bg-zinc-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            返回找房大厅
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 pb-24 sm:px-6 sm:py-8 md:pb-12">
      {toast && (
        <div className="fixed right-4 top-20 z-50 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 border border-teal-200/70">
            <ShieldCheck className="h-3.5 w-3.5" />
            管理员身份已核验（{ADMIN_EMAIL}）
          </div>
          <h1 className="mt-2 text-2xl font-bold text-zinc-900">
            RRent 站长管理后台
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefreshAll()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#eae7e1] bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            刷新数据
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f766e] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#115e59]"
          >
            <Download className="h-3.5 w-3.5" />
            导出房源 CSV
          </button>

          <a
            href="https://vercel.com/wang-ray/rrent/analytics"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#eae7e1] bg-white px-3.5 py-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Vercel 流量看板
          </a>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-[#eae7e1] bg-white p-4">
          <p className="text-xs text-zinc-500">全站总房源</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-[#eae7e1] bg-white p-4">
          <p className="text-xs text-zinc-500">在租展示中</p>
          <p className="mt-1 text-2xl font-bold text-[#0f766e]">{stats.active}</p>
        </div>
        <div className="rounded-2xl border border-[#eae7e1] bg-white p-4">
          <p className="text-xs text-zinc-500">已转出 / 过期</p>
          <p className="mt-1 text-2xl font-bold text-zinc-700">
            {stats.rented + stats.expired}
          </p>
        </div>
        <div className="rounded-2xl border border-[#eae7e1] bg-white p-4">
          <p className="text-xs text-zinc-500">累计联系解锁</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900">
            {stats.totalUnlocks}
          </p>
        </div>
        <div className="col-span-2 rounded-2xl border border-[#eae7e1] bg-white p-4 sm:col-span-1">
          <p className="text-xs text-zinc-500">作者留言（未读/全部）</p>
          <p className="mt-1 text-2xl font-bold text-rose-600">
            {stats.unreadFeedback}
            <span className="text-sm font-normal text-zinc-400">
              {" "}
              / {stats.totalFeedback}
            </span>
          </p>
        </div>
      </div>

      {/* School Distribution Strip */}
      <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-[#eae7e1] bg-white px-4 py-3 text-xs text-zinc-600">
        <span className="font-semibold text-zinc-800">各校房源分布：</span>
        {SCHOOL_AREA_KEYS.map((key) => (
          <span
            key={key}
            className="rounded-lg bg-[#fafaf8] px-2.5 py-1 border border-[#eae7e1]"
          >
            {SCHOOL_AREAS[key].label}：
            <strong className="text-zinc-900">{stats.bySchool[key]}</strong>
          </span>
        ))}
      </div>

      {/* Tabs */}
      <div className="mt-6 flex items-center gap-2 border-b border-[#eae7e1] pb-3">
        <button
          type="button"
          onClick={() => setTab("listings")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "listings"
              ? "bg-[#0f766e] text-white"
              : "bg-white text-zinc-600 border border-[#eae7e1] hover:bg-zinc-50"
          }`}
        >
          <Building2 className="h-4 w-4" />
          全站房源管理 ({stats.total})
        </button>

        <button
          type="button"
          onClick={() => setTab("feedback")}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
            tab === "feedback"
              ? "bg-[#0f766e] text-white"
              : "bg-white text-zinc-600 border border-[#eae7e1] hover:bg-zinc-50"
          }`}
        >
          <MessageSquare className="h-4 w-4" />
          联系作者留言箱
          {stats.unreadFeedback > 0 && (
            <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
              {stats.unreadFeedback}
            </span>
          )}
        </button>
      </div>

      {/* Tab 1: All Listings Management */}
      {tab === "listings" ? (
        <div className="mt-5 space-y-4">
          <div className="flex flex-col gap-2.5 rounded-2xl border border-[#eae7e1] bg-white p-3.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="搜公寓、标题、发布人、微信号或 WhatsApp..."
                className="w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] py-2 pl-9 pr-3 text-xs text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={areaFilter}
                onChange={(e) =>
                  setAreaFilter(e.target.value as "all" | SchoolArea)
                }
                className="rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2 text-xs font-medium text-zinc-700"
              >
                <option value="all">全部学校</option>
                {SCHOOL_AREA_KEYS.map((k) => (
                  <option key={k} value={k}>
                    {SCHOOL_AREAS[k].label}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as "all" | ListingStatus)
                }
                className="rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2 text-xs font-medium text-zinc-700"
              >
                <option value="all">全部状态</option>
                <option value="active">在租中</option>
                <option value="rented">已转出</option>
                <option value="expired">已过期</option>
              </select>
            </div>
          </div>

          {loadingListings ? (
            <div className="rounded-2xl border border-[#eae7e1] bg-white p-10 text-center text-sm text-zinc-500">
              正在加载全站房源...
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d9d5cc] bg-white p-10 text-center text-sm text-zinc-500">
              暂无符合条件的房源记录。
            </div>
          ) : (
            <div className="space-y-3">
              {filteredListings.map((item) => {
                const contact = getAdminContact(item.id);
                const remainDays = getRemainingExpiryDays(item.expiresAt);
                const isRented = item.status === "rented";
                const isExpired = item.status === "expired" || remainDays === 0;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-[#eae7e1] bg-white p-4 shadow-2xs"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                      <Link
                        href={`/listings/${item.id}`}
                        className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-zinc-100 sm:w-36"
                      >
                        <img
                          src={
                            item.imageUrls[0] || "/images/rooms/medium-room.jpg"
                          }
                          alt={item.title}
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute left-1.5 top-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                          {SCHOOL_AREAS[item.schoolArea]?.label ??
                            item.schoolArea}
                        </span>
                      </Link>

                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {isRented ? (
                              <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[11px] font-semibold text-zinc-700">
                                已转出
                              </span>
                            ) : isExpired ? (
                              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                                已过期
                              </span>
                            ) : (
                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                                在租 · 剩 {remainDays} 天
                              </span>
                            )}
                            <span className="text-xs font-semibold text-zinc-900">
                              RM {item.monthlyRentRm}/月
                            </span>
                            <span className="text-xs text-zinc-500">
                              {item.condoName} · {ROOM_TYPE_SHORT[item.roomType]}
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700">
                            <Eye className="h-3.5 w-3.5" />
                            {item.unlockCount} 次联系解锁
                          </span>
                        </div>

                        <Link
                          href={`/listings/${item.id}`}
                          className="mt-1.5 block truncate text-sm font-bold text-zinc-900 hover:text-[#0f766e]"
                        >
                          {item.title}
                        </Link>

                        <p className="mt-1 text-xs text-zinc-500">
                          发布人：{item.authorName} · 租期：
                          {formatShortDate(item.startDate)} 至{" "}
                          {formatShortDate(item.endDate)}
                        </p>

                        {/* Admin-only visible contacts */}
                        {contact && (
                          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-[#fafaf8] px-3 py-2 text-xs text-zinc-700 border border-[#eae7e1]">
                            <span className="font-semibold text-zinc-500">
                              联系方式：
                            </span>
                            {contact.wechatId && (
                              <span>微信 {contact.wechatId}</span>
                            )}
                            {contact.whatsappNumber && (
                              <span>WhatsApp {contact.whatsappNumber}</span>
                            )}
                            {contact.xiaohongshuId && (
                              <span>小红书 {contact.xiaohongshuId}</span>
                            )}
                          </div>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {!isRented && !isExpired ? (
                            <>
                              <button
                                type="button"
                                onClick={async () => {
                                  await markAsRented(item.id);
                                  showToast("已下架并标记为已转出");
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-zinc-800"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                下架/标已转出
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await renewListing(item.id);
                                  showToast(`已续期 ${LISTING_EXPIRE_DAYS} 天`);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-medium text-teal-800 hover:bg-teal-100"
                              >
                                <Sparkles className="h-3.5 w-3.5" />
                                续期 +30天
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                await relistListing(item.id);
                                showToast("已重新上架");
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#0f766e] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#115e59]"
                            >
                              重新上架
                            </button>
                          )}

                          <Link
                            href={`/listings/${item.id}`}
                            className="rounded-lg border border-[#eae7e1] bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                          >
                            查看前台页
                          </Link>

                          {confirmDeleteListingId === item.id ? (
                            <div className="ml-auto flex items-center gap-1.5">
                              <span className="text-xs text-rose-600">
                                彻底删除？
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteListing(item.id);
                                  setConfirmDeleteListingId(null);
                                  showToast("已彻底删除该房源");
                                }}
                                className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                              >
                                确认
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteListingId(null)}
                                className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs text-zinc-600"
                              >
                                取消
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteListingId(item.id)}
                              className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              删除
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Tab 2: Author Feedback Inbox */
        <div className="mt-5 space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-zinc-500">
              来自「联系作者」页面的所有用户留言（共 {feedbackMessages.length} 条，未读{" "}
              {stats.unreadFeedback} 条）
            </p>
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-zinc-700">
              <input
                type="checkbox"
                checked={onlyUnread}
                onChange={(e) => setOnlyUnread(e.target.checked)}
                className="rounded border-zinc-300 text-[#0f766e] focus:ring-[#0f766e]"
              />
              只看未读
            </label>
          </div>

          {loadingFeedback ? (
            <div className="rounded-2xl border border-[#eae7e1] bg-white p-10 text-center text-sm text-zinc-500">
              正在加载留言...
            </div>
          ) : filteredFeedback.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#d9d5cc] bg-white p-12 text-center">
              <MessageSquare className="mx-auto h-8 w-8 text-zinc-300" />
              <p className="mt-3 text-sm font-medium text-zinc-700">
                {onlyUnread ? "太棒了，所有留言都已处理完毕！" : "还没有收到新的留言"}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFeedback.map((msg) => (
                <div
                  key={msg.id}
                  className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                    msg.isRead
                      ? "border-[#eae7e1] bg-white"
                      : "border-teal-300/80 bg-teal-50/30"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {!msg.isRead && (
                        <span className="h-2 w-2 rounded-full bg-rose-500" />
                      )}
                      <span className="rounded-lg bg-zinc-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                        {FEEDBACK_CATEGORY_LABELS[msg.category] ?? msg.category}
                      </span>
                      <span className="text-xs font-bold text-zinc-900">
                        {msg.senderName || "匿名同学"}
                      </span>
                      {msg.senderContact && (
                        <button
                          type="button"
                          onClick={() => handleCopy(msg.id, msg.senderContact!)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#eae7e1] bg-white px-2 py-0.5 text-[11px] text-zinc-600 hover:bg-zinc-50"
                        >
                          {copiedId === msg.id ? (
                            <>
                              <Check className="h-3 w-3 text-emerald-600" />
                              已复制
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3 text-zinc-400" />
                              {msg.senderContact}
                            </>
                          )}
                        </button>
                      )}
                    </div>
                    <span className="text-[11px] text-zinc-400">
                      {new Date(msg.createdAt).toLocaleString("zh-CN")}
                    </span>
                  </div>

                  <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-zinc-800">
                    {msg.content}
                  </p>

                  <div className="mt-4 flex items-center gap-2 border-t border-zinc-100 pt-3">
                    <button
                      type="button"
                      onClick={async () => {
                        await toggleFeedbackRead(msg.id, !msg.isRead);
                        showToast(msg.isRead ? "已标为未读" : "已标记为已读");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#eae7e1] bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                    >
                      {msg.isRead ? (
                        <>
                          <Mail className="h-3.5 w-3.5" />
                          标为未读
                        </>
                      ) : (
                        <>
                          <MailOpen className="h-3.5 w-3.5 text-[#0f766e]" />
                          标记已读
                        </>
                      )}
                    </button>

                    {confirmDeleteFeedbackId === msg.id ? (
                      <div className="ml-auto flex items-center gap-1.5">
                        <span className="text-xs text-rose-600">删除留言？</span>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteFeedback(msg.id);
                            setConfirmDeleteFeedbackId(null);
                            showToast("留言已删除");
                          }}
                          className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          确认
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteFeedbackId(null)}
                          className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs text-zinc-600"
                        >
                          取消
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteFeedbackId(msg.id)}
                        className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        删除
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
