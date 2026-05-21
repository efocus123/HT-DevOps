"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface Asset {
  id: string;
  name: string;
  type: string;
  ip: string | null;
  cloudPlatform: string | null;
  status: string;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
  maintenanceLogs: any[];
}

export default function AssetDetailPage() {
  const { data: session } = useSession();
  const params = useParams();
  const assetId = params.id as string;

  const [asset, setAsset] = useState<Asset | null>(null);
  const [loading, setLoading] = useState(true);

  const role = (session?.user as any)?.role;
  const canManage = ["Ops", "Admin"].includes(role);

  useEffect(() => {
    fetchAsset();
  }, [assetId]);

  const fetchAsset = async () => {
    try {
      const response = await fetch(`/api/assets?id=${assetId}`);
      if (response.ok) {
        const data = await response.json();
        const found = data.find((a: Asset) => a.id === assetId);
        setAsset(found || null);
      }
    } catch (error) {
      console.error("获取设备信息失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const statusMap: Record<string, { label: string; color: string }> = {
    active: { label: "在线", color: "bg-green-100 text-green-800" },
    maintenance: { label: "维护中", color: "bg-yellow-100 text-yellow-800" },
    decommissioned: { label: "已下线", color: "bg-gray-100 text-gray-800" },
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-500">加载中...</div>
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-gray-500">设备不存在</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <div className="flex justify-between items-center mb-6">
            <h1 className="text-2xl font-semibold text-gray-900">
              {asset.name}
            </h1>
            <div className="space-x-3">
              {canManage && (
                <Link
                  href={`/maintenance/new?assetId=${asset.id}`}
                  className="bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700"
                >
                  记录维护
                </Link>
              )}
              <Link
                href="/assets"
                className="bg-gray-600 text-white px-4 py-2 rounded-md hover:bg-gray-700"
              >
                返回列表
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* 设备信息 */}
            <div className="lg:col-span-1">
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  设备信息
                </h2>
                <dl className="space-y-4">
                  <div>
                    <dt className="text-sm text-gray-500">设备名称</dt>
                    <dd className="mt-1 text-sm text-gray-900">{asset.name}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">设备类型</dt>
                    <dd className="mt-1 text-sm text-gray-900">{asset.type}</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">IP 地址</dt>
                    <dd className="mt-1 text-sm text-gray-900 font-mono">
                      {asset.ip || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">云平台</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {asset.cloudPlatform || "-"}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-sm text-gray-500">状态</dt>
                    <dd className="mt-1">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${
                          statusMap[asset.status]?.color ||
                          "bg-gray-100 text-gray-800"
                        }`}
                      >
                        {statusMap[asset.status]?.label || asset.status}
                      </span>
                    </dd>
                  </div>
                  {asset.remark && (
                    <div>
                      <dt className="text-sm text-gray-500">备注</dt>
                      <dd className="mt-1 text-sm text-gray-900">
                        {asset.remark}
                      </dd>
                    </div>
                  )}
                  <div>
                    <dt className="text-sm text-gray-500">创建时间</dt>
                    <dd className="mt-1 text-sm text-gray-900">
                      {new Date(asset.createdAt).toLocaleString("zh-CN")}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* 维护记录 */}
            <div className="lg:col-span-2">
              <div className="bg-white shadow rounded-lg p-6">
                <h2 className="text-lg font-medium text-gray-900 mb-4">
                  维护记录
                </h2>
                {asset.maintenanceLogs.length === 0 ? (
                  <p className="text-gray-500 text-sm">暂无维护记录</p>
                ) : (
                  <div className="space-y-4">
                    {asset.maintenanceLogs.map((log: any) => (
                      <div key={log.id} className="border rounded-lg p-4">
                        <div className="flex justify-between items-start mb-2">
                          <div className="flex space-x-2">
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-full bg-blue-100 text-blue-800`}
                            >
                              {typeLabels[log.maintenanceType] ||
                                log.maintenanceType}
                            </span>
                            <span
                              className={`px-2 py-1 text-xs font-medium rounded-full ${
                                log.result === "success"
                                  ? "bg-green-100 text-green-800"
                                  : log.result === "partial"
                                  ? "bg-yellow-100 text-yellow-800"
                                  : "bg-red-100 text-red-800"
                              }`}
                            >
                              {resultLabels[log.result] || log.result}
                            </span>
                          </div>
                          <span className="text-xs text-gray-500">
                            {new Date(log.createdAt).toLocaleString("zh-CN")}
                          </span>
                        </div>
                        <p className="text-sm text-gray-900 mb-2">
                          {log.content}
                        </p>
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>耗时: {log.durationMinutes} 分钟</span>
                          <span>维护人员: {log.user?.name || "-"}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
