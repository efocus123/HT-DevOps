"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

interface Settlement {
  id: string;
  year: number;
  quarter: number;
  totalManDays: number;
  internalManDays: number;
  opcManDays: number;
  amount: number | null;
  status: string;
  createdAt: string;
}

export default function SettlementsPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showGenerateForm, setShowGenerateForm] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [formData, setFormData] = useState({
    year: new Date().getFullYear().toString(),
    quarter: Math.ceil((new Date().getMonth() + 1) / 3).toString(),
  });

  const role = (session?.user as any)?.role;
  const canManage = ["Finance", "Admin"].includes(role);

  useEffect(() => {
    fetchSettlements();
  }, []);

  const fetchSettlements = async () => {
    try {
      const response = await fetch("/api/settlements");
      if (response.ok) {
        const data = await response.json();
        setSettlements(data);
      }
    } catch (error) {
      console.error("获取结算列表失败:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);

    try {
      const response = await fetch("/api/settlements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        alert("结算单生成成功！");
        setShowGenerateForm(false);
        fetchSettlements();
      } else {
        const data = await response.json();
        alert(data.error || "生成失败");
      }
    } catch (error) {
      alert("生成失败，请稍后重试");
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string, amount?: number) => {
    try {
      const response = await fetch("/api/settlements", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status, amount }),
      });

      if (response.ok) {
        alert("状态更新成功！");
        fetchSettlements();
      } else {
        const data = await response.json();
        alert(data.error || "更新失败");
      }
    } catch (error) {
      alert("更新失败，请稍后重试");
    }
  };

  const statusMap: Record<string, { label: string; color: string }> = {
    draft: { label: "草稿", color: "bg-gray-100 text-gray-800" },
    confirmed: { label: "已确认", color: "bg-blue-100 text-blue-800" },
    paid: { label: "已支付", color: "bg-green-100 text-green-800" },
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
            <h1 className="text-2xl font-semibold text-gray-900">季度结算</h1>
            {canManage && (
              <button
                onClick={() => setShowGenerateForm(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
              >
                生成结算单
              </button>
            )}
          </div>

          {/* 生成结算单表单 */}
          {showGenerateForm && (
            <div className="bg-white shadow rounded-lg p-6 mb-6">
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                生成季度结算单
              </h2>
              <form onSubmit={handleGenerate} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      年份
                    </label>
                    <input
                      type="number"
                      value={formData.year}
                      onChange={(e) =>
                        setFormData({ ...formData, year: e.target.value })
                      }
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      min="2020"
                      max="2030"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">
                      季度
                    </label>
                    <select
                      value={formData.quarter}
                      onChange={(e) =>
                        setFormData({ ...formData, quarter: e.target.value })
                      }
                      className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                      required
                    >
                      <option value="1">Q1 (1-3月)</option>
                      <option value="2">Q2 (4-6月)</option>
                      <option value="3">Q3 (7-9月)</option>
                      <option value="4">Q4 (10-12月)</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => setShowGenerateForm(false)}
                    className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    disabled={generating}
                    className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:opacity-50"
                  >
                    {generating ? "生成中..." : "生成"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 结算列表 */}
          <div className="bg-white shadow rounded-lg overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    结算周期
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    总人天
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    内部人天
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    OPC 人天
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    金额
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    状态
                  </th>
                  {canManage && (
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      操作
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {settlements.length === 0 ? (
                  <tr>
                    <td
                      colSpan={canManage ? 7 : 6}
                      className="px-6 py-4 text-center text-gray-500"
                    >
                      暂无结算记录
                    </td>
                  </tr>
                ) : (
                  settlements.map((settlement) => (
                    <tr key={settlement.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                        {settlement.year} 年 Q{settlement.quarter}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {settlement.totalManDays} 人天
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {settlement.internalManDays} 人天
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {settlement.opcManDays} 人天
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {settlement.amount
                          ? `¥${settlement.amount.toLocaleString()}`
                          : "-"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-1 text-xs font-medium rounded-full ${
                            statusMap[settlement.status]?.color ||
                            "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {statusMap[settlement.status]?.label ||
                            settlement.status}
                        </span>
                      </td>
                      {canManage && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                          {settlement.status === "draft" && (
                            <button
                              onClick={() => {
                                const amount = prompt("请输入结算金额（元）:");
                                if (amount) {
                                  handleUpdateStatus(
                                    settlement.id,
                                    "confirmed",
                                    parseFloat(amount)
                                  );
                                }
                              }}
                              className="text-blue-600 hover:text-blue-900"
                            >
                              确认
                            </button>
                          )}
                          {settlement.status === "confirmed" && (
                            <button
                              onClick={() =>
                                handleUpdateStatus(settlement.id, "paid")
                              }
                              className="text-green-600 hover:text-green-900"
                            >
                              标记已付
                            </button>
                          )}
                        </td>
                      )}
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
