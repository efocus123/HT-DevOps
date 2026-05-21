# 项目名称：HT-DevOps（汉唐运维开发管理平台）

## 1. 项目概述

本平台用于管理**开发运维外包服务**，当前主要服务一个客户（孖壳技术），后期计划扩展多个客户。因此采用**多租户架构**设计。

**核心目标**：
- 实现客户需求管理、方案评审、任务执行、工时统计、季度结算全流程
- 支持远程设备运维记录与管理
- 支持内部团队 + 客户 + OPC人员协同

**当前状态**：只有一个客户，后续需支持多客户（多租户）。

## 2. 技术架构要求

- **架构**：B/S 架构（Web应用）
- **部署环境**：单台云服务器（2核2G内存，50G磁盘）
- **推荐技术栈**：
  - 前后端：**Next.js 14**（App Router）+ TypeScript
  - ORM：Prisma
  - 数据库：PostgreSQL
  - UI：Tailwind CSS + shadcn/ui
  - 认证：NextAuth.js
  - 部署：Docker + Nginx（或直接 PM2 部署）

**开发原则**：
- 优先使用全栈 Next.js，减少服务拆分复杂度
- 代码简洁、易维护，适合小团队和单服务器部署
- 注重数据隔离（多租户）

## 3. 多租户设计（重要）

- 新增 `tenants` 表记录客户信息
- 所有业务表必须包含 `tenant_id` 字段
- 查询时必须默认按 `tenant_id` 过滤
- 普通用户只能操作自己租户的数据
- Admin 可跨租户管理

## 4. 核心模块

### 4.1 开发模块（优先开发）
- 客户提交需求
- PM制定方案并估算工时
- 客户在线确认方案
- 任务拆分与分配（支持分配给内部人员或OPC人员）
- 工时记录与统计
- 按季度自动生成结算单

### 4.2 运维模块
- 设备资产管理
- 远程维护记录（包含维护内容、结果、耗时、附件）
- 工单系统
- 维护历史查询

## 5. 用户角色

- Admin（系统管理员）
- PM（产品经理）
- Developer（研发人员）
- Ops（运维工程师）
- Finance（财务）
- Client（客户，可提交需求、确认方案）
- OPC（外部协作人员，仅能查看分配的任务并提交工时）

## 6. 数据库设计（核心表）

```sql
tenants (id, name, code, status)
users (id, tenant_id, name, email, role, password_hash)
requirements (id, tenant_id, title, description, status, priority, client_id)
solutions (id, tenant_id, requirement_id, description, estimated_man_days, status, version)
tasks (id, tenant_id, solution_id, title, estimated_man_days, actual_man_days, assignee_id, status)
worklogs (id, tenant_id, task_id, user_id, hours, work_date)
assets (id, tenant_id, name, type, ip, cloud_platform, status)
maintenance_logs (id, tenant_id, asset_id, user_id, maintenance_type, content, result, duration_minutes)
quarterly_settlements (id, tenant_id, year, quarter, total_man_days, internal_man_days, opc_man_days, amount, status)
7. 核心业务流程

客户提交需求
PM制定方案 → 估算人天 → 提交客户确认
客户确认方案后，PM拆分任务并分配
研发人员/OPC人员领取任务并记录工时
系统按季度统计工时并生成结算单

8. 开发优先级（MVP）
第一阶段（优先完成）：

用户登录与权限控制
需求提交与方案管理（含客户确认流程）
任务创建与工时记录
基础多租户隔离（tenant_id过滤）

第二阶段：

季度结算功能
运维模块（资产 + 维护记录）
报表与统计

9. 非功能性要求

服务器资源有限（2C2G），代码要轻量，避免过度设计
注重数据安全，尤其是客户数据隔离
操作要有审计日志（尤其是维护记录和结算）
界面简洁实用，优先满足内部使用

10. 项目目录结构建议
HT-DevOps/
├── app/                    # Next.js App Router
├── components/
├── lib/                    # Prisma, auth, utils
├── prisma/                 # schema.prisma
├── types/
├── CLAUDE.md
└── README.md
11. 开发要求

使用 TypeScript
使用 Prisma 进行数据库操作
所有涉及租户的查询必须带 tenant_id 条件
重要操作记录日志
先实现核心流程，再逐步完善细节
代码注释要清晰，方便后续维护

12. 当前唯一客户信息

客户名称：孖壳技术有限公司
主要平台：链收付、预付安、到了嘛
当前环境：华为云（6台服务器）

请严格按照以上需求进行开发。

---

### 使用方法

1. 在你的项目文件夹（`D:\HT-DevOps`）中创建文件：
   ```bash
   notepad CLAUDE.md
   把上面全部内容粘贴进去并保存。
进入项目目录后，在 Claude Code 中输入：
/init
