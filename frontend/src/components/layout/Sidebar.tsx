import { useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { cn } from "@/lib/utils";
import {
  Home,
  FileText,
  TrendingUp,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";

export const Sidebar = () => {
  const location = useLocation();
  const params = useParams<{ fileId: string }>();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const fileId = params.fileId;

  // Navigation items
  const navItems = [
    {
      label: "Bảng điều khiển",
      href: "/dashboard",
      icon: Home,
      alwaysShow: true,
    },
    {
      label: "Tổng quan phân tích",
      href: `/dashboard/${fileId}`,
      icon: Home,
      requiresFileId: true,
    },
    {
      label: "Bản ghi",
      href: `/dashboard/${fileId}/records`,
      icon: FileText,
      requiresFileId: true,
    },
    {
      label: "Dự báo",
      href: `/dashboard/${fileId}/forecast`,
      icon: TrendingUp,
      requiresFileId: true,
    },
  ];

  const pathname = location.pathname;

  const getBestMatchHref = () => {
    const candidates = navItems
      .filter((it) => !(it.requiresFileId && !fileId))
      .map((it) => it.href)
      .filter((href) => {
        if (href === "/dashboard") return pathname === "/dashboard";
        return pathname === href || pathname.startsWith(href + "/");
      });

    candidates.sort((a, b) => b.length - a.length);
    return candidates[0] ?? "";
  };

  const bestMatchHref = getBestMatchHref();

  return (
    <aside
      className={cn(
        "border-r bg-gray-50 min-h-screen transition-all duration-300 ease-in-out",
        isCollapsed ? "w-16" : "w-64"
      )}
    >
      <div className="p-4">
        <div
          className={cn(
            "mb-4 flex items-center",
            isCollapsed ? "justify-center" : "justify-between"
          )}
        >
          {/* Section title */}
          {!isCollapsed && (
            <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wider">
              Điều hướng
            </h2>
          )}

          {/* Toggle button */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="h-8 w-8"
            title={isCollapsed ? "Mở rộng" : "Thu gọn"}
          >
            {isCollapsed ? (
              <PanelLeftOpen className="h-5 w-5" />
            ) : (
              <PanelLeftClose className="h-5 w-5" />
            )}
          </Button>
        </div>

        {/* Separator for collapsed state */}
        {isCollapsed && <Separator className="mb-4" />}

        <nav className="space-y-2">
          {navItems.map((item) => {
            if (item.requiresFileId && !fileId) {
              return null;
            }

            // Active state using startsWith()
            const isActive = item.href === bestMatchHref;

            const Icon = item.icon;

            return (
              <Link
                key={item.label}
                to={item.href}
                className={cn(
                  "flex items-center rounded-md text-sm font-medium transition-colors",
                  isCollapsed ? "justify-center p-2" : "gap-3 px-3 py-2",
                  isActive
                    ? "bg-primary text-white"
                    : "text-gray-700 hover:bg-gray-200"
                )}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 flex-shrink-0" />
                {!isCollapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
};
