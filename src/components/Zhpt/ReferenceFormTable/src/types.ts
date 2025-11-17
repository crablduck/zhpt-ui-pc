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
}
