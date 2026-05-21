import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// 获取工时记录
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const userId = (session.user as any).id;
  const role = (session.user as any).role;
  const { searchParams } = new URL(request.url);
  const taskId = searchParams.get("taskId");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  const where: any = { tenantId };
  if (taskId) {
    where.taskId = taskId;
  }
  if (startDate && endDate) {
    where.workDate = {
      gte: new Date(startDate),
      lte: new Date(endDate),
    };
  }

  // 普通开发人员和OPC只能看到自己的工时
  if (["Developer", "OPC"].includes(role)) {
    where.userId = userId;
  }

  const worklogs = await prisma.worklog.findMany({
    where,
    include: {
      task: { select: { id: true, title: true } },
      user: { select: { id: true, name: true } },
    },
    orderBy: { workDate: "desc" },
    take: 100,
  });

  return NextResponse.json(worklogs);
}

// 创建工时记录
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: "未授权" }, { status: 401 });
  }

  const tenantId = (session.user as any).tenantId;
  const userId = (session.user as any).id;

  const body = await request.json();
  const { taskId, hours, workDate, remark } = body;

  if (!taskId || !hours || !workDate) {
    return NextResponse.json(
      { error: "任务ID、工时和日期不能为空" },
      { status: 400 }
    );
  }

  // 验证任务是否存在
  const task = await prisma.task.findFirst({
    where: { id: taskId, tenantId },
  });

  if (!task) {
    return NextResponse.json({ error: "任务不存在" }, { status: 404 });
  }

  const worklog = await prisma.worklog.create({
    data: {
      tenantId,
      taskId,
      userId,
      hours: parseFloat(hours),
      workDate: new Date(workDate),
      remark,
    },
    include: {
      task: { select: { id: true, title: true } },
      user: { select: { id: true, name: true } },
    },
  });

  // 记录审计日志
  await prisma.auditLog.create({
    data: {
      tenantId,
      userId,
      action: "create",
      entity: "worklog",
      entityId: worklog.id,
      details: JSON.stringify({ taskId, hours, workDate, remark }),
    },
  });

  return NextResponse.json(worklog, { status: 201 });
}
