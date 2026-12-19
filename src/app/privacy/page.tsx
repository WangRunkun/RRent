import Link from "next/link";
import type { Metadata } from "next";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata: Metadata = {
  title: "隐私政策 · RRent 马来西亚学生二手转租平台",
  description: "RRent 平台关于 Google 登录信息、房源数据与联系方式隐私保护的说明。",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 pb-24 sm:px-6 sm:py-12 md:pb-16">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft className="h-4 w-4" />
        返回首页
      </Link>

      <article className="mt-5 rounded-3xl border border-[#eae7e1] bg-white p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-2.5 text-[#0f766e]">
          <ShieldCheck className="h-6 w-6" />
          <span className="text-xs font-semibold uppercase tracking-wider">
            Privacy Policy
          </span>
        </div>

        <h1 className="mt-2 text-2xl font-bold text-zinc-900">
          RRent 隐私政策与信息保护说明
        </h1>
        <p className="mt-1.5 text-xs text-zinc-500">
          最后更新日期：2026 年 12 月 19 日
        </p>

        <div className="mt-6 space-y-6 text-sm leading-relaxed text-zinc-700">
          <section>
            <h2 className="text-base font-bold text-zinc-900">
              1. 我们收集哪些信息
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong>Google 账号基础信息</strong>：当你选择使用 Google
                一键登录时，我们仅获取你的公开名称、邮箱地址及头像，用于识别用户身份、管理你发布的转租房源，以及防止房产中介批量抓取联系方式。我们不会读取你的邮件、日历或云盘内容。
              </li>
              <li>
                <strong>你主动发布的房源内容</strong>：包括你填写的学校片区、公寓名称、租期、月租、房屋描述、上传的房间照片，以及你自愿提供的微信号、WhatsApp 号码或小红书号。
              </li>
              <li>
                <strong>防滥用访问日志</strong>：当你点击解锁他人房源的联系方式时，系统会记录你的用户 ID、房源 ID 与解锁日期，仅用于执行「每日最多解锁 10 套不同房源」的反爬虫限流规则。
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-zinc-900">
              2. 我们如何保护你的联系方式隐私
            </h2>
            <ul className="mt-2 list-disc space-y-1.5 pl-5">
              <li>
                <strong>公开信息与联系方式独立分表</strong>：未登录访客可浏览房源图片与租金，但无法从网页或接口获取任何微信号、WhatsApp 或小红书号。
              </li>
              <li>
                <strong>每日查看限额保护</strong>：仅已登录用户可解锁在租房源的联系方式，且每人每天最多查看 10 套不同房源，有效防止批量扒号骚扰。
              </li>
              <li>
                <strong>一键隐藏与自动过期</strong>：一旦你在「我的房源」中点击「标记已转出」、删除房源，或房源满 30 天未续期自动下架，后端数据库将立即停止向其他用户返回你的联系方式。
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-base font-bold text-zinc-900">
              3. 数据存储与第三方服务
            </h2>
            <p className="mt-2">
              本网站托管于 Vercel，用户认证、数据库与房源图片存储由 Supabase（新加坡区域）提供基础设施支持。我们不会向任何第三方出售或出租你的个人邮箱及联系方式。
            </p>
          </section>

          <section>
            <h2 className="text-base font-bold text-zinc-900">
              4. 你的控制权与删除方式
            </h2>
            <p className="mt-2">
              你可以随时登录 RRent，在「我的房源」页面编辑、标记已转出或彻底删除你发布的房源及关联联系方式。如需注销账号或彻底清除个人数据，请通过网站管理员渠道联系我们处理。
            </p>
          </section>
        </div>
      </article>
    </div>
  );
}
