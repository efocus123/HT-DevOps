import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function RequirementsPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const tenantId = (session.user as any).tenantId;
  const role = (session.user as any).role;

  const requirements = await prisma.requirement.findMany({
    where: { tenantId },
    include: {
      client: { select: { name: true, email: true } },
      solutions: { select: { id: true, status: true, estimatedManDays: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const statusMap: Record<string, { label: string; color: string }> = {
    pending: { label: "待处理", color: "bg-yellow-100 text-yellow-800" },
    solution_pending: { label: "待制定方案", color: "bg-blue-100 text-blue-800" },
    solution_confirmed: { label: "方案已确认", color: "bg-green-100 text-green-800" },
    in_progress: { label: "开发中", color: "bg-purple-100 text-purple-800" },
    completed: { label: "已完成", color: "bg-gray-100 text-gray-800" },
  };

  const priorityMap: Record<string, { label: string; color: string }> = {
    low: { label: "低", color: "bg-gray-100 text-gray-800" },
    medium: { label: "中", color: "bg-blue-100 text-blue-800" },
    high: { label: "高", color: "bg-orange-100 text-orange-800" },
    urgent: { label: "紧急", color: "bg-red-100 text-red-800" },
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-semibold text-gray-900">需求管理</h1>
            {(role === "Client" || role === "Admin" || role === "PM") && (
              <Link
                href="/requirements/new"
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
              >
                提交新需求
              </Link>
            )}
          </div>

          <div className="bg-white shadow rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    需求标题
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    提交人
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    优先级
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    状态
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    方案
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    创建时间
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {requirements.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-4 text-center text-gray-500">
                      暂无需求记录
                    </td>
                  </tr>
                ) : (
                  requirements.map((req) => (
                    <tr key={req.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <Link
                          href={`/requirements/${req.id}`}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          {req.title}
                        </Link>
                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                          {req.description}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {req.client.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            priorityMap[req.priority]?.color || "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {priorityMap[req.priority]?.label || req.priority}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            statusMap[req.status]?.color || "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {statusMap[req.status]?.label || req.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {req.solutions.length > 0 ? (
                          <span className="text-green-600">已有方案</span>
                        ) : (
                          <span className="text-gray-400">待制定</span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(req.createdAt).toLocaleDateString("zh-CN")}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <Link
                          href={`/requirements/${req.id}`}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          查看
                        </Link>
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
  );
}
