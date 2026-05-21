"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

interface OverviewStats {
  year: number;
  requirements: {
    total: number;
    completed: number;
    completionRate: number;
  };
  tasks: {
    total: number;
    completed: number;
    completionRate: number;
  };
  worklog: {
    totalHours: number;
    totalManDays: number;
  };
  maintenance: {
    total: number;
  };
  assets: {
    total: number;
    active: number;
  };
}

interface WorklogStats {
  year: number;
  monthly: any[];
  byUser: any[];
  byTask: any[];
}

interface RequirementStats {
  year: number;
  byStatus: any[];
  byPriority: any[];
  monthly: any[];
}

interface TaskStats {
  year: number;
  byStatus: any[];
  monthly: any[];
  completionRate: number;
  estimationAccuracy: any[];
}

interface MaintenanceStats {
  year: number;
  byType: any[];
  byResult: any[];
  byAsset: any[];
  monthly: any[];
}

export default function ReportsPage() {
  const { data: session } = useSession();
  const [activeTab, setActiveTab] = useState("overview");
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [loading, setLoading] = useState(true);

  const [overviewStats, setOverviewStats] = useState<OverviewStats | null>(
    null
  );
  const [worklogStats, setWorklogStats] = useState<WorklogStats | null>(null);
  const [requirementStats, setRequirementStats] =
    useState<RequirementStats | null>(null);
  const [taskStats, setTaskStats] = useState<TaskStats | null>(null);
  const [maintenanceStats, setMaintenanceStats] =
    useState<MaintenanceStats | null>(null);

  useEffect(() => {
    fetchStats();
  }, [activeTab, year]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const response = await fetch(
        `/api/reports?type=${activeTab}&year=${year}`
      );
      if (response.ok) {
        const data = await response.json();
        switch (activeTab) {
          case "overview":
            setOverviewStats(data);
            break;
          case "worklog":
            setWorklogStats(data);
            break;
          case "requirement":
            setRequirementStats(data);
            break;
          case "task":
            setTaskStats(data);
            break;
          case "maintenance":
            setMaintenanceStats(data);
            break;
        }
      }
    } catch (error) {
      console.error("获取统计数据失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "overview", label: "概览" },
    { id: "worklog", label: "工时统计" },
    { id: "requirement", label: "需求统计" },
    { id: "task", label: "任务统计" },
    { id: "maintenance", label: "维护统计" },
  ];

  const statusLabels: Record<string, string> = {
    pending: "待处理",
    solution_pending: "待制定方案",
    solution_confirmed: "方案已确认",
    in_progress: "开发中",
    completed: "已完成",
    todo: "待开始",
    done: "已完成",
    draft: "草稿",
    confirmed: "已确认",
    paid: "已支付",
  };

  const priorityLabels: Record<string, string> = {
    low: "低",
    medium: "中",
    high: "高",
    urgent: "紧急",
  };

  const typeLabels: Record<string, string> = {
    remote: "远程维护",
    onsite: "现场维护",
    emergency: "紧急维护",
  };

  const resultLabels: Record<string, string> = {
    success: "成功",
    partial: "部分成功",
    failed: "失败",
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-semibold text-gray-900">
              报表与统计
            </h1>
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            >
              {[2024, 2025, 2026, 2027].map((y) => (
                <option key={y} value={y}>
                  {y} 年
                </option>
              ))}
            </select>
          </div>

          {/* 标签页 */}
          <div className="border-b border-gray-200 mb-6">
            <nav className="-mb-px flex space-x-8">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? "border-blue-500 text-blue-600"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </nav>
          </div>

          {loading ? (
            <div className="text-center py-12 text-gray-500">加载中...</div>
          ) : (
            <>
              {/* 概览统计 */}
              {activeTab === "overview" && overviewStats && (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-sm font-medium text-gray-500">
                      需求总数
                    </h3>
                    <p className="mt-2 text-3xl font-semibold text-gray-900">
                      {overviewStats.requirements.total}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      完成率: {overviewStats.requirements.completionRate}%
                    </p>
                  </div>
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-sm font-medium text-gray-500">
                      任务总数
                    </h3>
                    <p className="mt-2 text-3xl font-semibold text-gray-900">
                      {overviewStats.tasks.total}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      完成率: {overviewStats.tasks.completionRate}%
                    </p>
                  </div>
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-sm font-medium text-gray-500">
                      总工时
                    </h3>
                    <p className="mt-2 text-3xl font-semibold text-gray-900">
                      {overviewStats.worklog.totalHours.toFixed(1)}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      {overviewStats.worklog.totalManDays} 人天
                    </p>
                  </div>
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-sm font-medium text-gray-500">
                      设备资产
                    </h3>
                    <p className="mt-2 text-3xl font-semibold text-gray-900">
                      {overviewStats.assets.total}
                    </p>
                    <p className="mt-1 text-sm text-gray-500">
                      在线: {overviewStats.assets.active}
                    </p>
                  </div>
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-sm font-medium text-gray-500">
                      维护记录
                    </h3>
                    <p className="mt-2 text-3xl font-semibold text-gray-900">
                      {overviewStats.maintenance.total}
                    </p>
                  </div>
                </div>
              )}

              {/* 工时统计 */}
              {activeTab === "worklog" && worklogStats && (
                <div className="space-y-6">
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      按人员统计
                    </h3>
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            人员
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            角色
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            工时（小时）
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            人天
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            记录数
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {worklogStats.byUser.map((stat) => (
                          <tr key={stat.userId}>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {stat.userName}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {stat.userRole}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {stat.totalHours.toFixed(1)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {stat.totalManDays}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {stat.worklogCount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      按任务统计
                    </h3>
                    <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            任务
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            工时（小时）
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            人天
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            记录数
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {worklogStats.byTask.map((stat) => (
                          <tr key={stat.taskId}>
                            <td className="px-6 py-4 text-sm text-gray-900">
                              {stat.taskTitle}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {stat.totalHours.toFixed(1)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                              {stat.totalManDays}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {stat.worklogCount}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* 需求统计 */}
              {activeTab === "requirement" && requirementStats && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div className="bg-white shadow rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">
                        按状态分布
                      </h3>
                      <div className="space-y-3">
                        {requirementStats.byStatus.map((stat) => (
                          <div
                            key={stat.status}
                            className="flex justify-between items-center"
                          >
                            <span className="text-sm text-gray-600">
                              {statusLabels[stat.status] || stat.status}
                            </span>
                            <span className="text-sm font-medium text-gray-900">
                              {stat.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="bg-white shadow rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">
                        按优先级分布
                      </h3>
                      <div className="space-y-3">
                        {requirementStats.byPriority.map((stat) => (
                          <div
                            key={stat.priority}
                            className="flex justify-between items-center"
                          >
                            <span className="text-sm text-gray-600">
                              {priorityLabels[stat.priority] || stat.priority}
                            </span>
                            <span className="text-sm font-medium text-gray-900">
                              {stat.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* 任务统计 */}
              {activeTab === "task" && taskStats && (
                <div className="space-y-6">
                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      任务完成率
                    </h3>
                    <div className="flex items-center">
                      <div className="flex-1 bg-gray-200 rounded-full h-4">
                        <div
                          className="bg-blue-600 h-4 rounded-full"
                          style={{ width: `${taskStats.completionRate}%` }}
                        />
                      </div>
                      <span className="ml-4 text-2xl font-semibold text-gray-900">
                        {taskStats.completionRate}%
                      </span>
                    </div>
                  </div>

                  <div className="bg-white shadow rounded-lg p-6">
                    <h3 className="text-lg font-medium text-gray-900 mb-4">
                      按状态分布
                    </h3>
                    <div className="space-y-3">
                      {taskStats.byStatus.map((stat) => (
                        <div
                          key={stat.status}
                          className="flex justify-between items-center"
                        >
                          <span className="text-sm text-gray-600">
                            {statusLabels[stat.status] || stat.status}
                          </span>
                          <span className="text-sm font-medium text-gray-900">
                            {stat.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {taskStats.estimationAccuracy.length > 0 && (
                    <div className="bg-white shadow rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">
                        工时预估偏差（最近完成的任务）
                      </h3>
                      <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              任务
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              预估（小时）
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              实际（小时）
                            </th>
                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                              偏差
                            </th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {taskStats.estimationAccuracy.map((stat) => (
                            <tr key={stat.taskId}>
                              <td className="px-6 py-4 text-sm text-gray-900">
                                {stat.taskTitle}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {stat.estimatedHours}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                {stat.actualHours.toFixed(1)}
                              </td>
                              <td className="px-6 py-4 whitespace-nowrap text-sm">
                                <span
                                  className={
                                    stat.deviation > 0
                                      ? "text-red-600"
                                      : stat.deviation < 0
                                      ? "text-green-600"
                                      : "text-gray-900"
                                  }
                                >
                                  {stat.deviation > 0 ? "+" : ""}
                                  {stat.deviation}%
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}

              {/* 维护统计 */}
              {activeTab === "maintenance" && maintenanceStats && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
                    <div className="bg-white shadow rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">
                        按维护类型
                      </h3>
                      <div className="space-y-3">
                        {maintenanceStats.byType.map((stat) => (
                          <div
                            key={stat.type}
                            className="flex justify-between items-center"
                          >
                            <span className="text-sm text-gray-600">
                              {typeLabels[stat.type] || stat.type}
                            </span>
                            <span className="text-sm font-medium text-gray-900">
                              {stat.count} 次 / {stat.totalHours} 小时
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="bg-white shadow rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">
                        按维护结果
                      </h3>
                      <div className="space-y-3">
                        {maintenanceStats.byResult.map((stat) => (
                          <div
                            key={stat.result}
                            className="flex justify-between items-center"
                          >
                            <span className="text-sm text-gray-600">
                              {resultLabels[stat.result] || stat.result}
                            </span>
                            <span className="text-sm font-medium text-gray-900">
                              {stat.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="bg-white shadow rounded-lg p-6">
                      <h3 className="text-lg font-medium text-gray-900 mb-4">
                        维护最多的设备
                      </h3>
                      <div className="space-y-3">
                        {maintenanceStats.byAsset.slice(0, 5).map((stat) => (
                          <div
                            key={stat.assetId}
                            className="flex justify-between items-center"
                          >
                            <span className="text-sm text-gray-600">
                              {stat.assetName}
                            </span>
                            <span className="text-sm font-medium text-gray-900">
                              {stat.maintenanceCount} 次
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
