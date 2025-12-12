import { ref, h } from 'vue';
import { Modal } from 'ant-design-vue';
import { FullscreenOutlined, LayoutOutlined } from '@ant-design/icons-vue';
import { isSideEditorAvailable, openSideEditor, closeSideEditor } from '/@/utils/sideEditorBus';

export type EditorMode = 'modal' | 'side';

export interface EditorModeSelectOptions {
  /** 选择弹窗模式时的回调 */
  onModalSelect?: (filePath: string) => void;
  /** 选择右侧模式时的回调（如果不提供，则使用 sideEditorBus） */
  onSideSelect?: (filePath: string) => void;
  /** 文档标题 */
  title?: string;
  /** 编辑模式 */
  mode?: 'view' | 'edit';
}

/**
 * 编辑模式选择 Hook
 * 用于在打开文档编辑器前让用户选择使用弹窗模式还是右侧面板模式（一屏双审）
 */
export function useEditorModeSelect() {
  const selectedMode = ref<EditorMode>('modal');

  /**
   * 显示编辑模式选择对话框
   * @param filePath 文件路径
   * @param options 选项配置
   * @returns 选择的模式
   */
  function showModeSelect(filePath: string, options: EditorModeSelectOptions = {}): Promise<EditorMode | null> {
    const sideAvailable = isSideEditorAvailable();

    return new Promise((resolve) => {
      const modal = Modal.confirm({
        title: '选择编辑方式',
        icon: null,
        width: 400,
        centered: true,
        okText: '取消',
        cancelButtonProps: { style: { display: 'none' } } as any,
        onOk: () => {
          resolve(null);
        },
        onCancel: () => {
          resolve(null);
        },
        content: h('div', { style: { padding: '16px 0' } }, [
          // 弹窗编辑选项
          h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                padding: '12px 16px',
                marginBottom: '12px',
                border: '1px solid #d9d9d9',
                borderRadius: '8px',
                cursor: 'pointer',
                transition: 'all 0.3s',
              },
              onMouseenter: (e: MouseEvent) => {
                (e.currentTarget as HTMLElement).style.borderColor = '#1890ff';
                (e.currentTarget as HTMLElement).style.backgroundColor = '#f0f7ff';
              },
              onMouseleave: (e: MouseEvent) => {
                (e.currentTarget as HTMLElement).style.borderColor = '#d9d9d9';
                (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
              },
              onClick: () => {
                modal.destroy();
                selectedMode.value = 'modal';
                // 如果右侧编辑器已打开，先关闭
                closeSideEditor();
                options.onModalSelect?.(filePath);
                resolve('modal');
              },
            },
            [
              h(FullscreenOutlined, { style: { fontSize: '28px', marginRight: '16px', color: '#1890ff' } }),
              h('div', { style: { flex: 1 } }, [
                h('div', { style: { fontWeight: 'bold', fontSize: '15px', marginBottom: '4px' } }, '弹窗编辑'),
                h('div', { style: { fontSize: '12px', color: '#999' } }, '全屏弹窗，专注编辑文档'),
              ]),
            ],
          ),
          // 右侧编辑选项（一屏双审）
          h(
            'div',
            {
              style: {
                display: 'flex',
                alignItems: 'center',
                padding: '12px 16px',
                border: '1px solid #d9d9d9',
                borderRadius: '8px',
                cursor: sideAvailable ? 'pointer' : 'not-allowed',
                opacity: sideAvailable ? 1 : 0.5,
                transition: 'all 0.3s',
              },
              onMouseenter: (e: MouseEvent) => {
                if (sideAvailable) {
                  (e.currentTarget as HTMLElement).style.borderColor = '#52c41a';
                  (e.currentTarget as HTMLElement).style.backgroundColor = '#f6ffed';
                }
              },
              onMouseleave: (e: MouseEvent) => {
                (e.currentTarget as HTMLElement).style.borderColor = '#d9d9d9';
                (e.currentTarget as HTMLElement).style.backgroundColor = 'transparent';
              },
              onClick: () => {
                if (!sideAvailable) return;
                modal.destroy();
                selectedMode.value = 'side';
                if (options.onSideSelect) {
                  options.onSideSelect(filePath);
                } else {
                  // 使用全局 sideEditorBus
                  openSideEditor(filePath, { mode: options.mode || 'edit', title: options.title });
                }
                resolve('side');
              },
            },
            [
              h(LayoutOutlined, { style: { fontSize: '28px', marginRight: '16px', color: sideAvailable ? '#52c41a' : '#999' } }),
              h('div', { style: { flex: 1 } }, [
                h('div', { style: { fontWeight: 'bold', fontSize: '15px', marginBottom: '4px' } }, '右侧编辑（一屏双审）'),
                h(
                  'div',
                  { style: { fontSize: '12px', color: '#999' } },
                  sideAvailable ? '左侧表单，右侧文档，同屏操作' : '仅在流程详情页可用',
                ),
              ]),
            ],
          ),
        ]),
      });
    });
  }

  /**
   * 智能打开编辑器
   * 如果右侧编辑器可用，显示选择对话框；否则直接使用弹窗模式
   * @param filePath 文件路径
   * @param options 选项配置
   */
  async function smartOpen(filePath: string, options: EditorModeSelectOptions = {}): Promise<EditorMode | null> {
    // 如果右侧编辑器不可用，直接使用弹窗模式
    if (!isSideEditorAvailable()) {
      options.onModalSelect?.(filePath);
      return 'modal';
    }

    // 显示选择对话框
    return showModeSelect(filePath, options);
  }

  /**
   * 检查右侧编辑器是否可用
   */
  function checkSideEditorAvailable(): boolean {
    return isSideEditorAvailable();
  }

  return {
    selectedMode,
    showModeSelect,
    smartOpen,
    checkSideEditorAvailable,
  };
}
