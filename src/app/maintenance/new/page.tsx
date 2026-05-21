"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, useSearchParams } from "next/navigation";

interface Asset {
  id: string;
  name: string;
  type: string;
  ip: string | null;
}

export default function NewMaintenancePage() {
  const { data: session } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const presetAssetId = searchParams.get("assetId");

  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    assetId: presetAssetId || "",
    maintenanceType: "remote",
    content: "",
    result: "success",
    durationMinutes: "",
    attachments: [] as string[],
  });

  useEffect(() => {
    fetchAssets();
  }, []);

  const fetchAssets = async () => {
    try {
      const response = await fetch("/api/assets");
      if (response.ok) {
        const data = await response.json();
        setAssets(data);
      }
    } catch (error) {
      console.error("获取设备列表失败:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fetch("/api/maintenance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          durationMinutes: parseInt(formData.durationMinutes),
        }),
      });

      if (response.ok) {
        alert("维护记录添加成功！");
        router.push("/maintenance");
      } else {
        const data = await response.json();
        alert(data.error || "添加失败");
      }
    } catch (error) {
      alert("添加失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-3xl mx-auto py-6 sm:px-6 lg:px-8">
        <div className="px-4 py-6 sm:px-0">
          <h1 className="text-2xl font-semibold text-gray-900 mb-6">
            添加维护记录
          </h1>

          <div className="bg-white shadow rounded-lg p-6">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* 设备选择 */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  设备 *
                </label>
                <select
                  value={formData.assetId}
                  onChange={(e) =>
                    setFormData({ ...formData, assetId: e.target.value })
                  }
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">请选择设备</option>
                  {assets.map((asset) => (
                    <option key={asset.id} value={asset.id}>
                      {asset.name} ({asset.type}
                      {asset.ip ? ` | ${asset.ip}` : ""})
                    </option>
                  ))}
                </select>
              </div>

              {/* 维护类型 */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  维护类型 *
                </label>
                <select
                  value={formData.maintenanceType}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      maintenanceType: e.target.value,
                    })
                  }
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="remote">远程维护</option>
                  <option value=" onsite">现场维护</option>
                  <option value="emergency">紧急维护</option>
                </select>
              </div>

              {/* 维护内容 */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  维护内容 *
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  rows={4}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="请详细描述维护内容..."
                  required
                />
              </div>

              {/* 维护结果 */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  维护结果 *
                </label>
                <select
                  value={formData.result}
                  onChange={(e) =>
                    setFormData({ ...formData, result: e.target.value })
                  }
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="success">成功</option>
                  <option value="partial">部分成功</option>
                  <option value="failed">失败</option>
                </select>
              </div>

              {/* 耗时 */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  耗时（分钟）*
                </label>
                <input
                  type="number"
                  value={formData.durationMinutes}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      durationMinutes: e.target.value,
                    })
                  }
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  placeholder="请输入耗时分钟数"
                  min="1"
                  required
                />
              </div>

              {/* 提交按钮 */}
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => router.back()}
                  className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? "提交中..." : "提交"}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
