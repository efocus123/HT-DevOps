import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// 获取统计数据
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const { searchParams } = new URL(request.url);
  const reportType = searchParams.get("type") || "overview";
  const year = searchParams.get("year") || new Date().getFullYear().toString();

  const startDate = new Date(parseInt(year), 0, 1);
  const endDate = new Date(parseInt(year), 11, 31, 23, 59, 59);

  switch (reportType) {
    case "overview":
      return await getOverviewStats(tenantId, startDate, endDate);
    case "worklog":
      return await getWorklogStats(tenantId, startDate, endDate);
    case "requirement":
      return await getRequirementStats(tenantId, startDate, endDate);
    case "task":
      return await getTaskStats(tenantId, startDate, endDate);
    case "maintenance":
      return await getMaintenanceStats(tenantId, startDate, endDate);
    default:
      return NextResponse.json({ error: "无效的报表类型" }, { status: 400 });
  }
}

// 概览统计
async function getOverviewStats(
  tenantId: string,
  startDate: Date,
  endDate: Date
) {
  const [
    totalRequirements,
    completedRequirements,
    totalTasks,
    completedTasks,
    totalWorklogHours,
    totalMaintenanceLogs,
    totalAssets,
    activeAssets,
  ] = await Promise.all([
    prisma.requirement.count({
      where: { tenantId, createdAt: { gte: startDate, lte: endDate } },
    }),
    prisma.requirement.count({
      where: {
        tenantId,
        status: "completed",
        createdAt: { gte: startDate, lte: endDate },
      },
    }),
    prisma.task.count({
      where: { tenantId, createdAt: { gte: startDate, lte: endDate } },
    }),
    prisma.task.count({
      where: {
        tenantId,
        status: "done",
        createdAt: { gte: startDate, lte: endDate },
      },
    }),
    prisma.worklog.aggregate({
      where: {
        tenantId,
        workDate: { gte: startDate, lte: endDate },
      },
      _sum: { hours: true },
    }),
    prisma.maintenanceLog.count({
      where: { tenantId, createdAt: { gte: startDate, lte: endDate } },
    }),
    prisma.asset.count({ where: { tenantId } }),
    prisma.asset.count({ where: { tenantId, status: "active" } }),
  ]);

  return NextResponse.json({
    year: startDate.getFullYear(),
    requirements: {
      total: totalRequirements,
      completed: completedRequirements,
      completionRate:
        totalRequirements > 0
          ? Math.round((completedRequirements / totalRequirements) * 100)
          : 0,
    },
    tasks: {
      total: totalTasks,
      completed: completedTasks,
      completionRate:
        totalTasks > 0
          ? Math.round((completedTasks / totalTasks) * 100)
          : 0,
    },
    worklog: {
      totalHours: totalWorklogHours._sum.hours || 0,
      totalManDays: Math.round(((totalWorklogHours._sum.hours || 0) / 8) * 100) / 100,
    },
    maintenance: {
      total: totalMaintenanceLogs,
    },
    assets: {
      total: totalAssets,
      active: activeAssets,
    },
  });
}

// 工时统计
async function getWorklogStats(
  tenantId: string,
  startDate: Date,
  endDate: Date
) {
  // 按月统计工时
  const monthlyStats = await prisma.$queryRaw`
    SELECT
      strftime('%m', workDate) as month,
      SUM(hours) as totalHours,
      COUNT(DISTINCT userId) as userCount
    FROM Worklog
    WHERE tenantId = ${tenantId}
      AND workDate >= ${startDate}
      AND workDate <= ${endDate}
    GROUP BY strftime('%m', workDate)
    ORDER BY month
  `;

  // 按人员统计工时
  const userStats = await prisma.worklog.groupBy({
    by: ["userId"],
    where: {
      tenantId,
      workDate: { gte: startDate, lte: endDate },
    },
    _sum: { hours: true },
    _count: { id: true },
  });

  // 获取用户信息
  const userIds = userStats.map((stat) => stat.userId);
  const users = await prisma.user.findMany({
    where: { id: { in: userIds } },
    select: { id: true, name: true, role: true },
  });

  const userStatsWithInfo = userStats.map((stat) => {
    const user = users.find((u) => u.id === stat.userId);
    return {
      userId: stat.userId,
      userName: user?.name || "未知",
      userRole: user?.role || "未知",
      totalHours: stat._sum.hours || 0,
      totalManDays: Math.round(((stat._sum.hours || 0) / 8) * 100) / 100,
      worklogCount: stat._count.id,
    };
  });

  // 按任务统计工时
  const taskStats = await prisma.worklog.groupBy({
    by: ["taskId"],
    where: {
      tenantId,
      workDate: { gte: startDate, lte: endDate },
    },
    _sum: { hours: true },
    _count: { id: true },
  });

  const taskIds = taskStats.map((stat) => stat.taskId);
  const tasks = await prisma.task.findMany({
    where: { id: { in: taskIds } },
    select: { id: true, title: true },
  });

  const taskStatsWithInfo = taskStats.map((stat) => {
    const task = tasks.find((t) => t.id === stat.taskId);
    return {
      taskId: stat.taskId,
      taskTitle: task?.title || "未知",
      totalHours: stat._sum.hours || 0,
      totalManDays: Math.round(((stat._sum.hours || 0) / 8) * 100) / 100,
      worklogCount: stat._count.id,
    };
  });

  return NextResponse.json({
    year: startDate.getFullYear(),
    monthly: monthlyStats,
    byUser: userStatsWithInfo.sort((a, b) => b.totalHours - a.totalHours),
    byTask: taskStatsWithInfo.sort((a, b) => b.totalHours - a.totalHours),
  });
}

// 需求统计
async function getRequirementStats(
  tenantId: string,
  startDate: Date,
  endDate: Date
) {
  // 按状态统计
  const statusStats = await prisma.requirement.groupBy({
    by: ["status"],
    where: {
      tenantId,
      createdAt: { gte: startDate, lte: endDate },
    },
    _count: { id: true },
  });

  // 按优先级统计
  const priorityStats = await prisma.requirement.groupBy({
    by: ["priority"],
    where: {
      tenantId,
      createdAt: { gte: startDate, lte: endDate },
    },
    _count: { id: true },
  });

  // 按月统计
  const monthlyStats = await prisma.$queryRaw`
    SELECT
      strftime('%m', createdAt) as month,
      COUNT(*) as count
    FROM Requirement
    WHERE tenantId = ${tenantId}
      AND createdAt >= ${startDate}
      AND createdAt <= ${endDate}
    GROUP BY strftime('%m', createdAt)
    ORDER BY month
  `;

  return NextResponse.json({
    year: startDate.getFullYear(),
    byStatus: statusStats.map((stat) => ({
      status: stat.status,
      count: stat._count.id,
    })),
    byPriority: priorityStats.map((stat) => ({
      priority: stat.priority,
      count: stat._count.id,
    })),
    monthly: monthlyStats,
  });
}

// 任务统计
async function getTaskStats(
  tenantId: string,
  startDate: Date,
  endDate: Date
) {
  // 按状态统计
  const statusStats = await prisma.task.groupBy({
    by: ["status"],
    where: {
      tenantId,
      createdAt: { gte: startDate, lte: endDate },
    },
    _count: { id: true },
  });

  // 按月统计
  const monthlyStats = await prisma.$queryRaw`
    SELECT
      strftime('%m', createdAt) as month,
      COUNT(*) as count
    FROM Task
    WHERE tenantId = ${tenantId}
      AND createdAt >= ${startDate}
      AND createdAt <= ${endDate}
    GROUP BY strftime('%m', createdAt)
    ORDER BY month
  `;

  // 任务完成率
  const totalTasks = await prisma.task.count({
    where: {
      tenantId,
      createdAt: { gte: startDate, lte: endDate },
    },
  });

  const completedTasks = await prisma.task.count({
    where: {
      tenantId,
      status: "done",
      createdAt: { gte: startDate, lte: endDate },
    },
  });

  // 预估 vs 实际工时
  const tasksWithWorklogs = await prisma.task.findMany({
    where: {
      tenantId,
      status: "done",
      createdAt: { gte: startDate, lte: endDate },
    },
    include: {
      worklogs: {
        select: { hours: true },
      },
    },
  });

  const estimationAccuracy = tasksWithWorklogs.map((task) => {
    const actualHours = task.worklogs.reduce((sum, log) => sum + log.hours, 0);
    const estimatedHours = task.estimatedManDays * 8;
    return {
      taskId: task.id,
      taskTitle: task.title,
      estimatedHours,
      actualHours,
      deviation:
        estimatedHours > 0
          ? Math.round(((actualHours - estimatedHours) / estimatedHours) * 100)
          : 0,
    };
  });

  return NextResponse.json({
    year: startDate.getFullYear(),
    byStatus: statusStats.map((stat) => ({
      status: stat.status,
      count: stat._count.id,
    })),
    monthly: monthlyStats,
    completionRate:
      totalTasks > 0
        ? Math.round((completedTasks / totalTasks) * 100)
        : 0,
    estimationAccuracy: estimationAccuracy.slice(0, 10), // 最近10个任务
  });
}

// 维护统计
async function getMaintenanceStats(
  tenantId: string,
  startDate: Date,
  endDate: Date
) {
  // 按维护类型统计
  const typeStats = await prisma.maintenanceLog.groupBy({
    by: ["maintenanceType"],
    where: {
      tenantId,
      createdAt: { gte: startDate, lte: endDate },
    },
    _count: { id: true },
    _sum: { durationMinutes: true },
  });

  // 按结果统计
  const resultStats = await prisma.maintenanceLog.groupBy({
    by: ["result"],
    where: {
      tenantId,
      createdAt: { gte: startDate, lte: endDate },
    },
    _count: { id: true },
  });

  // 按设备统计
  const assetStats = await prisma.maintenanceLog.groupBy({
    by: ["assetId"],
    where: {
      tenantId,
      createdAt: { gte: startDate, lte: endDate },
    },
    _count: { id: true },
    _sum: { durationMinutes: true },
  });

  const assetIds = assetStats.map((stat) => stat.assetId);
  const assets = await prisma.asset.findMany({
    where: { id: { in: assetIds } },
    select: { id: true, name: true, type: true },
  });

  const assetStatsWithInfo = assetStats.map((stat) => {
    const asset = assets.find((a) => a.id === stat.assetId);
    return {
      assetId: stat.assetId,
      assetName: asset?.name || "未知",
      assetType: asset?.type || "未知",
      maintenanceCount: stat._count.id,
      totalDurationMinutes: stat._sum.durationMinutes || 0,
    };
  });

  // 按月统计
  const monthlyStats = await prisma.$queryRaw`
    SELECT
      strftime('%m', createdAt) as month,
      COUNT(*) as count,
      SUM(durationMinutes) as totalMinutes
    FROM MaintenanceLog
    WHERE tenantId = ${tenantId}
      AND createdAt >= ${startDate}
      AND createdAt <= ${endDate}
    GROUP BY strftime('%m', createdAt)
    ORDER BY month
  `;

  return NextResponse.json({
    year: startDate.getFullYear(),
    byType: typeStats.map((stat) => ({
      type: stat.maintenanceType,
      count: stat._count.id,
      totalHours: Math.round(((stat._sum.durationMinutes || 0) / 60) * 100) / 100,
    })),
    byResult: resultStats.map((stat) => ({
      result: stat.result,
      count: stat._count.id,
    })),
    byAsset: assetStatsWithInfo.sort(
      (a, b) => b.maintenanceCount - a.maintenanceCount
    ),
    monthly: monthlyStats,
  });
}
