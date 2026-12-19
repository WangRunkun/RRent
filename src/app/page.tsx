"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  Plus,
  ShieldCheck,
  Clock,
  GraduationCap,
  Sparkles,
} from "lucide-react";
import { useRRent } from "@/context/RRentContext";
import { ListingCard } from "@/components/ListingCard";
import {
  DURATION_FILTERS,
  GENDER_PREF_LABELS,
  RENT_FILTERS,
  ROOM_TYPE_SHORT,
  SCHOOL_AREAS,
  getDaysBetween,
} from "@/lib/constants";
import type { GenderPref, RoomType, SchoolArea } from "@/lib/types";

type AreaFilter = "all" | SchoolArea;
type SortOption = "latest" | "rent_asc" | "duration_asc";

export default function HomePage() {
  const { listings, loadingListings } = useRRent();

  const [area, setArea] = useState<AreaFilter>("all");
  const [keyword, setKeyword] = useState("");
  const [roomType, setRoomType] = useState<"all" | RoomType>("all");
  const [durationFilter, setDurationFilter] = useState<string>("all");
  const [rentFilter, setRentFilter] = useState<string>("all");
  const [genderPref, setGenderPref] = useState<"all" | GenderPref>("all");
  const [sortBy, setSortBy] = useState<SortOption>("latest");
  const [showMobileFilters, setShowMobileFilters] = useState(false);

  // 仅展示在租且未过期的房源
  const activeListings = useMemo(() => {
    const now = Date.now();
    return listings.filter(
      (item) => item.status === "active" && new Date(item.expiresAt).getTime() > now
    );
  }, [listings]);

  const counts = useMemo(() => {
    return {
      all: activeListings.length,
      um: activeListings.filter((l) => l.schoolArea === "um").length,
      sunway: activeListings.filter((l) => l.schoolArea === "sunway").length,
    };
  }, [activeListings]);

  const filteredListings = useMemo(() => {
    const kw = keyword.trim().toLowerCase();

    const matched = activeListings.filter((item) => {
      if (area !== "all" && item.schoolArea !== area) return false;
      if (roomType !== "all" && item.roomType !== roomType) return false;
      if (genderPref !== "all" && item.genderPref !== genderPref) return false;

      if (durationFilter !== "all") {
        const rule = DURATION_FILTERS.find((d) => d.id === durationFilter);
        if (rule && "minDays" in rule) {
          const days = getDaysBetween(item.startDate, item.endDate);
          if (days < rule.minDays || days > rule.maxDays) return false;
        }
      }

      if (rentFilter !== "all") {
        const rule = RENT_FILTERS.find((r) => r.id === rentFilter);
        if (rule && "min" in rule) {
          if (item.monthlyRentRm < rule.min || item.monthlyRentRm > rule.max) {
            return false;
          }
        }
      }

      if (kw) {
        const haystack = `${item.condoName} ${item.title} ${item.description} ${item.tags.join(" ")}`.toLowerCase();
        if (!haystack.includes(kw)) return false;
      }

      return true;
    });

    return [...matched].sort((a, b) => {
      if (sortBy === "rent_asc") return a.monthlyRentRm - b.monthlyRentRm;
      if (sortBy === "duration_asc") {
        return (
          getDaysBetween(a.startDate, a.endDate) -
          getDaysBetween(b.startDate, b.endDate)
        );
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [
    activeListings,
    area,
    keyword,
    roomType,
    durationFilter,
    rentFilter,
    genderPref,
    sortBy,
  ]);

  const hasActiveFilters =
    roomType !== "all" ||
    durationFilter !== "all" ||
    rentFilter !== "all" ||
    genderPref !== "all" ||
    keyword.trim().length > 0;

  const resetFilters = () => {
    setKeyword("");
    setRoomType("all");
    setDurationFilter("all");
    setRentFilter("all");
    setGenderPref("all");
    setSortBy("latest");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Compact Hero + School Area Switcher */}
      <section className="relative overflow-hidden rounded-3xl border border-[#eae7e1] bg-gradient-to-br from-white via-white to-teal-50/70 p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800 border border-teal-200/70">
              <Sparkles className="h-3.5 w-3.5" />
              马来西亚学生专属 · 1 年内二手转租
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">
              找马大、Sunway 附近学生转租房
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-zinc-600">
              免登录直接看图看租期；严控租期不超过 1 年，微信 / WhatsApp / 小红书直连同学，拒绝僵尸房源。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-2 border border-[#eae7e1]">
              <Clock className="h-3.5 w-3.5 text-[#0f766e]" />
              仅限 ≤ 12 个月转租
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-white/90 px-3 py-2 border border-[#eae7e1]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#0f766e]" />
              每日限看 10 套防中介
            </span>
          </div>
        </div>

        {/* School Area Tabs */}
        <div className="mt-6 grid grid-cols-3 gap-2.5 sm:max-w-xl">
          <button
            type="button"
            onClick={() => setArea("all")}
            className={`flex flex-col items-start rounded-2xl border px-3.5 py-3 text-left transition-all ${
              area === "all"
                ? "border-[#0f766e] bg-[#0f766e] text-white shadow-sm"
                : "border-[#eae7e1] bg-white text-zinc-800 hover:border-teal-300"
            }`}
          >
            <span className="text-xs font-medium opacity-80">全部片区</span>
            <div className="mt-0.5 flex items-baseline gap-1.5">
              <span className="text-base font-bold">全部房源</span>
              <span
                className={`text-xs ${
                  area === "all" ? "text-teal-100" : "text-zinc-400"
                }`}
              >
                ({counts.all})
              </span>
            </div>
          </button>

          {(["um", "sunway"] as SchoolArea[]).map((areaKey) => {
            const info = SCHOOL_AREAS[areaKey];
            const active = area === areaKey;
            return (
              <button
                key={areaKey}
                type="button"
                onClick={() => setArea(areaKey)}
                className={`flex flex-col items-start rounded-2xl border px-3.5 py-3 text-left transition-all ${
                  active
                    ? "border-[#0f766e] bg-[#0f766e] text-white shadow-sm"
                    : "border-[#eae7e1] bg-white text-zinc-800 hover:border-teal-300"
                }`}
              >
                <span className="flex items-center gap-1 text-[11px] font-medium opacity-80">
                  <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{info.shortLabel}</span>
                </span>
                <div className="mt-0.5 flex items-baseline gap-1">
                  <span className="text-sm sm:text-base font-bold truncate">
                    {info.label}
                  </span>
                  <span
                    className={`text-xs ${
                      active ? "text-teal-100" : "text-zinc-400"
                    }`}
                  >
                    ({counts[areaKey]})
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search & Filters */}
      <section className="mt-5 rounded-2xl border border-[#eae7e1] bg-white p-3.5 sm:p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          {/* Search box */}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="搜公寓名、关键词，如 South View、Sunway Geo、LRT..."
              className="w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] py-2.5 pl-10 pr-4 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-[#0f766e] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => setShowMobileFilters((v) => !v)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2 text-xs font-medium text-zinc-700"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {showMobileFilters ? "收起筛选" : "更多筛选"}
              {hasActiveFilters && (
                <span className="h-2 w-2 rounded-full bg-[#0f766e]" />
              )}
            </button>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2 text-xs font-medium text-zinc-700 focus:border-[#0f766e] focus:outline-none"
            >
              <option value="latest">最新擦亮</option>
              <option value="rent_asc">月租从低到高</option>
              <option value="duration_asc">租期从短到长</option>
            </select>
          </div>

          {/* Desktop inline selects */}
          <div
            className={`${
              showMobileFilters ? "grid" : "hidden"
            } grid-cols-2 gap-2 md:flex md:flex-wrap md:items-center`}
          >
            <select
              value={roomType}
              onChange={(e) => setRoomType(e.target.value as "all" | RoomType)}
              className="rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2 text-xs font-medium text-zinc-700 focus:border-[#0f766e] focus:bg-white focus:outline-none"
            >
              <option value="all">全部房型</option>
              {(Object.keys(ROOM_TYPE_SHORT) as RoomType[]).map((key) => (
                <option key={key} value={key}>
                  {ROOM_TYPE_SHORT[key]}
                </option>
              ))}
            </select>

            <select
              value={durationFilter}
              onChange={(e) => setDurationFilter(e.target.value)}
              className="rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2 text-xs font-medium text-zinc-700 focus:border-[#0f766e] focus:bg-white focus:outline-none"
            >
              {DURATION_FILTERS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={rentFilter}
              onChange={(e) => setRentFilter(e.target.value)}
              className="rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2 text-xs font-medium text-zinc-700 focus:border-[#0f766e] focus:bg-white focus:outline-none"
            >
              {RENT_FILTERS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={genderPref}
              onChange={(e) => setGenderPref(e.target.value as "all" | GenderPref)}
              className="rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2 text-xs font-medium text-zinc-700 focus:border-[#0f766e] focus:bg-white focus:outline-none"
            >
              <option value="all">性别不限</option>
              {(Object.keys(GENDER_PREF_LABELS) as GenderPref[]).map((key) => (
                <option key={key} value={key}>
                  {GENDER_PREF_LABELS[key]}
                </option>
              ))}
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="hidden rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2 text-xs font-medium text-zinc-700 focus:border-[#0f766e] focus:bg-white focus:outline-none md:block"
            >
              <option value="latest">最新擦亮</option>
              <option value="rent_asc">月租从低到高</option>
              <option value="duration_asc">租期从短到长</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="col-span-2 inline-flex items-center justify-center gap-1 rounded-xl px-2.5 py-2 text-xs font-medium text-teal-700 hover:bg-teal-50 md:col-span-1"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                重置
              </button>
            )}
          </div>
        </div>

        {/* Quick condo suggestions when a school area is selected */}
        {area !== "all" && (
          <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto border-t border-zinc-100 pt-3">
            <span className="shrink-0 text-[11px] font-medium text-zinc-400">
              热门公寓：
            </span>
            {SCHOOL_AREAS[area].popularCondos.map((condo) => {
              const selected = keyword.toLowerCase() === condo.toLowerCase();
              return (
                <button
                  key={condo}
                  type="button"
                  onClick={() => setKeyword(selected ? "" : condo)}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-xs transition-colors ${
                    selected
                      ? "bg-teal-600 text-white"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200/70"
                  }`}
                >
                  {condo}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Results header */}
      <div className="mt-6 mb-4 flex items-center justify-between">
        <p className="text-sm text-zinc-600">
          找到{" "}
          <strong className="font-semibold text-zinc-900">
            {filteredListings.length}
          </strong>{" "}
          套在租房源
          {area !== "all" && (
            <span className="ml-1 text-zinc-500">
              · {SCHOOL_AREAS[area].label}
            </span>
          )}
        </p>
        <Link
          href="/post"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#0f766e] hover:underline"
        >
          <Plus className="h-3.5 w-3.5" />
          我有房要转租
        </Link>
      </div>

      {/* Listings Grid */}
      {loadingListings ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="overflow-hidden rounded-2xl border border-[#eae7e1] bg-white animate-pulse"
            >
              <div className="aspect-[4/3] w-full bg-zinc-100" />
              <div className="space-y-3 p-4">
                <div className="h-5 w-1/3 rounded bg-zinc-100" />
                <div className="h-4 w-5/6 rounded bg-zinc-100" />
                <div className="h-3 w-1/2 rounded bg-zinc-100" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredListings.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredListings.map((listing) => (
            <ListingCard key={listing.id} listing={listing} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#d9d5cc] bg-white px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-zinc-100 text-zinc-400">
            <Search className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-semibold text-zinc-900">
            暂时没有符合筛选条件的转租房源
          </h3>
          <p className="mt-1 text-sm text-zinc-500">
            可以尝试放宽月租、房型条件，或者切回全部片区看看。
          </p>
          <div className="mt-5 flex items-center gap-3">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-[#eae7e1] bg-white px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
              >
                清除所有筛选
              </button>
            )}
            <Link
              href="/post"
              className="rounded-xl bg-[#0f766e] px-4 py-2 text-sm font-medium text-white hover:bg-[#115e59]"
            >
              发布我的转租房源
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
