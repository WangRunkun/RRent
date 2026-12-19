"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  AlertCircle,
  ImagePlus,
  X,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useRRent } from "@/context/RRentContext";
import {
  DEPOSIT_TYPE_LABELS,
  FACILITY_TAGS,
  GENDER_PREF_LABELS,
  LANDLORD_CONSENT_LABELS,
  LISTING_EXPIRE_DAYS,
  MAX_LEASE_DAYS,
  ROOM_TYPE_LABELS,
  SCHOOL_AREAS,
  UTILITY_TYPE_LABELS,
  formatLeaseDuration,
  validateLeaseRange,
} from "@/lib/constants";
import type {
  DepositType,
  GenderPref,
  LandlordConsent,
  RoomType,
  SchoolArea,
  UtilityType,
} from "@/lib/types";

const SAMPLE_PHOTOS = [
  { label: "主卧实景示例", url: "/images/rooms/master-room.jpg" },
  { label: "中房书桌示例", url: "/images/rooms/medium-room.jpg" },
  { label: "Studio 示例", url: "/images/rooms/studio-room.jpg" },
  { label: "客厅公区示例", url: "/images/rooms/condo-living.jpg" },
];

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("读取图片失败"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("解析图片失败"));
      img.onload = () => {
        const maxWidth = 960;
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function getDefaultDates() {
  const start = new Date();
  start.setDate(start.getDate() + 7);
  const end = new Date(start);
  end.setMonth(end.getMonth() + 4);
  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
  return { start: fmt(start), end: fmt(end) };
}

function PostListingFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const {
    currentUser,
    openLoginModal,
    getListingById,
    getOwnerContactForEdit,
    createListing,
    updateListing,
  } = useRRent();

  const defaults = useMemo(() => getDefaultDates(), []);

  const [schoolArea, setSchoolArea] = useState<SchoolArea>("um");
  const [condoName, setCondoName] = useState("");
  const [title, setTitle] = useState("");
  const [roomType, setRoomType] = useState<RoomType>("master");
  const [monthlyRentRm, setMonthlyRentRm] = useState("1200");
  const [startDate, setStartDate] = useState(defaults.start);
  const [endDate, setEndDate] = useState(defaults.end);
  const [genderPref, setGenderPref] = useState<GenderPref>("any");
  const [landlordConsent, setLandlordConsent] =
    useState<LandlordConsent>("approved");
  const [depositType, setDepositType] = useState<DepositType>("deposit_1_1");
  const [utilityType, setUtilityType] = useState<UtilityType>("submeter_ac");
  const [tags, setTags] = useState<string[]>(["高速 WiFi", "可做饭"]);
  const [description, setDescription] = useState("");
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [wechatId, setWechatId] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [xiaohongshuId, setXiaohongshuId] = useState("");

  const [uploading, setUploading] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [initializedEdit, setInitializedEdit] = useState(false);

  const editingListing = editId ? getListingById(editId) : undefined;
  const isEditing = Boolean(
    editId && editingListing && currentUser && editingListing.userId === currentUser.id
  );

  useEffect(() => {
    if (!editId || initializedEdit || !editingListing || !currentUser) return;
    if (editingListing.userId !== currentUser.id) return;
    const ownerContact = getOwnerContactForEdit(editId);

    setSchoolArea(editingListing.schoolArea);
    setCondoName(editingListing.condoName);
    setTitle(editingListing.title);
    setRoomType(editingListing.roomType);
    setMonthlyRentRm(String(editingListing.monthlyRentRm));
    setStartDate(editingListing.startDate);
    setEndDate(editingListing.endDate);
    setGenderPref(editingListing.genderPref);
    setLandlordConsent(editingListing.landlordConsent);
    setDepositType(editingListing.depositType);
    setUtilityType(editingListing.utilityType);
    setTags(editingListing.tags);
    setDescription(editingListing.description);
    setImageUrls(editingListing.imageUrls);
    setWechatId(ownerContact?.wechatId ?? "");
    setWhatsappNumber(ownerContact?.whatsappNumber ?? "");
    setXiaohongshuId(ownerContact?.xiaohongshuId ?? "");
    setInitializedEdit(true);
  }, [editId, initializedEdit, editingListing, currentUser, getOwnerContactForEdit]);

  const leaseCheck = useMemo(
    () => validateLeaseRange(startDate, endDate),
    [startDate, endDate]
  );

  const toggleTag = (tag: string) => {
    setTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setSubmitError(null);
    try {
      const remainingSlots = Math.max(0, 6 - imageUrls.length);
      const selected = Array.from(files).slice(0, remainingSlots);
      const compressed = await Promise.all(selected.map(compressImageToDataUrl));
      setImageUrls((prev) => [...prev, ...compressed]);
    } catch {
      setSubmitError("图片上传处理失败，请重试或选择其他图片");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const removeImage = (idx: number) => {
    setImageUrls((prev) => prev.filter((_, i) => i !== idx));
  };

  const toggleSamplePhoto = (url: string) => {
    setImageUrls((prev) => {
      if (prev.includes(url)) return prev.filter((item) => item !== url);
      if (prev.length >= 6) return prev;
      return [...prev, url];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!currentUser) {
      openLoginModal("请先登录 Google 账号后再发布转租房源。");
      return;
    }

    const payload = {
      schoolArea,
      condoName,
      title,
      roomType,
      monthlyRentRm: Number(monthlyRentRm),
      startDate,
      endDate,
      genderPref,
      landlordConsent,
      depositType,
      utilityType,
      tags,
      description,
      imageUrls,
      wechatId,
      whatsappNumber,
      xiaohongshuId,
    };

    const result =
      isEditing && editId
        ? updateListing(editId, payload)
        : createListing(payload);

    if (!result.ok) {
      setSubmitError(result.error);
      return;
    }

    router.push(`/listings/${result.listing.id}`);
  };

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-[#eae7e1] bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-[#0f766e]">
            <ShieldCheck className="h-7 w-7" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-zinc-900">
            登录后发布你的二手转租房源
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-zinc-600">
            发帖需要登录，方便你后续随时修改价格、擦亮续期，或在转租成功后一键标记「已转出」并自动隐藏你的微信/WhatsApp。
          </p>
          <button
            type="button"
            onClick={() => openLoginModal("登录后即可在 1 分钟内发布转租房源。")}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#0f766e] px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-[#115e59]"
          >
            Google 一键登录并发布
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 pb-24 sm:px-6 sm:py-8 md:pb-12">
      <div className="mb-5 flex items-center justify-between">
        <Link
          href={isEditing ? "/my-listings" : "/"}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {isEditing ? "返回我的房源" : "返回找房大厅"}
        </Link>
        <span className="rounded-full bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
          自动有效期 {LISTING_EXPIRE_DAYS} 天
        </span>
      </div>

      <div className="rounded-3xl border border-[#eae7e1] bg-white p-5 sm:p-8 shadow-xs">
        <h1 className="text-xl font-bold text-zinc-900 sm:text-2xl">
          {isEditing ? "编辑转租房源" : "发布二手转租房源"}
        </h1>
        <p className="mt-1 text-sm text-zinc-500">
          仅面向马来西亚学生 1 年内二手转租，支持按马大附近 / Sunway 附近精准曝光。
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* 1. 学校片区与公寓 */}
          <div className="space-y-4">
            <label className="block text-sm font-bold text-zinc-900">
              1. 选择学校片区 *
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["um", "sunway"] as SchoolArea[]).map((key) => {
                const info = SCHOOL_AREAS[key];
                const active = schoolArea === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSchoolArea(key)}
                    className={`rounded-2xl border p-4 text-left transition-all ${
                      active
                        ? "border-[#0f766e] bg-teal-50/70 ring-1 ring-[#0f766e]"
                        : "border-[#eae7e1] bg-white hover:border-teal-300"
                    }`}
                  >
                    <p className="text-base font-bold text-zinc-900">
                      {info.label}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-500">
                      {info.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700">
                公寓 / 小区名称 *
              </label>
              <input
                type="text"
                required
                value={condoName}
                onChange={(e) => setCondoName(e.target.value)}
                placeholder="例如：South View、Sunway Geo、Nadayu 28..."
                className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
              />
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] text-zinc-400">快捷点选：</span>
                {SCHOOL_AREAS[schoolArea].popularCondos.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setCondoName(c)}
                    className={`rounded-lg px-2 py-1 text-xs transition-colors ${
                      condoName === c
                        ? "bg-[#0f766e] text-white"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700">
                房源标题 *
              </label>
              <input
                type="text"
                required
                maxLength={60}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="一句话概括亮点，如：South View 主卧独卫转租，步行到 LRT"
                className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* 2. 租期（强制 <= 1 年）与租金 */}
          <div className="space-y-4 border-t border-zinc-100 pt-6">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-zinc-900">
                2. 转租租期与月租 *
              </label>
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200">
                硬性规则：租期不超过 1 年（≤ {MAX_LEASE_DAYS} 天）
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-zinc-700">
                  <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                  最早入住日期 *
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-zinc-700">
                  <Calendar className="h-3.5 w-3.5 text-zinc-400" />
                  转租结束日期 *
                </label>
                <input
                  type="date"
                  required
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {leaseCheck.valid ? (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  租期校验通过：共 <strong>{leaseCheck.days}</strong> 天（
                  {formatLeaseDuration(startDate, endDate)}），符合 1 年内转租要求。
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{leaseCheck.error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  月租 (RM/月) *
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  max={20000}
                  value={monthlyRentRm}
                  onChange={(e) => setMonthlyRentRm(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3.5 py-2.5 text-sm font-semibold text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  房型 *
                </label>
                <select
                  value={roomType}
                  onChange={(e) => setRoomType(e.target.value as RoomType)}
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                >
                  {(Object.keys(ROOM_TYPE_LABELS) as RoomType[]).map((k) => (
                    <option key={k} value={k}>
                      {ROOM_TYPE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  性别要求 *
                </label>
                <select
                  value={genderPref}
                  onChange={(e) => setGenderPref(e.target.value as GenderPref)}
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                >
                  {(Object.keys(GENDER_PREF_LABELS) as GenderPref[]).map((k) => (
                    <option key={k} value={k}>
                      {GENDER_PREF_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* 3. 转租细节与配套标签 */}
          <div className="space-y-4 border-t border-zinc-100 pt-6">
            <label className="block text-sm font-bold text-zinc-900">
              3. 转租细节与设施标签
            </label>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  房东/中介态度
                </label>
                <select
                  value={landlordConsent}
                  onChange={(e) =>
                    setLandlordConsent(e.target.value as LandlordConsent)
                  }
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2.5 text-xs text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                >
                  {(
                    Object.keys(LANDLORD_CONSENT_LABELS) as LandlordConsent[]
                  ).map((k) => (
                    <option key={k} value={k}>
                      {LANDLORD_CONSENT_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  押金方式
                </label>
                <select
                  value={depositType}
                  onChange={(e) => setDepositType(e.target.value as DepositType)}
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2.5 text-xs text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                >
                  {(Object.keys(DEPOSIT_TYPE_LABELS) as DepositType[]).map(
                    (k) => (
                      <option key={k} value={k}>
                        {DEPOSIT_TYPE_LABELS[k]}
                      </option>
                    )
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  水电网说明
                </label>
                <select
                  value={utilityType}
                  onChange={(e) => setUtilityType(e.target.value as UtilityType)}
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3 py-2.5 text-xs text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                >
                  {(Object.keys(UTILITY_TYPE_LABELS) as UtilityType[]).map(
                    (k) => (
                      <option key={k} value={k}>
                        {UTILITY_TYPE_LABELS[k]}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-zinc-700">
                配套亮点（可多选）
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {FACILITY_TAGS.map((tag) => {
                  const selected = tags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                        selected
                          ? "border-[#0f766e] bg-teal-50 text-teal-900"
                          : "border-[#eae7e1] bg-white text-zinc-600 hover:bg-zinc-50"
                      }`}
                    >
                      {selected ? "✓ " : "+ "}
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-zinc-700">
                房源详细介绍 *
              </label>
              <textarea
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="介绍一下房间采光、家具、去马大/Sunway 的通勤时间、室友情况和转租原因..."
                className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] p-3.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          {/* 4. 房源照片 */}
          <div className="space-y-3 border-t border-zinc-100 pt-6">
            <div className="flex items-center justify-between">
              <label className="text-sm font-bold text-zinc-900">
                4. 房源实拍图（最多 6 张，首张为封面）
              </label>
              <span className="text-xs text-zinc-400">{imageUrls.length} / 6</span>
            </div>

            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {imageUrls.map((url, idx) => (
                <div
                  key={`${url.slice(0, 32)}-${idx}`}
                  className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-[#eae7e1] bg-zinc-100"
                >
                  <img
                    src={url}
                    alt={`房源图 ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  {idx === 0 && (
                    <span className="absolute left-1.5 top-1.5 rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white">
                      封面
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute right-1.5 top-1.5 rounded-full bg-black/65 p-1 text-white hover:bg-rose-600"
                    aria-label="删除图片"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}

              {imageUrls.length < 6 && (
                <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#d8d3c9] bg-[#fafaf8] text-zinc-500 transition-colors hover:border-[#0f766e] hover:bg-teal-50/40 hover:text-[#0f766e]">
                  <ImagePlus className="h-6 w-6" />
                  <span className="mt-1 text-xs font-medium">
                    {uploading ? "压缩中..." : "上传照片"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleFileUpload}
                    className="hidden"
                    disabled={uploading}
                  />
                </label>
              )}
            </div>

            {/* Demo convenience: quick attach sample condo images */}
            <div className="rounded-xl bg-zinc-50 p-3">
              <p className="flex items-center gap-1 text-[11px] font-medium text-zinc-500">
                <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                快速体验（手边没图时，可点选内置示例房源图）：
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {SAMPLE_PHOTOS.map((sample) => {
                  const chosen = imageUrls.includes(sample.url);
                  return (
                    <button
                      key={sample.url}
                      type="button"
                      onClick={() => toggleSamplePhoto(sample.url)}
                      className={`rounded-lg px-2.5 py-1 text-xs transition-colors ${
                        chosen
                          ? "bg-[#0f766e] text-white"
                          : "border border-[#eae7e1] bg-white text-zinc-600 hover:bg-zinc-100"
                      }`}
                    >
                      {chosen ? "✓ " : "+ "}
                      {sample.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 5. 联系方式（隐私保护） */}
          <div className="space-y-4 border-t border-zinc-100 pt-6">
            <div>
              <label className="block text-sm font-bold text-zinc-900">
                5. 联系方式（微信 / WhatsApp / 小红书，至少填 1 项）*
              </label>
              <p className="mt-1 text-xs text-zinc-500">
                联系方式独立加密存储，仅对已登录用户可见（每人每天限看 10 套），标记「已转出」后立即隐藏。
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-emerald-800">
                  微信号 (WeChat)
                </label>
                <input
                  type="text"
                  value={wechatId}
                  onChange={(e) => setWechatId(e.target.value)}
                  placeholder="例如：my_wechat_01"
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-green-800">
                  WhatsApp 号码
                </label>
                <input
                  type="text"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  placeholder="例如：+60 11-2345 6789"
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-rose-800">
                  小红书号
                </label>
                <input
                  type="text"
                  value={xiaohongshuId}
                  onChange={(e) => setXiaohongshuId(e.target.value)}
                  placeholder="小红书 ID 或昵称"
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          {submitError && (
            <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{submitError}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-zinc-100 pt-5">
            <Link
              href={isEditing ? "/my-listings" : "/"}
              className="rounded-xl border border-[#eae7e1] bg-white px-5 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
            >
              取消
            </Link>
            <button
              type="submit"
              disabled={!leaseCheck.valid || uploading}
              className="rounded-xl bg-[#0f766e] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#115e59] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isEditing ? "保存修改" : "立即发布转租"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function PostListingPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-12 text-center text-sm text-zinc-500">
          正在加载发布表单...
        </div>
      }
    >
      <PostListingFormInner />
    </Suspense>
  );
}
