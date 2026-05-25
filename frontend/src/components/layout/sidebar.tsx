'use client';

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FileText,
  Upload,
  Building2,
  Settings,
  ChevronLeft,
  ChevronRight,
  ScanSearch,
  X,
  type LucideIcon,
} from "lucide-react";

interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
}

const navigation: NavItem[] = [
  { name: "工作台", href: "/dashboard", icon: LayoutDashboard },
  { name: "合同列表", href: "/contracts", icon: FileText },
  { name: "上传合同", href: "/upload", icon: Upload },
  { name: "工作空间", href: "/workspace", icon: Building2 },
  { name: "设置", href: "/settings", icon: Settings },
];

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  mobileOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ collapsed, onToggle, mobileOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  const sidebarContent = (
    <aside
      className={cn(
        "fixed top-0 left-0 z-30 flex h-screen flex-col bg-sidebar-bg transition-transform duration-300",
        collapsed ? "w-60 lg:w-16" : "w-60",
      )}
    >
      <div className="flex h-14 items-center gap-3 px-4 border-b border-sidebar-surface">
        <ScanSearch className="h-6 w-6 text-primary flex-shrink-0" />
        <span
          className={cn(
            "text-white font-semibold text-lg transition-opacity",
            collapsed && "lg:opacity-0 lg:w-0 lg:overflow-hidden",
          )}
        >
          ContractScan
        </span>
        <button
          onClick={onClose}
          aria-label="关闭菜单"
          className="ml-auto rounded p-1 text-sidebar-text-muted hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-2 py-4">
        {navigation.map((item) => {
          const isActive =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                isActive
                  ? "bg-sidebar-active text-white"
                  : "text-sidebar-text hover:bg-sidebar-hover hover:text-white",
              )}
            >
              <item.icon className="h-5 w-5 flex-shrink-0" />
              <span
                className={cn(
                  "transition-opacity",
                  collapsed && "lg:opacity-0 lg:w-0 lg:overflow-hidden",
                )}
              >
                {item.name}
              </span>
            </Link>
          );
        })}
      </nav>

      <button
        onClick={onToggle}
        aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"}
        className="hidden lg:flex items-center justify-center h-10 border-t border-sidebar-surface text-sidebar-text-muted hover:text-sidebar-text transition-colors"
      >
        {collapsed ? (
          <ChevronRight className="h-4 w-4" />
        ) : (
          <ChevronLeft className="h-4 w-4" />
        )}
      </button>
    </aside>
  );

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-20 bg-black/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Desktop: always visible */}
      <div className="hidden lg:block">{sidebarContent}</div>

      {/* Mobile: overlay */}
      <div
        className={cn(
          "lg:hidden",
          mobileOpen ? "visible" : "invisible",
        )}
      >
        <div
          className={cn(
            "transition-transform duration-300",
            mobileOpen ? "translate-x-0" : "-translate-x-full",
          )}
        >
          {sidebarContent}
        </div>
      </div>
    </>
  );
}
