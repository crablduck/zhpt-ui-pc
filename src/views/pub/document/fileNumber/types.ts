// 文件字设置相关类型定义

export interface FileNumberRecord {
  id: string;
  scope: string; // 应用范围
  name: string; // 文件字名称
  department: string; // 使用部门
  serialFormat: string; // 流水号格式
  formatCode: string; // 格式条号
  updater: string; // 更新人
  updateTime: string; // 更新时间
  status: '启用' | '禁用'; // 状态
  createTime: string; // 创建时间
  creator: string; // 创建人
  formatConfig?: {
    useYear: boolean;
    yearDigits: string;
    serialDigits: string;
    prefix: string;
    middle: string;
    suffix: string;
  };
}

export interface FileNumberFormData {
  scope: string;
  name: string;
  department: string;
  serialFormat: string;
  formatCode: string;
  status: '启用' | '禁用';
  formatConfig?: {
    useYear: boolean;
    yearDigits: string;
    serialDigits: string;
    prefix: string;
    middle: string;
    suffix: string;
  };
}

export interface SearchFormData {
  scope?: string;
  name?: string;
  updater?: string;
  updateTime?: [string, string];
  status?: '启用' | '禁用';
}