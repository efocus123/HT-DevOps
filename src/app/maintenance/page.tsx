"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";

interface MaintenanceLog {
  id: string;
  assetId: string;
  userId: string;
  maintenanceType: string;
  content: string;
  result: string;
  durationMinutes: number;
  attachments: string | null;
  createdAt: string;
  asset: {
    id: string;
    name: string;
    type: string;
    ip: string | null;
  };
  user: {
    id: string;
    name: string;
  };
}

export default function MaintenancePage() {
  const { data: session } = useSession();
  const [logs, setLogs] = useState<MaintenanceLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({
    type: "",
    assetId: "",
  });

  useEffect(() => {
    fetchMaintenanceLogs();
  }, [filter]);

  const fetchMaintenanceLogs = async () => {
    try {
      const params = new URLSearchParams();
      if (filter.type) params.append("type", filter.type);
      if (filter.assetId) params.append("assetId", filter.assetId);

      const response = await fetch(`/api/maintenance?${params}`);
      if (response.ok) {
        const data = await response.json();
        setLogs(data);
      }
    } catch (error) {
      console.error("获取维护记录失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const typeMap: Record<string, { label: string; color: string }> = {
    remote: { label: "远程维护", color: "bg-blue-100 text-blue-800" },
    onsite: { label: "现场维护", color: "bg-purple-100 text-purple-800" },
    emergency: { label: "紧急维护", color: "bg-red-100 text-red-800" },
  };

  const resultMap: Record<string, { label: string; color: string }> = {
    success: { label: "成功", color: "bg-green-100 text-green-800" },
    partial: { label: "部分成功", color: "bg-yellow-100 text-yellow-800" },
    failed: { label: "失败", color: "bg-red-100 text-red-800" },
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-semibold text-gray-900">维护记录</h1>
            <Link
              href="/maintenance/new"
              className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
            >
              添加维护记录
            </Link>
          </div>

          {/* 筛选器 */}
          <div className="bg-white shadow rounded-lg p-4 mb-6">
            <div className="flex space-x-4">
              <select
                value={filter.type}
                onChange={(e) => setFilter({ ...filter, type: e.target.value })}
                className="px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="">所有类型</option>
                <option value="remote">远程维护</option>
                <option value=" onsite">现场维护</option>
                <option value="emergency">紧急维护</option>
              </select>
            </div>
          </div>

          {/* 维护记录列表 */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    设备
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    维护类型
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    维护内容
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    结果
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    耗时
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    维护人员
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    时间
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    操作
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-4 text-center text-gray-500">
                      暂无维护记录
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <Link
                          href={`/assets/${log.assetId}`}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          {log.asset.name}
                        </Link>
                        <p className="text-xs text-gray-500 mt-1">
                          {log.asset.type} {log.asset.ip && `| ${log.asset.ip}`}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            typeMap[log.maintenanceType]?.color ||
                            "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {typeMap[log.maintenanceType]?.label ||
                            log.maintenanceType}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-gray-900 line-clamp-2">
                          {log.content}
                        </p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            resultMap[log.result]?.color ||
                            "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {resultMap[log.result]?.label || log.result}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {log.durationMinutes} 分钟
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {log.user.name}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(log.createdAt).toLocaleDateString("zh-CN")}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <Link
                          href={`/maintenance/${log.id}`}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          详情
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
