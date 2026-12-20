"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, PlusCircle, FolderHeart, MessageSquareHeart } from "lucide-react";

export function MobileTabBar() {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "找房", icon: Home },
    { href: "/post", label: "发布转租", icon: PlusCircle, primary: true },
    { href: "/my-listings", label: "我的", icon: FolderHeart },
    { href: "/contact", label: "联系作者", icon: MessageSquareHeart },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#eae7e1] bg-white/95 backdrop-blur-md md:hidden">
      <div className="mx-auto grid max-w-md grid-cols-4 px-1 py-1.5">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition-colors ${
                item.primary
                  ? "text-[#0f766e]"
                  : active
                    ? "text-zinc-900"
                    : "text-zinc-500"
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  item.primary
                    ? "text-[#0f766e]"
                    : active
                      ? "text-zinc-900"
                      : "text-zinc-400"
                }`}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
