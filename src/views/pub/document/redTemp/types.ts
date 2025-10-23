// 红头模板相关类型定义

export interface RedTempRecord {
  id: string;
  scope: string; // 应用范围
  name: string; // 模板名称
  templateFile?: {
    name: string;
    url: string;
    size?: number;
  }; // 模板文件
  updater: string; // 更新人
  updateTime: string; // 更新时间
  status: '启用' | '禁用'; // 状态
  createTime: string; // 创建时间
  creator: string; // 创建人
}

export interface RedTempFormData {
  scope: string;
  name: string;
  status: '启用' | '禁用';
  templateFile?: any; // 上传的文件
}

export interface SearchFormData {
  scope?: string;
  name?: string;
  updater?: string;
  updateTime?: [string, string];
  status?: '启用' | '禁用';
}