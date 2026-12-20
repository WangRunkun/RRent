"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import {
  Building2,
  Plus,
  LogOut,
  RotateCcw,
  UserCheck,
  ShieldCheck,
  ChevronDown,
  FolderHeart,
  Shield,
} from "lucide-react";
import { useRRent } from "@/context/RRentContext";
import { DAILY_CONTACT_UNLOCK_LIMIT } from "@/lib/constants";

export function Navbar() {
  const pathname = usePathname();
  const {
    backendMode,
    currentUser,
    isAdmin,
    feedbackMessages,
    demoUsers,
    openLoginModal,
    loginAs,
    logout,
    getRemainingUnlocksToday,
    resetDemoData,
  } = useRRent();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const remaining = getRemainingUnlocksToday();
  const unreadFeedbackCount = isAdmin
    ? feedbackMessages.filter((m) => !m.isRead).length
    : 0;

  const navItems = [
    { href: "/", label: "找房大厅" },
    { href: "/post", label: "发布转租" },
    { href: "/my-listings", label: "我的房源" },
    { href: "/contact", label: "联系作者" },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#eae7e1] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        {/* Brand */}
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0f766e] text-white shadow-sm transition-transform group-hover:scale-105">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-bold tracking-tight text-zinc-900">
                RRent
              </span>
              <span className="rounded-md bg-teal-50 px-1.5 py-0.5 text-[11px] font-medium text-teal-800 border border-teal-200/70">
                大马学生转租
              </span>
            </div>
            <span className="hidden text-[11px] text-zinc-500 sm:block">
              UM · Sunway · UPM · UKM 转租直连
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex">
          {navItems.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-teal-50 text-teal-800"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
          {isAdmin && (
            <Link
              href="/admin"
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-sm font-semibold transition-colors ${
                pathname.startsWith("/admin")
                  ? "bg-amber-50 text-amber-900"
                  : "text-amber-700 hover:bg-amber-50"
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              管理后台
              {unreadFeedbackCount > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                  {unreadFeedbackCount}
                </span>
              )}
            </Link>
          )}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <Link
            href="/post"
            className="hidden items-center gap-1.5 rounded-xl bg-[#0f766e] px-3.5 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#115e59] sm:inline-flex"
          >
            <Plus className="h-4 w-4" />
            发布转租
          </Link>

          {currentUser ? (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="flex items-center gap-2 rounded-xl border border-[#eae7e1] bg-white px-2.5 py-1.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-50"
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white"
                  style={{ backgroundColor: currentUser.avatarColor }}
                >
                  {currentUser.name.slice(0, 1)}
                </span>
                <span className="hidden max-w-[100px] truncate sm:inline">
                  {currentUser.name}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-[#eae7e1] bg-white p-2 shadow-xl">
                  <div className="border-b border-zinc-100 px-3 py-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-zinc-900">
                        {currentUser.name}
                      </p>
                      <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-700">
                        {currentUser.schoolTag}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-500">
                      {currentUser.email}
                    </p>
                    <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-zinc-50 px-2.5 py-1.5 text-xs text-zinc-600">
                      <ShieldCheck className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                      <span>
                        今日剩余查看联系：
                        <strong className="text-zinc-900">
                          {remaining} / {DAILY_CONTACT_UNLOCK_LIMIT}
                        </strong>
                      </span>
                    </div>
                  </div>

                  <div className="py-1">
                    {isAdmin && (
                      <Link
                        href="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-50"
                      >
                        <span className="flex items-center gap-2">
                          <Shield className="h-4 w-4 text-amber-600" />
                          管理员后台
                        </span>
                        {unreadFeedbackCount > 0 && (
                          <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            {unreadFeedbackCount}
                          </span>
                        )}
                      </Link>
                    )}
                    <Link
                      href="/my-listings"
                      onClick={() => setMenuOpen(false)}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-50"
                    >
                      <FolderHeart className="h-4 w-4 text-zinc-400" />
                      管理我的房源
                    </Link>

                    {backendMode === "demo" && (
                      <>
                        <div className="px-3 pt-2 pb-1 text-[11px] font-medium text-zinc-400">
                          切换本地演示学生账号
                        </div>
                        {demoUsers
                          .filter((u) => u.id !== currentUser.id)
                          .map((u) => (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => {
                                loginAs(u.id);
                                setMenuOpen(false);
                              }}
                              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-50"
                            >
                              <UserCheck className="h-4 w-4 text-zinc-400" />
                              <span>切到 {u.name}</span>
                            </button>
                          ))}
                      </>
                    )}
                  </div>

                  <div className="border-t border-zinc-100 pt-1">
                    {backendMode === "demo" && (
                      <button
                        type="button"
                        onClick={() => {
                          resetDemoData();
                          setMenuOpen(false);
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-50"
                      >
                        <RotateCcw className="h-4 w-4 text-zinc-400" />
                        重置演示数据
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void logout();
                        setMenuOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      退出登录
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => openLoginModal()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#eae7e1] bg-white px-3 py-2 text-sm font-medium text-zinc-800 shadow-xs transition-colors hover:bg-zinc-50"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>登录</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
