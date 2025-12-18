/**
 * 右侧编辑器事件总线
 * 用于在任何组件中请求打开右侧文档编辑器（一屏双审模式）
 */

type SideEditorCallback = (filePath: string, options?: SideEditorOptions) => void;

export interface SideEditorOptions {
  mode?: 'view' | 'edit';
  title?: string;
  watermark?: boolean;
  /** 来源标识：'content' 表示正文，'attachment' 表示附件，用于区分保存回调 */
  source?: 'content' | 'attachment';
}

let openCallback: SideEditorCallback | null = null;
let closeCallback: (() => void) | null = null;

/**
 * 注册右侧编辑器的打开回调（由 FlowParser 调用）
 */
export function registerSideEditor(onOpen: SideEditorCallback, onClose: () => void) {
  openCallback = onOpen;
  closeCallback = onClose;
}

/**
 * 注销右侧编辑器回调
 */
export function unregisterSideEditor() {
  openCallback = null;
  closeCallback = null;
}

/**
 * 请求打开右侧编辑器（可在任何组件中调用）
 * @returns 是否成功打开（如果没有注册回调则返回 false）
 */
export function openSideEditor(filePath: string, options?: SideEditorOptions): boolean {
  if (openCallback) {
    openCallback(filePath, options);
    return true;
  }
  return false;
}

/**
 * 请求关闭右侧编辑器
 */
export function closeSideEditor(): boolean {
  if (closeCallback) {
    closeCallback();
    return true;
  }
  return false;
}

/**
 * 检查右侧编辑器是否可用（是否在流程详情页中）
 */
export function isSideEditorAvailable(): boolean {
  return openCallback !== null;
}
