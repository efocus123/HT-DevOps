import { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: string;
      tenantId: string;
      tenantName: string;
    } & DefaultSession["user"];
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    tenantId: string;
    tenantName: string;
  }
}

// 需求状态
export type RequirementStatus =
  | "pending" // 待处理
  | "solution_pending" // 待制定方案
  | "solution_confirmed" // 方案已确认
  | "in_progress" // 开发中
  | "completed"; // 已完成

// 方案状态
export type SolutionStatus =
  | "draft" // 草稿
  | "pending_confirmation" // 待客户确认
  | "confirmed" // 已确认
  | "rejected"; // 已拒绝

// 任务状态
export type TaskStatus =
  | "todo" // 待开始
  | "in_progress" // 进行中
  | "done"; // 已完成

// 用户角色
export type UserRole =
  | "Admin" // 系统管理员
  | "PM" // 产品经理
  | "Developer" // 研发人员
  | "Ops" // 运维工程师
  | "Finance" // 财务
  | "Client" // 客户
  | "OPC"; // 外部协作人员

// 优先级
export type Priority = "low" | "medium" | "high" | "urgent";

// 维护类型
export type MaintenanceType = "remote" | " onsite" | "emergency";

// 维护结果
export type MaintenanceResult = "success" | "partial" | "failed";

// 结算状态
export type SettlementStatus = "draft" | "confirmed" | "paid";
