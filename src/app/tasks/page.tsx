import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function TasksPage() {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  const tenantId = (session.user as any).tenantId;
  const userId = (session.user as any).id;
  const role = (session.user as any).role;

  // 根据角色过滤任务
  const whereCondition: any = { tenantId };
  if (role === "Developer" || role === "OPC") {
    whereCondition.assigneeId = userId;
  }

  const tasks = await prisma.task.findMany({
    where: whereCondition,
    include: {
      solution: {
        include: {
          requirement: { select: { title: true } },
        },
      },
      assignee: { select: { id: true, name: true, email: true } },
      worklogs: {
        select: { hours: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const statusMap: Record<string, { label: string; color: string }> = {
    todo: { label: "待开始", color: "bg-gray-100 text-gray-800" },
    in_progress: { label: "进行中", color: "bg-blue-100 text-blue-800" },
    done: { label: "已完成", color: "bg-green-100 text-green-800" },
  };

  // 计算每个任务的实际工时
  const tasksWithActualHours = tasks.map((task) => ({
    ...task,
    actualHours: task.worklogs.reduce((sum, log) => sum + log.hours, 0),
  }));

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-semibold text-gray-900">任务管理</h1>
            {(role === "PM" || role === "Admin") && (
              <Link
                href="/tasks/new"
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
              >
                创建任务
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tasksWithActualHours.length === 0 ? (
              <div className="col-span-full bg-white shadow rounded-lg p-6 text-center text-gray-500">
                暂无任务记录
              </div>
            ) : (
              tasksWithActualHours.map((task) => (
                <div
                  key={task.id}
                  className="bg-white shadow rounded-lg p-6 hover:shadow-md transition-shadow"
                >
                  <div className="flex justify-between items-start mb-4">
                    <Link
                      href={`/tasks/${task.id}`}
                      className="text-lg font-medium text-blue-600 hover:text-blue-800"
                    >
                      {task.title}
                    </Link>
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${
                        statusMap[task.status]?.color || "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {statusMap[task.status]?.label || task.status}
                    </span>
                  </div>

                  {task.description && (
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                      {task.description}
                    </p>
                  )}

                  <div className="space-y-2 text-sm text-gray-600">
                    <div className="flex justify-between">
                      <span>所属需求：</span>
                      <span className="text-gray-900">
                        {task.solution.requirement.title}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>负责人：</span>
                      <span className="text-gray-900">
                        {task.assignee?.name || "未分配"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>预估工时：</span>
                      <span className="text-gray-900">
                        {task.estimatedManDays} 人天
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>实际工时：</span>
                      <span className="text-gray-900">
                        {task.actualHours.toFixed(1)} 小时
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t flex justify-between">
                    <Link
                      href={`/tasks/${task.id}`}
                      className="text-blue-600 hover:text-blue-800 text-sm"
                    >
                      查看详情
                    </Link>
                    {(role === "Developer" || role === "OPC") &&
                      task.assigneeId === userId &&
                      task.status !== "done" && (
                        <Link
                          href={`/worklogs/new?taskId=${task.id}`}
                          className="text-green-600 hover:text-green-800 text-sm"
                        >
                          记录工时
                        </Link>
                      )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
