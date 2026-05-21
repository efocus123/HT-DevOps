import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// 获取结算列表
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const { searchParams } = new URL(request.url);
  const year = searchParams.get("year");

  const where: any = { tenantId };
  if (year) {
    where.year = parseInt(year);
  }

  const settlements = await prisma.quarterlySettlement.findMany({
    where,
    orderBy: [{ year: "desc" }, { quarter: "desc" }],
  });

  return NextResponse.json(settlements);
}

// 生成季度结算单
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const userId = (session.user as any).id;
  const role = (session.user as any).role;

  // 只有财务和管理员可以生成结算单
  if (!["Finance", "Admin"].includes(role)) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();
  const { year, quarter } = body;

  if (!year || !quarter) {
    return NextResponse.json(
      { error: "年份和季度不能为空" },
      { status: 400 }
    );
  }

  // 检查是否已存在该季度的结算单
  const existing = await prisma.quarterlySettlement.findFirst({
    where: {
      tenantId,
      year: parseInt(year),
      quarter: parseInt(quarter),
    },
  });

  if (existing) {
    return NextResponse.json(
      { error: "该季度结算单已存在" },
      { status: 400 }
    );
  }

  // 计算季度的起止日期
  const startDate = new Date(parseInt(year), (parseInt(quarter) - 1) * 3, 1);
  const endDate = new Date(parseInt(year), parseInt(quarter) * 3, 0, 23, 59, 59);

  // 统计该季度的工时
  const worklogs = await prisma.worklog.findMany({
    where: {
      tenantId,
      workDate: {
        gte: startDate,
        lte: endDate,
      },
    },
    include: {
      user: {
        select: { id: true, role: true },
      },
    },
  });

  // 计算总工时（小时转人天，8小时=1人天）
  const totalHours = worklogs.reduce((sum, log) => sum + log.hours, 0);
  const totalManDays = totalHours / 8;

  // 区分内部和OPC工时
  const internalHours = worklogs
    .filter((log) => log.user.role !== "OPC")
    .reduce((sum, log) => sum + log.hours, 0);
  const opcHours = worklogs
    .filter((log) => log.user.role === "OPC")
    .reduce((sum, log) => sum + log.hours, 0);

  const internalManDays = internalHours / 8;
  const opcManDays = opcHours / 8;

  // 创建结算单
  const settlement = await prisma.quarterlySettlement.create({
    data: {
      tenantId,
      year: parseInt(year),
      quarter: parseInt(quarter),
      totalManDays: Math.round(totalManDays * 100) / 100,
      internalManDays: Math.round(internalManDays * 100) / 100,
      opcManDays: Math.round(opcManDays * 100) / 100,
      status: "draft",
    },
  });

  // 记录审计日志
  await prisma.auditLog.create({
    data: {
      tenantId,
      userId,
      action: "create",
      entity: "settlement",
      entityId: settlement.id,
      details: JSON.stringify({
        year,
        quarter,
        totalManDays,
        internalManDays,
        opcManDays,
      }),
    },
  });

  return NextResponse.json(settlement, { status: 201 });
}

// 更新结算单状态
export async function PATCH(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const userId = (session.user as any).id;
  const role = (session.user as any).role;

  // 只有财务和管理员可以更新结算单
  if (!["Finance", "Admin"].includes(role)) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();
  const { id, status, amount } = body;

  if (!id || !status) {
    return NextResponse.json(
      { error: "结算单ID和状态不能为空" },
      { status: 400 }
    );
  }

  const settlement = await prisma.quarterlySettlement.findFirst({
    where: { id, tenantId },
  });

  if (!settlement) {
    return NextResponse.json({ error: "结算单不存在" }, { status: 404 });
  }

  const updatedSettlement = await prisma.quarterlySettlement.update({
    where: { id },
    data: {
      status,
      amount: amount ? parseFloat(amount) : settlement.amount,
    },
  });

  // 记录审计日志
  await prisma.auditLog.create({
    data: {
      tenantId,
      userId,
      action: "update",
      entity: "settlement",
      entityId: id,
      details: JSON.stringify({
        oldStatus: settlement.status,
        newStatus: status,
        amount: amount || settlement.amount,
      }),
    },
  });

  return NextResponse.json(updatedSettlement);
}
