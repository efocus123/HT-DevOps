"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";

interface NavigationProps {
  user: {
    name?: string | null;
    email?: string | null;
    role?: string;
    tenantName?: string;
  };
}

const menuItems = [
  {
    label: "仪表盘",
    href: "/dashboard",
    roles: ["Admin", "PM", "Developer", "Ops", "Finance", "Client", "OPC"],
  },
  {
    label: "需求管理",
    href: "/requirements",
    roles: ["Admin", "PM", "Client"],
  },
  {
    label: "任务管理",
    href: "/tasks",
    roles: ["Admin", "PM", "Developer", "OPC"],
  },
  {
    label: "工时记录",
    href: "/worklogs",
    roles: ["Admin", "PM", "Developer", "OPC", "Finance"],
  },
  {
    label: "设备资产",
    href: "/assets",
    roles: ["Admin", "Ops"],
  },
  {
    label: "维护记录",
    href: "/maintenance",
    roles: ["Admin", "Ops"],
  },
  {
    label: "季度结算",
    href: "/settlements",
    roles: ["Admin", "Finance"],
  },
  {
    label: "报表统计",
    href: "/reports",
    roles: ["Admin", "PM", "Finance"],
  },
];

export function Navigation({ user }: NavigationProps) {
  const pathname = usePathname();
  const userRole = user.role || "";

  const filteredMenu = menuItems.filter((item) =>
    item.roles.includes(userRole)
  );

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <Link href="/dashboard" className="text-xl font-bold text-blue-600">
                HT-DevOps
              </Link>
            </div>
            <div className="hidden sm:ml-6 sm:flex sm:space-x-8">
              {filteredMenu.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${
                      isActive
                        ? "border-blue-500 text-gray-900"
                        : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
          <div className="flex items-center">
            <div className="flex-shrink-0">
              <span className="text-sm text-gray-500 mr-4">
                {user.tenantName} | {user.role}
              </span>
            </div>
            <div className="ml-3 relative">
              <div className="flex items-center space-x-4">
                <span className="text-sm font-medium text-gray-700">
                  {user.name}
                </span>
                <button
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="text-sm text-gray-500 hover:text-gray-700"
                >
                  退出
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
