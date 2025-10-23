// 红头模板相关类型定义

export interface RedTempRecord {
  id: string;
  scope: string; // 应用范围
  name: string; // 模板名称
  content: string; // 模板内容
  updater: string; // 更新人
  updateTime: string; // 更新时间
  status: '启用' | '禁用'; // 状态
  createTime: string; // 创建时间
  creator: string; // 创建人
  description?: string; // 描述
}

export interface RedTempFormData {
  scope: string;
  name: string;
  content: string;
  status: '启用' | '禁用';
  description?: string;
}

export interface SearchFormData {
  scope?: string;
  name?: string;
  updater?: string;
  updateTime?: [string, string];
  status?: '启用' | '禁用';
}