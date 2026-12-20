"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  CheckCircle2,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
  Lock,
  Sparkles,
  Calendar,
  MapPin,
} from "lucide-react";
import { useRRent } from "@/context/RRentContext";
import {
  LISTING_EXPIRE_DAYS,
  ROOM_TYPE_SHORT,
  SCHOOL_AREAS,
  formatLeaseDuration,
  formatShortDate,
  getRemainingExpiryDays,
} from "@/lib/constants";

export default function MyListingsPage() {
  const {
    currentUser,
    listings,
    openLoginModal,
    markAsRented,
    relistListing,
    renewListing,
    deleteListing,
  } = useRRent();

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const myListings = useMemo(() => {
    if (!currentUser) return [];
    return listings
      .filter((item) => item.userId === currentUser.id)
      .sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
  }, [currentUser, listings]);

  const stats = useMemo(() => {
    const active = myListings.filter((l) => l.status === "active").length;
    const rented = myListings.filter((l) => l.status === "rented").length;
    const totalUnlocks = myListings.reduce((sum, l) => sum + l.unlockCount, 0);
    return { active, rented, totalUnlocks };
  }, [myListings]);

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-[#eae7e1] bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-[#0f766e]">
            <Lock className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-zinc-900">
            登录管理你的转租房源
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            查看你发布的房源曝光与意向联系人数，一键标记「已转出」自动隐藏联系方式，或 30 天擦亮续期。
          </p>
          <button
            type="button"
            onClick={() => openLoginModal("登录后即可管理你的转租房源。")}
            className="mt-6 rounded-2xl bg-[#0f766e] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#115e59]"
          >
            Google 一键登录
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 pb-24 sm:px-6 sm:py-8 md:pb-12">
      {/* Toast */}
      {toast && (
        <div className="fixed right-4 top-20 z-50 rounded-xl bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-zinc-900">我的转租房源</h1>
          <p className="mt-1 text-sm text-zinc-500">
            当前账号：{currentUser.name}（{currentUser.email}）
          </p>
        </div>
        <Link
          href="/post"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0f766e] px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#115e59]"
        >
          <Plus className="h-4 w-4" />
          发布新房源
        </Link>
      </div>

      {/* Stats */}
      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-[#eae7e1] bg-white p-4">
          <p className="text-xs text-zinc-500">在租展示中</p>
          <p className="mt-1 text-2xl font-bold text-[#0f766e]">{stats.active}</p>
        </div>
        <div className="rounded-2xl border border-[#eae7e1] bg-white p-4">
          <p className="text-xs text-zinc-500">已转出归档</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900">{stats.rented}</p>
        </div>
        <div className="rounded-2xl border border-[#eae7e1] bg-white p-4">
          <p className="text-xs text-zinc-500">累计被联系解锁</p>
          <p className="mt-1 text-2xl font-bold text-zinc-900">
            {stats.totalUnlocks}
          </p>
        </div>
      </div>

      {/* Listings */}
      <div className="mt-6 space-y-4">
        {myListings.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[#d9d5cc] bg-white px-6 py-14 text-center">
            <p className="text-base font-semibold text-zinc-900">
              你还没有发布过转租房源
            </p>
            <p className="mt-1 text-sm text-zinc-500">
              1 分钟上传房间照片、租期和微信号，马上让 UM / Sunway / UPM / UKM 附近同学看到。
            </p>
            <Link
              href="/post"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#0f766e] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#115e59]"
            >
              <Plus className="h-4 w-4" />
              发布第一套房源
            </Link>
          </div>
        ) : (
          myListings.map((item) => {
            const area = SCHOOL_AREAS[item.schoolArea];
            const remainDays = getRemainingExpiryDays(item.expiresAt);
            const isRented = item.status === "rented";
            const isExpired = item.status === "expired" || remainDays === 0;

            return (
              <div
                key={item.id}
                className={`overflow-hidden rounded-3xl border bg-white p-4 sm:p-5 transition-all ${
                  isRented
                    ? "border-zinc-200 bg-zinc-50/70"
                    : "border-[#eae7e1]"
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row">
                  {/* Thumb */}
                  <Link
                    href={`/listings/${item.id}`}
                    className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-2xl bg-zinc-100 sm:w-48"
                  >
                    <img
                      src={item.imageUrls[0] || "/images/rooms/medium-room.jpg"}
                      alt={item.title}
                      className={`h-full w-full object-cover ${
                        isRented ? "grayscale opacity-70" : ""
                      }`}
                    />
                    <span className="absolute left-2 top-2 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
                      {area.label}
                    </span>
                  </Link>

                  {/* Info */}
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {isRented ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-zinc-200 px-2.5 py-0.5 text-xs font-semibold text-zinc-700">
                              <Lock className="h-3 w-3" />
                              已转出（联系方式已隐藏）
                            </span>
                          ) : isExpired ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                              已过期下架
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 border border-emerald-200">
                              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                              在租中 · 剩 {remainDays} 天自动下架
                            </span>
                          )}
                        </div>

                        <span className="text-base font-bold text-zinc-900">
                          RM {item.monthlyRentRm.toLocaleString()}
                          <span className="text-xs font-normal text-zinc-500">
                            /月
                          </span>
                        </span>
                      </div>

                      <Link
                        href={`/listings/${item.id}`}
                        className="mt-2 block text-base font-bold text-zinc-900 hover:text-[#0f766e]"
                      >
                        {item.title}
                      </Link>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-600">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-zinc-400" />
                          {item.condoName} · {ROOM_TYPE_SHORT[item.roomType]}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                          {formatShortDate(item.startDate)} -{" "}
                          {formatShortDate(item.endDate)}（
                          {formatLeaseDuration(item.startDate, item.endDate)}）
                        </span>
                        <span className="inline-flex items-center gap-1 text-teal-700 font-medium">
                          <Eye className="h-3.5 w-3.5" />
                          {item.unlockCount} 人已查看联系
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-zinc-100 pt-3">
                      {!isRented && !isExpired ? (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              await markAsRented(item.id);
                              showToast("已标记为「已转出」，联系方式已自动隐藏");
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            标记已转出
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              await renewListing(item.id);
                              showToast(`擦亮成功！已续期 ${LISTING_EXPIRE_DAYS} 天并置顶`);
                            }}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            擦亮续期 (+{LISTING_EXPIRE_DAYS}天)
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={async () => {
                            await relistListing(item.id);
                            showToast("已重新上架并在首页恢复展示");
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f766e] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#115e59]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          重新上架
                        </button>
                      )}

                      <Link
                        href={`/post?edit=${item.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#eae7e1] bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        编辑
                      </Link>

                      {confirmDeleteId === item.id ? (
                        <div className="ml-auto flex items-center gap-1.5">
                          <span className="text-xs text-rose-600">确认删除？</span>
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteListing(item.id);
                              setConfirmDeleteId(null);
                              showToast("房源已删除");
                            }}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                          >
                            确认
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-lg bg-zinc-100 px-2.5 py-1 text-xs text-zinc-600 hover:bg-zinc-200"
                          >
                            取消
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="ml-auto inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-medium text-zinc-400 hover:bg-rose-50 hover:text-rose-600"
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
          })
        )}
      </div>
    </div>
  );
}
