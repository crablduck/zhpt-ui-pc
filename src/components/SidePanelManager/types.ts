/**
 * 侧边面板管理器类型定义
 */

export interface SidePanel {
  /** 面板唯一标识 */
  id: string;
  /** 面板标题 */
  title: string;
  /** 面板类型 */
  type: 'comment' | 'summary' | 'docEditor' | 'approval' | 'custom';
  /** 面板宽度 */
  width?: number;
  /** 是否为悬浮窗模式 */
  isFloating?: boolean;
  /** 悬浮窗位置 */
  floatingPosition?: { x: number; y: number };
  /** 悬浮窗尺寸 */
  floatingSize?: { width: number; height: number };
  /** 面板配置数据 */
  data?: Record<string, any>;
  /** 是否可关闭 */
  closable?: boolean;
  /** 是否可悬浮 */
  floatable?: boolean;
  /** 图标 */
  icon?: string;
}

export interface SidePanelManagerProps {
  /** 任务ID */
  taskId?: string;
  /** 是否显示评论 */
  showComment?: boolean;
  /** 是否显示审批汇总 */
  showSummary?: boolean;
  /** 汇总类型 */
  summaryType?: number;
  /** 是否显示文档编辑器 */
  showDocEditor?: boolean;
  /** 文档文件路径 */
  docFilePath?: string;
  /** 文档编辑模式 */
  docEditorMode?: 'view' | 'edit';
  /** 文档编辑是否禁用 */
  docEditorDisabled?: boolean;
  /** 文档编辑是否显示水印 */
  docEditorWatermark?: boolean;
  /** 默认面板宽度 */
  defaultPanelWidth?: number;
  /** 最小面板宽度 */
  minPanelWidth?: number;
  /** 最大面板数量 */
  maxPanels?: number;
}

export interface SidePanelManagerEmits {
  (e: 'docSave', result: any): void;
  (e: 'docFullscreen', filePath: string): void;
  (e: 'panelChange', panels: SidePanel[]): void;
}

export interface SidePanelManagerExpose {
  /** 添加面板 */
  addPanel: (panel: Omit<SidePanel, 'id'> & { id?: string }) => string;
  /** 移除面板 */
  removePanel: (id: string) => void;
  /** 切换面板悬浮状态 */
  toggleFloating: (id: string) => void;
  /** 获取所有面板 */
  getPanels: () => SidePanel[];
  /** 清空所有面板 */
  clearPanels: () => void;
  /** 打开文档编辑器 */
  openDocEditor: (filePath: string, options?: { mode?: 'view' | 'edit'; title?: string }) => void;
  /** 关闭文档编辑器 */
  closeDocEditor: () => void;
  /** 打开评论面板 */
  openComment: () => void;
  /** 打开审批汇总面板 */
  openSummary: () => void;
  /** 打开审批意见面板 */
  openApproval: (list: any[]) => void;
  /** 更新审批意见数据 */
  updateApprovalList: (list: any[]) => void;
}
