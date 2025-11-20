export interface ReferenceFormTableState {
  // 列表数据
  list: any[];
  // 当前页码
  currentPage: number;
  // 每页条数
  pageSize: number;
  // 总条数
  total: number;
  // 加载状态
  loading: boolean;
  // 引用的表单配置
  formConf: any | null;
  // 表头配置
  columns: any[];
  // 显示的字段列表
  fields: any[];
  // 顶部按钮列表
  topButtons: ButtonConfig[];
  // 行操作按钮列表
  rowButtons: ButtonConfig[];
  // 自定义按钮列表
  customButtons: ButtonConfig[];
  // 打印模板ID列表
  printIds: string[];
}

export interface ButtonConfig {
  // 按钮值/标识
  value: string;
  // 按钮文本
  label: string;
  // 按钮图标
  icon?: string;
  // 事件配置
  event?: {
    // 启用条件函数
    enableFunc?: string;
    // 点击事件函数
    click?: string;
  };
}
