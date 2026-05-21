import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// 获取需求列表
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");

  const where: any = { tenantId };
  if (status) {
    where.status = status;
  }

  const requirements = await prisma.requirement.findMany({
    where,
    include: {
      client: { select: { id: true, name: true, email: true } },
      solutions: {
        select: {
          id: true,
          status: true,
          estimatedManDays: true,
          version: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(requirements);
}

// 创建需求
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const userId = (session.user as any).id;
  const role = (session.user as any).role;

  // 只有客户、PM和管理员可以创建需求
  if (!["Client", "PM", "Admin"].includes(role)) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();
  const { title, description, priority } = body;

  if (!title || !description) {
    return NextResponse.json({ error: "标题和描述不能为空" }, { status: 400 });
  }

  const requirement = await prisma.requirement.create({
    data: {
      tenantId,
      title,
      description,
      priority: priority || "medium",
      clientId: userId,
      status: "pending",
    },
    include: {
      client: { select: { id: true, name: true, email: true } },
    },
  });

  // 记录审计日志
  await prisma.auditLog.create({
    data: {
      tenantId,
      userId,
      action: "create",
      entity: "requirement",
      entityId: requirement.id,
      details: JSON.stringify({ title, description, priority }),
    },
  });

  return NextResponse.json(requirement, { status: 201 });
}
