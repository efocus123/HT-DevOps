import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("开始初始化数据库...");

  // 创建默认租户
  const tenant = await prisma.tenant.upsert({
    where: { code: "MOK" },
    update: {},
    create: {
      name: "孖壳技术有限公司",
      code: "MOK",
      status: "active",
    },
  });
  console.log(`创建租户: ${tenant.name} (${tenant.code})`);

  // 创建管理员用户
  const adminPassword = await bcrypt.hash("admin123", 10);
  const admin = await prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId: tenant.id,
        email: "admin@ht-devops.com",
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "系统管理员",
      email: "admin@ht-devops.com",
      passwordHash: adminPassword,
      role: "Admin",
      status: "active",
    },
  });
  console.log(`创建管理员: ${admin.name} (${admin.email})`);

  // 创建PM用户
  const pmPassword = await bcrypt.hash("pm123", 10);
  const pm = await prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId: tenant.id,
        email: "pm@ht-devops.com",
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "产品经理",
      email: "pm@ht-devops.com",
      passwordHash: pmPassword,
      role: "PM",
      status: "active",
    },
  });
  console.log(`创建PM: ${pm.name} (${pm.email})`);

  // 创建开发人员
  const devPassword = await bcrypt.hash("dev123", 10);
  const dev = await prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId: tenant.id,
        email: "dev@ht-devops.com",
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "开发人员",
      email: "dev@ht-devops.com",
      passwordHash: devPassword,
      role: "Developer",
      status: "active",
    },
  });
  console.log(`创建开发人员: ${dev.name} (${dev.email})`);

  // 创建客户用户
  const clientPassword = await bcrypt.hash("client123", 10);
  const client = await prisma.user.upsert({
    where: {
      tenantId_email: {
        tenantId: tenant.id,
        email: "client@mok.com",
      },
    },
    update: {},
    create: {
      tenantId: tenant.id,
      name: "孖壳技术",
      email: "client@mok.com",
      passwordHash: clientPassword,
      role: "Client",
      status: "active",
    },
  });
  console.log(`创建客户: ${client.name} (${client.email})`);

  // 创建测试需求
  const requirement = await prisma.requirement.create({
    data: {
      tenantId: tenant.id,
      title: "链收付系统优化",
      description: "优化链收付系统的支付流程，提高用户体验",
      status: "pending",
      priority: "high",
      clientId: client.id,
    },
  });
  console.log(`创建测试需求: ${requirement.title}`);

  // 创建测试方案
  const solution = await prisma.solution.create({
    data: {
      tenantId: tenant.id,
      requirementId: requirement.id,
      description: "对链收付系统进行全面优化，包括前端界面和后端逻辑",
      estimatedManDays: 10,
      status: "draft",
      version: 1,
    },
  });
  console.log(`创建测试方案: ${solution.description.substring(0, 20)}...`);

  // 创建测试任务
  const task = await prisma.task.create({
    data: {
      tenantId: tenant.id,
      solutionId: solution.id,
      title: "前端界面优化",
      description: "优化支付页面的用户界面",
      estimatedManDays: 3,
      assigneeId: dev.id,
      status: "todo",
    },
  });
  console.log(`创建测试任务: ${task.title}`);

  // 创建测试设备
  const asset = await prisma.asset.create({
    data: {
      tenantId: tenant.id,
      name: "华为云服务器-1",
      type: "server",
      ip: "192.168.1.100",
      cloudPlatform: "huawei",
      status: "active",
    },
  });
  console.log(`创建测试设备: ${asset.name}`);

  console.log("数据库初始化完成！");
  console.log("\n默认账号：");
  console.log("管理员: admin@ht-devops.com / admin123");
  console.log("PM: pm@ht-devops.com / pm123");
  console.log("开发人员: dev@ht-devops.com / dev123");
  console.log("客户: client@mok.com / client123");
}

main()
  .catch((e) => {
    console.error("初始化失败:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
