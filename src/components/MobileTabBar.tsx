"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, PlusCircle, FolderHeart } from "lucide-react";

export function MobileTabBar() {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "找房", icon: Home },
    { href: "/post", label: "发布转租", icon: PlusCircle, primary: true },
    { href: "/my-listings", label: "我的", icon: FolderHeart },
  ];

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-[#eae7e1] bg-white/95 backdrop-blur-md md:hidden">
      <div className="mx-auto grid max-w-md grid-cols-3 px-2 py-1.5">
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
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-xs font-medium transition-colors ${
                item.primary
                  ? active
                    ? "text-[#0f766e]"
                    : "text-[#0f766e]"
                  : active
                    ? "text-zinc-900"
                    : "text-zinc-500"
              }`}
            >
              <Icon
                className={`h-5 w-5 ${
                  item.primary ? "text-[#0f766e]" : active ? "text-zinc-900" : "text-zinc-400"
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
