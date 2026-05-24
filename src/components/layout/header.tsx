'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/hooks/use-auth";
import {
  Bell,
  Search,
  LogOut,
  Settings,
  User,
  ChevronDown,
  Menu,
  Loader2,
} from "lucide-react";

const breadcrumbMap: Record<string, string> = {
  "/dashboard": "工作台",
  "/contracts": "合同列表",
  "/upload": "上传合同",
  "/workspace": "工作空间",
  "/settings": "设置",
};

function getBreadcrumb(pathname: string): string {
  for (const [path, label] of Object.entries(breadcrumbMap)) {
    if (pathname === path || pathname.startsWith(path + "/")) {
      return label;
    }
  }
  return "工作台";
}

interface HeaderProps {
  sidebarCollapsed: boolean;
  onMenuClick: () => void;
}

export function Header({ sidebarCollapsed, onMenuClick }: HeaderProps) {
  const pathname = usePathname();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const pageTitle = getBreadcrumb(pathname);
  const { user, signOut } = useAuth();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setUserMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header
      className={cn(
        "fixed top-0 right-0 z-20 flex h-14 items-center justify-between border-b border-gray-200 bg-white px-6 transition-all duration-300",
        sidebarCollapsed ? "left-16" : "left-60",
      )}
    >
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          aria-label="打开移动端菜单"
          className="rounded-md p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <nav aria-label="面包屑" className="hidden sm:flex items-center gap-1.5 text-sm">
          <Link href="/dashboard" className="text-gray-400 hover:text-gray-600 transition-colors">
            首页
          </Link>
          <span className="text-gray-300">/</span>
          <span className="text-gray-900 font-medium">{pageTitle}</span>
        </nav>
      </div>

      <div className="flex items-center gap-2">
        <button
          aria-label="搜索"
          className="rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
        >
          <Search className="h-4 w-4" />
        </button>

        <button
          aria-label="通知"
          className="rounded-md p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
        >
          <Bell className="h-4 w-4" />
        </button>

        <div className="relative" ref={menuRef}>
          <button
            onClick={() => setUserMenuOpen(!userMenuOpen)}
            className="flex items-center gap-2 rounded-md p-1.5 text-sm text-gray-700 hover:bg-gray-100 transition-colors"
            aria-expanded={userMenuOpen}
            aria-haspopup="true"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-light text-sm font-medium text-primary-dark">
              {user?.initials || <Loader2 className="h-3 w-3 animate-spin" />}
            </div>
            <span className="hidden sm:inline text-sm font-medium">{user?.displayName || "..."}</span>
            <ChevronDown
              className={cn(
                "hidden sm:block h-3.5 w-3.5 text-gray-400 transition-transform",
                userMenuOpen && "rotate-180",
              )}
            />
          </button>

          {userMenuOpen && (
            <div className="absolute right-0 top-full mt-1 w-48 rounded-md border border-gray-200 bg-white py-1 shadow-lg animate-fade-in">
              <Link
                href="/settings"
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                onClick={() => setUserMenuOpen(false)}
              >
                <User className="h-4 w-4" />
                个人资料
              </Link>
              <Link
                href="/settings"
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                onClick={() => setUserMenuOpen(false)}
              >
                <Settings className="h-4 w-4" />
                设置
              </Link>
              <div className="my-1 border-t border-gray-100" />
              <button
                className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                onClick={() => { setUserMenuOpen(false); signOut(); }}
              >
                <LogOut className="h-4 w-4" />
                退出登录
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
