import type { Metadata } from "next";
import Link from "next/link";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { RRentProvider } from "@/context/RRentContext";
import { Navbar } from "@/components/Navbar";
import { MobileTabBar } from "@/components/MobileTabBar";
import { LoginModal } from "@/components/LoginModal";

export const metadata: Metadata = {
  title: "RRent · 马来西亚学生二手转租平台（UM / Sunway / UPM / UKM）",
  description:
    "专为马来西亚学生打造的 1 年内二手房转租平台，按 UM、Sunway、UPM、UKM 附近精准筛选，隐私保护直连微信、WhatsApp 与小红书。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-[#fafaf8] text-zinc-900 pb-20 md:pb-0">
        <RRentProvider>
          <Navbar />
          <main className="min-h-[calc(100vh-4rem)]">{children}</main>
          <footer className="hidden border-t border-[#eae7e1] bg-white py-6 text-center text-xs text-zinc-500 md:block">
            <div className="mx-auto max-w-6xl px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
              <p>
                <strong className="text-zinc-800">RRent</strong> · 马来西亚学生二手转租信息撮合平台（仅支持 1 年内转租）
              </p>
              <div className="flex items-center gap-4">
                <span>提示：请务必线下/视频看房并确认原房东同意转租后再支付押金</span>
                <Link
                  href="/contact"
                  className="text-zinc-600 underline-offset-4 hover:text-[#0f766e] hover:underline"
                >
                  联系作者
                </Link>
                <Link
                  href="/privacy"
                  className="text-zinc-600 underline-offset-4 hover:text-[#0f766e] hover:underline"
                >
                  隐私政策
                </Link>
              </div>
            </div>
          </footer>
          <MobileTabBar />
          <LoginModal />
        </RRentProvider>
        <Analytics />
      </body>
    </html>
  );
}
