import type { PropType } from 'vue';

export const referenceFormTableProps = {
  // 引用的表单模型ID
  modelId: {
    type: String,
    default: '',
  },
  // 表单配置
  config: {
    type: Object as PropType<any>,
    default: () => ({}),
  },
  // 表单数据
  formData: {
    type: Object as PropType<any>,
    default: () => ({}),
  },
  // 是否禁用（只读模式）
  disabled: {
    type: Boolean,
    default: false,
  },
  // 是否显示操作列
  showAction: {
    type: Boolean,
    default: true,
  },
  // 是否显示分页
  showPagination: {
    type: Boolean,
    default: true,
  },
  // 每页条数
  pageSize: {
    type: Number,
    default: 20,
  },
  // 关联字段配置（用于主子表关联）
  relationConfig: {
    type: Object as PropType<{
      // 父表单字段（当前表单）
      parentField?: string;
      // 子表单字段（引用的表单）
      childField?: string;
    }>,
    default: () => ({}),
  },
  // 是否可新增
  enableAdd: {
    type: Boolean,
    default: true,
  },
  // 是否可导入
  enableImport: {
    type: Boolean,
    default: false,
  },
  // 是否可导出
  enableExport: {
    type: Boolean,
    default: false,
  },
  // 是否可查看
  enableView: {
    type: Boolean,
    default: true,
  },
  // 是否可编辑
  enableEdit: {
    type: Boolean,
    default: true,
  },
  // 是否可删除
  enableDelete: {
    type: Boolean,
    default: true,
  },
  // 默认值
  value: {
    type: Array as PropType<any[]>,
    default: () => [],
  },
};
