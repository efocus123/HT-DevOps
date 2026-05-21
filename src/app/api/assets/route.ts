import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// 获取设备列表
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const type = searchParams.get("type");

  const where: any = { tenantId };
  if (status) {
    where.status = status;
  }
  if (type) {
    where.type = type;
  }

  const assets = await prisma.asset.findMany({
    where,
    include: {
      maintenanceLogs: {
        select: {
          id: true,
          maintenanceType: true,
          result: true,
          durationMinutes: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(assets);
}

// 创建设备
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const userId = (session.user as any).id;
  const role = (session.user as any).role;

  // 只有运维和管理员可以创建设备
  if (!["Ops", "Admin"].includes(role)) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();
  const { name, type, ip, cloudPlatform, remark } = body;

  if (!name || !type) {
    return NextResponse.json(
      { error: "设备名称和类型不能为空" },
      { status: 400 }
    );
  }

  const asset = await prisma.asset.create({
    data: {
      tenantId,
      name,
      type,
      ip,
      cloudPlatform,
      remark,
      status: "active",
    },
  });

  // 记录审计日志
  await prisma.auditLog.create({
    data: {
      tenantId,
      userId,
      action: "create",
      entity: "asset",
      entityId: asset.id,
      details: JSON.stringify({ name, type, ip, cloudPlatform }),
    },
  });

  return NextResponse.json(asset, { status: 201 });
}
