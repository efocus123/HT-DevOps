import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function WorklogsPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const tenantId = (session.user as any).tenantId;
  const userId = (session.user as any).id;
  const role = (session.user as any).role;

  // 根据角色过滤工时记录
  const whereCondition: any = { tenantId };
  if (role === "Developer" || role === "OPC") {
    whereCondition.userId = userId;
  }

  const worklogs = await prisma.worklog.findMany({
    where: whereCondition,
    include: {
      task: { select: { id: true, title: true } },
      user: { select: { id: true, name: true } },
    },
    orderBy: { workDate: "desc" },
    take: 100,
  });

  // 按日期分组统计
  const dailyStats = await prisma.worklog.groupBy({
    by: ["workDate"],
    where: whereCondition,
    _sum: { hours: true },
    orderBy: { workDate: "desc" },
    take: 30,
  });

  // 总工时统计
  const totalHours = await prisma.worklog.aggregate({
    where: whereCondition,
    _sum: { hours: true },
  });

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-semibold text-gray-900">工时记录</h1>
            <Link
              href="/worklogs/new"
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              记录工时
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* 统计卡片 */}
            <div className="lg:col-span-1">
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  工时统计
                </h2>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                    <span className="text-gray-600">总工时</span>
                    <span className="text-2xl font-bold text-blue-600">
                      {totalHours._sum.hours?.toFixed(1) || 0} 小时
                    </span>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-2">
                      最近7天
                    </h3>
                    <div className="space-y-2">
                      {dailyStats.slice(0, 7).map((stat) => (
                        <div
                          key={stat.workDate.toISOString()}
                          className="flex justify-between text-sm"
                        >
                          <span className="text-gray-600">
                            {new Date(stat.workDate).toLocaleDateString("zh-CN", {
                              month: "2-digit",
                              day: "2-digit",
                            })}
                          </span>
                          <span className="font-medium text-gray-900">
                            {stat._sum.hours?.toFixed(1) || 0} 小时
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 工时列表 */}
            <div className="lg:col-span-2">
              <div className="bg-white shadow rounded-lg overflow-hidden">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        日期
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        任务
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        人员
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        工时
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        备注
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {worklogs.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-6 py-4 text-center text-gray-500"
                        >
                          暂无工时记录
                        </td>
                      </tr>
                    ) : (
                      worklogs.map((log) => (
                        <tr key={log.id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {new Date(log.workDate).toLocaleDateString("zh-CN")}
                          </td>
                          <td className="px-6 py-4">
                            <Link
                              href={`/tasks/${log.task.id}`}
                              className="text-blue-600 hover:text-blue-800 text-sm"
                            >
                              {log.task.title}
                            </Link>
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {log.user.name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {log.hours} 小时
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-500">
                            {log.remark || "-"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
