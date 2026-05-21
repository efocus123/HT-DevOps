import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const tenantId = (session.user as any).tenantId;
  const role = (session.user as any).role;

  // 获取统计数据
  const [
    pendingRequirements,
    inProgressTasks,
    todayWorklogs,
    totalAssets,
  ] = await Promise.all([
    prisma.requirement.count({
      where: { tenantId, status: { in: ["pending", "solution_pending"] } },
    }),
    prisma.task.count({
      where: { tenantId, status: "in_progress" },
    }),
    prisma.worklog.aggregate({
      where: {
        tenantId,
        workDate: {
          gte: new Date(new Date().setHours(0, 0, 0, 0)),
        },
      },
      _sum: { hours: true },
    }),
    prisma.asset.count({
      where: { tenantId, status: "active" },
    }),
  ]);

  const stats = [
    {
      label: "待处理需求",
      value: pendingRequirements,
      href: "/requirements",
      color: "bg-yellow-500",
    },
    {
      label: "进行中任务",
      value: inProgressTasks,
      href: "/tasks",
      color: "bg-blue-500",
    },
    {
      label: "今日工时",
      value: todayWorklogs._sum.hours || 0,
      href: "/worklogs",
      color: "bg-green-500",
    },
    {
      label: "在线设备",
      value: totalAssets,
      href: "/assets",
      color: "bg-purple-500",
    },
  ];

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h1 className="text-2xl font-semibold text-gray-900 mb-6">
            欢迎回来，{session.user?.name}
          </h1>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <Link
                key={stat.label}
                href={stat.href}
                className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow"
              >
                <div className="p-5">
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <div
                        className={`${stat.color} rounded-md p-3 text-white`}
                      >
                        <svg
                          className="h-6 w-6"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                          />
                        </svg>
                      </div>
                    </div>
                    <div className="ml-5 w-0 flex-1">
                      <dl>
                        <dt className="text-sm font-medium text-gray-500 truncate">
                          {stat.label}
                        </dt>
                        <dd className="text-lg font-semibold text-gray-900">
                          {stat.value}
                        </dd>
                      </dl>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                快捷操作
              </h2>
              <div className="space-y-3">
                {(role === "Client" || role === "Admin" || role === "PM") && (
                  <Link
                    href="/requirements/new"
                    className="block p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <span className="font-medium">提交新需求</span>
                    <p className="text-sm text-gray-500 mt-1">
                      提交新的开发需求，等待PM制定方案
                    </p>
                  </Link>
                )}
                {(role === "Developer" || role === "OPC") && (
                  <Link
                    href="/worklogs/new"
                    className="block p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <span className="font-medium">记录工时</span>
                    <p className="text-sm text-gray-500 mt-1">
                      为今天的任务记录工时
                    </p>
                  </Link>
                )}
                {(role === "Ops" || role === "Admin") && (
                  <Link
                    href="/assets"
                    className="block p-3 border rounded-lg hover:bg-gray-50"
                  >
                    <span className="font-medium">设备管理</span>
                    <p className="text-sm text-gray-500 mt-1">
                      查看和管理设备资产
                    </p>
                  </Link>
                )}
              </div>
            </div>

            <div className="bg-white shadow rounded-lg p-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                最近动态
              </h2>
              <p className="text-gray-500 text-sm">暂无最近动态</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
