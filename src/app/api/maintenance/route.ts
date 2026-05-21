import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// 获取维护记录
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const { searchParams } = new URL(request.url);
  const assetId = searchParams.get("assetId");
  const maintenanceType = searchParams.get("type");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  const where: any = { tenantId };
  if (assetId) {
    where.assetId = assetId;
  }
  if (maintenanceType) {
    where.maintenanceType = maintenanceType;
  }
  if (startDate && endDate) {
    where.createdAt = {
      gte: new Date(startDate),
      lte: new Date(endDate),
    };
  }

  const maintenanceLogs = await prisma.maintenanceLog.findMany({
    where,
    include: {
      asset: { select: { id: true, name: true, type: true, ip: true } },
      user: { select: { id: true, name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json(maintenanceLogs);
}

// 创建维护记录
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const userId = (session.user as any).id;
  const role = (session.user as any).role;

  // 只有运维和管理员可以创建维护记录
  if (!["Ops", "Admin"].includes(role)) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();
  const {
    assetId,
    maintenanceType,
    content,
    result,
    durationMinutes,
    attachments,
  } = body;

  if (!assetId || !maintenanceType || !content || !result || !durationMinutes) {
    return NextResponse.json(
      { error: "设备ID、维护类型、内容、结果和耗时不能为空" },
      { status: 400 }
    );
  }

  // 验证设备是否存在
  const asset = await prisma.asset.findFirst({
    where: { id: assetId, tenantId },
  });

  if (!asset) {
    return NextResponse.json({ error: "设备不存在" }, { status: 404 });
  }

  const maintenanceLog = await prisma.maintenanceLog.create({
    data: {
      tenantId,
      assetId,
      userId,
      maintenanceType,
      content,
      result,
      durationMinutes: parseInt(durationMinutes),
      attachments: attachments ? JSON.stringify(attachments) : null,
    },
    include: {
      asset: { select: { id: true, name: true, type: true, ip: true } },
      user: { select: { id: true, name: true } },
    },
  });

  // 记录审计日志
  await prisma.auditLog.create({
    data: {
      tenantId,
      userId,
      action: "create",
      entity: "maintenance_log",
      entityId: maintenanceLog.id,
      details: JSON.stringify({
        assetId,
        maintenanceType,
        result,
        durationMinutes,
      }),
    },
  });

  return NextResponse.json(maintenanceLog, { status: 201 });
}
