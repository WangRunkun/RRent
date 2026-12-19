"use client";

import Link from "next/link";
import { Calendar, MapPin, Images, ShieldCheck } from "lucide-react";
import {
  GENDER_PREF_LABELS,
  ROOM_TYPE_SHORT,
  SCHOOL_AREAS,
  formatLeaseDuration,
  formatRelativeTime,
  formatShortDate,
} from "@/lib/constants";
import type { Listing } from "@/lib/types";

interface ListingCardProps {
  listing: Listing;
}

export function ListingCard({ listing }: ListingCardProps) {
  const area = SCHOOL_AREAS[listing.schoolArea];
  const durationLabel = formatLeaseDuration(listing.startDate, listing.endDate);

  const genderBadgeClass =
    listing.genderPref === "female"
      ? "bg-rose-50 text-rose-700 border-rose-200/70"
      : listing.genderPref === "male"
        ? "bg-sky-50 text-sky-700 border-sky-200/70"
        : "bg-zinc-100 text-zinc-700 border-zinc-200/70";

  return (
    <Link
      href={`/listings/${listing.id}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#eae7e1] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-300/80 hover:shadow-lg hover:shadow-zinc-900/5"
    >
      {/* Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-100">
        <img
          src={listing.imageUrls[0] || "/images/rooms/medium-room.jpg"}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />

        {/* Top badges */}
        <div className="absolute left-3 top-3 flex items-center gap-1.5">
          <span className="rounded-lg bg-zinc-900/80 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-xs">
            {area.label}
          </span>
        </div>

        <div className="absolute right-3 top-3">
          <span className="rounded-lg bg-amber-50/95 px-2.5 py-1 text-xs font-semibold text-amber-800 shadow-xs backdrop-blur-xs border border-amber-200/70">
            {durationLabel}
          </span>
        </div>

        {/* Bottom image count & landlord consent */}
        <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
          {listing.landlordConsent !== "negotiable" ? (
            <span className="inline-flex items-center gap-1 rounded-md bg-emerald-950/75 px-2 py-0.5 text-[11px] font-medium text-emerald-100 backdrop-blur-xs">
              <ShieldCheck className="h-3 w-3" />
              房东同意转租
            </span>
          ) : (
            <span />
          )}

          {listing.imageUrls.length > 1 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-black/60 px-2 py-0.5 text-[11px] text-white backdrop-blur-xs">
              <Images className="h-3 w-3" />
              {listing.imageUrls.length}
            </span>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-baseline justify-between gap-2">
          <div className="flex items-baseline gap-1">
            <span className="text-xs font-semibold text-[#0f766e]">RM</span>
            <span className="text-xl font-bold tracking-tight text-zinc-900">
              {listing.monthlyRentRm.toLocaleString()}
            </span>
            <span className="text-xs text-zinc-500">/月</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-800">
              {ROOM_TYPE_SHORT[listing.roomType]}
            </span>
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium ${genderBadgeClass}`}
            >
              {GENDER_PREF_LABELS[listing.genderPref]}
            </span>
          </div>
        </div>

        <h3 className="mt-2 line-clamp-2 text-[15px] font-semibold leading-snug text-zinc-900 group-hover:text-[#0f766e]">
          {listing.title}
        </h3>

        <div className="mt-2.5 space-y-1 text-xs text-zinc-600">
          <div className="flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
            <span className="truncate font-medium text-zinc-700">
              {listing.condoName}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
            <span>
              {formatShortDate(listing.startDate)} - {formatShortDate(listing.endDate)}
            </span>
          </div>
        </div>

        {/* Tags preview */}
        {listing.tags.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1">
            {listing.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-600"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* Footer */}
        <div className="mt-auto flex items-center justify-between border-t border-zinc-100 pt-3 mt-3.5 text-[11px] text-zinc-500">
          <div className="flex items-center gap-1">
            {listing.availableChannels.wechat && (
              <span className="rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                微信
              </span>
            )}
            {listing.availableChannels.whatsapp && (
              <span className="rounded bg-green-50 px-1.5 py-0.5 font-medium text-green-700">
                WhatsApp
              </span>
            )}
            {listing.availableChannels.xiaohongshu && (
              <span className="rounded bg-rose-50 px-1.5 py-0.5 font-medium text-rose-700">
                小红书
              </span>
            )}
          </div>
          <span>{formatRelativeTime(listing.updatedAt)}</span>
        </div>
      </div>
    </Link>
  );
}
