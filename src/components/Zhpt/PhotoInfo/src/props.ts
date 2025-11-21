import type { PropType } from 'vue';

export interface InfoFieldItem {
  label: string;
  field: string;
}

export const photoInfoProps = {
  // 图片文件ID或URL
  value: { type: String, default: '' },
  // 信息字段配置列表
  infoFields: { type: Array as PropType<InfoFieldItem[]>, default: () => [] },
  // 信息标题
  infoLabel: { type: String, default: '' },
  // 表单数据
  formData: { type: Object, default: () => ({}) },
  // 是否禁用
  disabled: { type: Boolean, default: false },
  // 详情模式（只读）
  detailed: { type: Boolean, default: false },
  // 图片宽度
  imageWidth: { type: Number, default: 220 },
  // 图片高度
  imageHeight: { type: Number, default: 280 },
  // 文件大小限制
  fileSize: { type: Number, default: 10 },
  // 文件大小单位
  sizeUnit: { type: String, default: 'MB' },
  // 上传类型
  type: { type: String, default: 'annexpic' },
  // 接受的文件类型
  accept: { type: String, default: 'image/*' },
  // 按钮文本
  uploadButtonText: { type: String, default: '相片上传' },
  deleteButtonText: { type: String, default: '相片删除' },
};
