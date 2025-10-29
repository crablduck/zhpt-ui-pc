// 模板配置相关类型定义

/**
 * 模板类型枚举
 */
export enum TemplateType {
  RedHeader = '1', // 红头模板
  Content = '2', // 正文模板
}

/**
 * 模板类型选项
 */
export const TEMPLATE_TYPE_OPTIONS = [
  { label: '红头模板', value: TemplateType.RedHeader },
  { label: '正文模板', value: TemplateType.Content },
];

/**
 * 前端展示数据类型（从后端数据转换而来）
 */
export interface TemplateRecord {
  id: string;
  headerName: string; // 后端字段：模板名称
  templateType: string; // 后端字段：模板类型 (1-红头模板, 2-正文模板)
  docClassType: string; // 后端字段：应用范围
  status: number | string; // 后端字段：状态 (0-禁用, 1-启用)
  creatorUserId: string; // 后端字段：创建人ID
  creatorTime: string; // 后端字段：创建时间
  lastModifyUserId: string; // 后端字段：最后修改人ID
  lastModifyTime: string; // 后端字段：最后修改时间
  
  // 前端展示用字段（由后端字段映射）
  name?: string; // 映射自 headerName
  templateTypeText?: string; // 映射自 templateType (1 → 红头模板, 2 → 正文模板)
  scope?: string; // 映射自 docClassType
  statusText?: '启用' | '禁用'; // 映射自 status (0 → 禁用, 1 → 启用)
  updater?: string; // 映射自 lastModifyUserId
  updateTime?: string; // 映射自 lastModifyTime
  creator?: string; // 映射自 creatorUserId
  createTime?: string; // 映射自 creatorTime
}

/**
 * 表单数据类型
 */
export interface TemplateFormData {
  headerName: string; // 模板名称
  templateType: string; // 模板类型：1-红头模板, 2-正文模板
  docClassType: string; // 应用范围
  status: number; // 状态：0-禁用, 1-启用
}

/**
 * 搜索表单数据类型
 */
export interface SearchFormData {
  headerName?: string; // 模板名称
  templateType?: string; // 模板类型
  docClassType?: string; // 应用范围
  lastModifyUserName?: string; // 更新人
  startTime?: string; // 开始时间
  endTime?: string; // 结束时间
  status?: number; // 状态
}

/**
 * 状态枚举
 */
export enum TemplateStatus {
  Disabled = 0, // 禁用
  Enabled = 1, // 启用
}

/**
 * 应用范围字典编码
 */
export const DOC_CLASS_TYPE_DICT_CODE = 'OaDocClassType';

/**
 * 是否有效字典编码
 */
export const ENABLE_OR_DISABLE_DICT_CODE = 'enableOrDisable';

/**
 * 状态选项
 */
export const STATUS_OPTIONS = [
  { label: '启用', value: TemplateStatus.Enabled },
  { label: '禁用', value: TemplateStatus.Disabled },
];

// 兼容旧代码，保留旧的类型别名
export type RedTempRecord = TemplateRecord;
export type RedTempFormData = TemplateFormData;
export type RedTempStatus = TemplateStatus;
export const RedTempStatus = TemplateStatus;