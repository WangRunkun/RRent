"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  MessageSquareHeart,
  Send,
  AlertCircle,
} from "lucide-react";
import { useRRent } from "@/context/RRentContext";
import {
  AUTHOR_XIAOHONGSHU_ID,
  FEEDBACK_CATEGORY_LABELS,
} from "@/lib/constants";
import type { FeedbackCategory } from "@/lib/types";

const CATEGORIES: FeedbackCategory[] = [
  "suggestion",
  "add_school",
  "bug",
  "cooperation",
  "other",
];

export default function ContactAuthorPage() {
  const { currentUser, submitFeedback } = useRRent();

  const [category, setCategory] = useState<FeedbackCategory>("suggestion");
  const [senderName, setSenderName] = useState("");
  const [senderContact, setSenderContact] = useState("");
  const [content, setContent] = useState("");

  const [copiedXhs, setCopiedXhs] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (currentUser) {
      setSenderName((prev) => prev || currentUser.name);
      setSenderContact((prev) => prev || currentUser.email);
    }
  }, [currentUser]);

  const handleCopyXhs = async () => {
    try {
      await navigator.clipboard.writeText(AUTHOR_XIAOHONGSHU_ID);
      setCopiedXhs(true);
      setTimeout(() => setCopiedXhs(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res = await submitFeedback({
      senderName,
      senderContact,
      category,
      content,
    });

    setSubmitting(false);

    if (!res.ok) {
      setError(res.error);
      return;
    }

    setSubmitted(true);
    setContent("");
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-6 pb-24 sm:px-6 sm:py-8 md:pb-12">
      <div className="mb-5">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900"
        >
          <ArrowLeft className="h-4 w-4" />
          返回找房大厅
        </Link>
      </div>

      {/* Author Xiaohongshu Card */}
      <section className="rounded-3xl border border-rose-200/80 bg-gradient-to-br from-white via-white to-rose-50/70 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <span className="inline-flex items-center rounded-md bg-rose-100/80 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                联系站长 / 作者小红书
              </span>
              <h1 className="mt-1.5 text-lg font-bold text-zinc-900 sm:text-xl">
                欢迎交流、反馈建议或申请新增学校
              </h1>
              <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                如果你遇到使用问题、想把你的学校加入片区列表，或者发现疑似中介违规房源，可以直接小红书私信我，或在下方直接留言。
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-rose-200/70 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-medium text-rose-700">
              作者小红书号（打开小红书搜索即可找到我）
            </p>
            <p className="mt-0.5 font-mono text-lg font-bold tracking-wide text-zinc-900">
              {AUTHOR_XIAOHONGSHU_ID}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyXhs}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-rose-700"
          >
            {copiedXhs ? (
              <>
                <Check className="h-4 w-4" />
                已复制小红书号
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                一键复制小红书号
              </>
            )}
          </button>
        </div>
      </section>

      {/* Online Message Board */}
      <section className="mt-6 rounded-3xl border border-[#eae7e1] bg-white p-5 sm:p-7 shadow-xs">
        <div className="flex items-center gap-2">
          <MessageSquareHeart className="h-5 w-5 text-[#0f766e]" />
          <h2 className="text-lg font-bold text-zinc-900">在线给作者留言</h2>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          无需登录即可直接留言，你的反馈会实时送达作者后台；如需回复，请顺便留下微信号、小红书或邮箱。
        </p>

        {submitted ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h3 className="mt-3 text-base font-bold text-emerald-950">
              留言已收到，谢谢你的反馈！
            </h3>
            <p className="mt-1 text-xs text-emerald-800">
              作者会在管理员后台第一时间查看你的留言。如果比较着急，也可以直接复制上方小红书号{" "}
              <strong className="font-mono">{AUTHOR_XIAOHONGSHU_ID}</strong> 私信。
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                再留一条
              </button>
              <Link
                href="/"
                className="rounded-xl bg-[#0f766e] px-4 py-2 text-xs font-semibold text-white hover:bg-[#115e59]"
              >
                返回找房大厅
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            {/* Category pills */}
            <div>
              <label className="block text-xs font-semibold text-zinc-700">
                留言类型
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-[#0f766e] bg-teal-50 text-teal-900"
                          : "border-[#eae7e1] bg-[#fafaf8] text-zinc-600 hover:bg-zinc-100"
                      }`}
                    >
                      {FEEDBACK_CATEGORY_LABELS[cat]}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  你的称呼（选填）
                </label>
                <input
                  type="text"
                  maxLength={40}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="例如：UPM 小王 / 匿名"
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700">
                  你的联系方式（选填，方便回复你）
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={senderContact}
                  onChange={(e) => setSenderContact(e.target.value)}
                  placeholder="微信号 / 小红书 / 邮箱"
                  className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] px-3.5 py-2.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-zinc-700">
                  留言内容 *
                </label>
                <span className="text-[11px] text-zinc-400">
                  {content.length} / 2000
                </span>
              </div>
              <textarea
                required
                rows={5}
                maxLength={2000}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="请写下你的建议、想新增的学校、遇到的问题或举报的房源链接..."
                className="mt-1.5 w-full rounded-xl border border-[#eae7e1] bg-[#fafaf8] p-3.5 text-sm text-zinc-900 focus:border-[#0f766e] focus:bg-white focus:outline-none"
              />
            </div>

            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || content.trim().length < 2}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-[#0f766e] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#115e59] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {submitting ? "正在发送留言..." : "发送给作者"}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
