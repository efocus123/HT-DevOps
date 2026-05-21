# HT-DevOps 汉唐运维开发管理平台

## 项目概述

HT-DevOps 是一个用于管理开发运维外包服务的 B/S 架构平台，采用多租户设计，支持内部团队、客户和 OPC 人员协同工作。

## 技术栈

- **前端/后端**: Next.js 14 (App Router) + TypeScript
- **数据库**: SQLite (开发) / PostgreSQL (生产)
- **ORM**: Prisma 5
- **认证**: NextAuth.js
- **UI**: Tailwind CSS

## 快速开始

### 1. 安装依赖

```bash
cd D:\ht-devops
npm install
```

### 2. 初始化数据库

```bash
npx prisma migrate dev
npm run seed
```

### 3. 启动开发服务器

```bash
npm run dev
```

访问 http://localhost:3000

## 测试账号

| 角色 | 邮箱 | 密码 | 权限说明 |
|------|------|------|----------|
| 管理员 | admin@ht-devops.com | admin123 | 全部权限 |
| PM | pm@ht-devops.com | pm123 | 需求管理、任务管理 |
| 开发人员 | dev@ht-devops.com | dev123 | 查看任务、记录工时 |
| 客户 | client@mok.com | client123 | 提交需求、确认方案 |

## 功能模块

### 1. 仪表盘 (`/dashboard`)

- 显示待处理需求、进行中任务、今日工时、在线设备等统计
- 快捷操作入口

### 2. 需求管理 (`/requirements`)

- **提交需求**: 客户或 PM 可提交新需求
- **需求列表**: 查看所有需求及其状态
- **状态流转**: 待处理 → 待制定方案 → 方案已确认 → 开发中 → 已完成

### 3. 任务管理 (`/tasks`)

- **创建任务**: PM 可将方案拆分为具体任务
- **任务分配**: 指定负责人（开发人员或 OPC）
- **状态管理**: 待开始 → 进行中 → 已完成

### 4. 工时记录 (`/worklogs`)

- **记录工时**: 开发人员为任务记录工时
- **统计查看**: 按日期、人员、任务统计工时

### 5. 设备资产 (`/assets`)

- **设备管理**: 添加和管理服务器等设备资产
- **设备详情**: 查看设备信息和维护历史

### 6. 维护记录 (`/maintenance`)

- **记录维护**: 运维人员记录设备维护情况
- **维护类型**: 远程维护、现场维护、紧急维护
- **维护结果**: 成功、部分成功、失败

### 7. 季度结算 (`/settlements`)

- **自动生成**: 按季度统计工时生成结算单
- **结算管理**: 确认金额、标记已付
- **工时统计**: 区分内部工时和 OPC 工时

### 8. 报表统计 (`/reports`)

- **概览统计**: 需求、任务、工时、设备汇总
- **工时报表**: 按人员、按任务统计
- **需求统计**: 按状态、优先级分布
- **任务统计**: 完成率、工时预估偏差
- **维护统计**: 按类型、按设备统计

## 用户角色权限

| 功能 | Admin | PM | Developer | Ops | Finance | Client | OPC |
|------|-------|-----|-----------|-----|---------|--------|-----|
| 仪表盘 | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 需求管理 | ✓ | ✓ | - | - | - | ✓ | - |
| 任务管理 | ✓ | ✓ | ✓ | - | - | - | ✓ |
| 工时记录 | ✓ | ✓ | ✓ | - | ✓ | - | ✓ |
| 设备资产 | ✓ | - | - | ✓ | - | - | - |
| 维护记录 | ✓ | - | - | ✓ | - | - | - |
| 季度结算 | ✓ | - | - | - | ✓ | - | - |
| 报表统计 | ✓ | ✓ | - | - | ✓ | - | - |

## 核心业务流程

```
客户提交需求 → PM 制定方案 → 客户确认方案 → PM 拆分任务
    ↓
开发人员/OPC 领取任务 → 记录工时 → 完成任务
    ↓
系统按季度统计工时 → 生成结算单 → 财务确认 → 标记已付
```

## 数据库结构

核心表：
- `tenants` - 租户（客户）
- `users` - 用户
- `requirements` - 需求
- `solutions` - 方案
- `tasks` - 任务
- `worklogs` - 工时记录
- `assets` - 设备资产
- `maintenance_logs` - 维护记录
- `quarterly_settlements` - 季度结算
- `audit_logs` - 审计日志

## 部署说明

### 生产环境部署

1. **切换数据库**: 修改 `prisma/schema.prisma` 中的 `provider` 为 `postgresql`
2. **配置连接**: 在 `.env` 中设置 `DATABASE_URL`
3. **构建项目**: `npm run build`
4. **启动服务**: `npm start` 或使用 PM2

### Docker 部署

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 3000
CMD ["npm", "start"]
```

## 开发说明

### 添加新功能

1. 在 `prisma/schema.prisma` 中添加数据模型
2. 运行 `npx prisma migrate dev` 创建迁移
3. 在 `src/app/api/` 中创建 API 路由
4. 在 `src/app/` 中创建页面组件

### 多租户注意事项

所有业务表都包含 `tenant_id` 字段，查询时必须过滤：

```typescript
const data = await prisma.requirement.findMany({
  where: { tenantId: session.user.tenantId }
});
```

## 常见问题

**Q: 如何重置数据库？**
```bash
npx prisma migrate reset
npm run seed
```

**Q: 如何添加新用户？**
直接在数据库中插入记录，或扩展用户管理功能。

**Q: 如何切换到 PostgreSQL？**
1. 修改 `prisma/schema.prisma`: `provider = "postgresql"`
2. 修改 `.env`: `DATABASE_URL="postgresql://..."`
3. 运行 `npx prisma migrate dev`

## 项目结构

```
ht-devops/
├── prisma/
│   ├── schema.prisma      # 数据库模型
│   ├── seed.ts            # 初始化数据
│   └── migrations/        # 迁移文件
├── src/
│   ├── app/
│   │   ├── api/           # API 路由
│   │   ├── dashboard/     # 仪表盘
│   │   ├── requirements/  # 需求管理
│   │   ├── tasks/         # 任务管理
│   │   ├── worklogs/      # 工时记录
│   │   ├── assets/        # 设备资产
│   │   ├── maintenance/   # 维护记录
│   │   ├── settlements/   # 季度结算
│   │   └── reports/       # 报表统计
│   ├── components/        # 组件
│   ├── lib/               # 工具库
│   └── types/             # 类型定义
├── .env                   # 环境变量
├── package.json
└── README.md
```
