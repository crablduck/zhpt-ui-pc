/**
 * 文件管理组件类型定义
 */

// 文件项接口
export interface FileItem {
  fileId: string; // 文件ID
  name: string; // 文件名
  fileName?: string; // 文件名（备用字段）
  fileExtension?: string; // 文件扩展名
  fileSize?: number; // 文件大小（字节）
  url?: string; // 文件URL
  filePath?: string; // 文件路径
  uploadTime?: string; // 上传时间
}

// 文件类型枚举
export enum FileType {
  IMAGE = 'image', // 图片
  VIDEO = 'video', // 视频
  AUDIO = 'audio', // 音频
  DOCUMENT = 'document', // 文档（Office）
  PDF = 'pdf', // PDF
  ZIP = 'zip', // 压缩包
  OTHER = 'other', // 其他
}

// 文件预览模式
export type PreviewMode = 'inline' | 'modal' | 'newTab';

// 组件 Props
export interface FileManagerProps {
  // 文件列表
  value?: FileItem[];
  modelValue?: FileItem[];
  // 上传参数
  type?: string; // 业务类型
  limit?: number; // 文件数量限制
  accept?: string; // 允许上传的文件类型
  maxSize?: number; // 单个文件大小限制（MB）
  buttonText?: string; // 上传按钮文字
  tipText?: string; // 提示文本
  // 显示选项
  showUploadButton?: boolean; // 是否显示上传按钮
  showFileList?: boolean; // 是否显示文件列表
  showPreview?: boolean; // 是否显示预览按钮
  showDownload?: boolean; // 是否显示下载按钮
  showDelete?: boolean; // 是否显示删除按钮
  showFileSize?: boolean; // 是否显示文件大小
  showRename?: boolean; // 是否显示重命名按钮
  showEdit?: boolean; // 是否显示编辑按钮
  // 预览选项
  previewMode?: PreviewMode; // 预览模式
  enableOfficePreview?: boolean; // 是否启用 Office 文档预览
  previewWatermark?: boolean; // 预览时是否显示水印
  // 其他
  disabled?: boolean; // 是否禁用
  simple?: boolean; // 简洁模式（点击文件名直接预览）
}

