/**
 * Foxit 文档编辑器类型定义
 */

/**
 * 编辑器模式
 */
export type FoxitEditorMode = 'view' | 'edit' | 'editById' | 'draft' | 'taohong' | 'taohongByServer' | 'redhead';

/**
 * 视图模式
 */
export type FoxitViewMode = 'all' | 'final' | 'original';

/**
 * 书签内容
 */
export interface BookmarkContent {
  name: string;
  content: string;
}

/**
 * 书签操作
 */
export interface BookmarkAction {
  type: 'bookmark';
  data: BookmarkContent[];
}

/**
 * 水印配置
 */
export interface WatermarkConfig {
  text?: string;
  enabled?: boolean;
}

/**
 * 工具栏配置
 */
export interface ToolbarConfig {
  showSave?: boolean;
  showDownload?: boolean;
  showTaohong?: boolean;
  showTrackChange?: boolean;
  customButtons?: ToolbarButton[];
}

/**
 * 自定义工具栏按钮
 */
export interface ToolbarButton {
  text: string;
  icon?: string;
  onClick: () => void;
}

/**
 * 选中文本右键菜单项
 */
export interface SelectedTextMenuItem {
  /** 菜单项标题 */
  title: string;
  /** 菜单项标识（key） */
  key: string;
}

/**
 * 选中文本右键菜单配置
 */
export interface SelectedTextRightMenu {
  /** 是否启用选中文本右键菜单 */
  enable: boolean;
  /** 菜单项列表 */
  items: SelectedTextMenuItem[];
}

/**
 * 编辑器配置
 */
export interface FoxitEditorConfig {
  /** 操作模式 */
  mode: FoxitEditorMode;
  /** 文件路径（edit 模式使用） */
  filePath?: string;
  /** 文件ID（editById 模式使用） */
  fileId?: string;
  /** 文档ID（用于标识已打开的文档） */
  docId?: string;
  /** 业务类型 */
  bizType?: string;
  /** 是否创建新文件 */
  createNewFile?: boolean;
  /** 是否启用修订追踪 */
  enableTrackChange?: boolean;
  /** 是否禁用自动保存 */
  disableAutoSave?: boolean;
  /** 水印配置（可以是布尔值或配置对象） */
  watermark?: boolean | WatermarkConfig;
  /** 工具栏配置 */
  toolbar?: ToolbarConfig;
  /** 模态框标题 */
  title?: string;
  /** 文件名称 */
  name?: string;
  /** 原始文件路径（用于套红等需要引用原始文档的场景） */
  originalFilePath?: string;
  /** 直接指定编辑器URL（跳过API调用） */
  url?: string;
  /** 流程ID（套红模式使用） */
  flowId?: string;
  /** 选中文本右键菜单配置 */
  selectedTextRightMenu?: SelectedTextRightMenu;
}

/**
 * 套红配置
 */
export interface TaohongConfig {
  /** 红头模板路径 */
  templatePath: string;
  /** 插入位置 */
  position?: 'beginning' | 'end';
  /** 模板书签名称（服务端套红使用） */
  templateBookmarkName?: string;
}

/**
 * 保存结果
 */
export interface SaveResult {
  /** 文件路径 */
  filePath: string;
  /** 文档ID */
  docId: string;
  /** 是否成功 */
  success: boolean;
  /** 下载地址 */
  downUrl?: string;
}

/**
 * 下载配置
 */
export interface DownloadConfig {
  /** 是否添加水印 */
  withWatermark?: boolean;
  /** 文件名 */
  fileName?: string;
}

/**
 * 编辑器实例接口
 */
export interface FoxitEditorInstance {
  /** 文档ID */
  docId: string;
  /** 文件路径 */
  filePath: string;
  /** 编辑器URL */
  editorUrl: string;
  /** Foxit API 实例 */
  fxapi: any;
}

/**
 * 编辑器初始化参数
 */
export interface FoxitInitParams {
  filePath: string;
  bizType?: string;
  createNewFile?: boolean;
  optType: string;
  name?: string;
}

/**
 * API 响应数据
 */
export interface FoxitApiResponse {
  docId: string;
  filePath: string;
  editorUrl: string;
  sourceUrl?: string;
  title?: string;
}

/**
 * 错误类型
 */
export interface FoxitError {
  type: 'init' | 'save' | 'download' | 'taohong' | 'api';
  message: string;
  detail?: any;
}

