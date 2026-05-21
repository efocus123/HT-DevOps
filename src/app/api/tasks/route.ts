import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// 获取任务列表
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const userId = (session.user as any).id;
  const role = (session.user as any).role;
  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const assigneeId = searchParams.get("assigneeId");

  const where: any = { tenantId };
  if (status) {
    where.status = status;
  }

  // 普通开发人员和OPC只能看到自己的任务
  if (["Developer", "OPC"].includes(role)) {
    where.assigneeId = userId;
  } else if (assigneeId) {
    where.assigneeId = assigneeId;
  }

  const tasks = await prisma.task.findMany({
    where,
    include: {
      solution: {
        include: {
          requirement: { select: { id: true, title: true } },
        },
      },
      assignee: { select: { id: true, name: true, email: true } },
      worklogs: {
        select: { id: true, hours: true, workDate: true, userId: true },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json(tasks);
}

// 创建任务
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const userId = (session.user as any).id;
  const role = (session.user as any).role;

  // 只有PM和管理员可以创建任务
  if (!["PM", "Admin"].includes(role)) {
    return NextResponse.json({ error: "无权限" }, { status: 403 });
  }

  const body = await request.json();
  const { solutionId, title, description, estimatedManDays, assigneeId } = body;

  if (!solutionId || !title || !estimatedManDays) {
    return NextResponse.json(
      { error: "方案ID、标题和预估工时不能为空" },
      { status: 400 }
    );
  }

  // 验证方案是否存在
  const solution = await prisma.solution.findFirst({
    where: { id: solutionId, tenantId },
  });

  if (!solution) {
    return NextResponse.json({ error: "方案不存在" }, { status: 404 });
  }

  const task = await prisma.task.create({
    data: {
      tenantId,
      solutionId,
      title,
      description,
      estimatedManDays: parseFloat(estimatedManDays),
      assigneeId,
      status: "todo",
    },
    include: {
      solution: {
        include: {
          requirement: { select: { id: true, title: true } },
        },
      },
      assignee: { select: { id: true, name: true, email: true } },
    },
  });

  // 记录审计日志
  await prisma.auditLog.create({
    data: {
      tenantId,
      userId,
      action: "create",
      entity: "task",
      entityId: task.id,
      details: JSON.stringify({
        title,
        solutionId,
        estimatedManDays,
        assigneeId,
      }),
    },
  });

  return NextResponse.json(task, { status: 201 });
}
