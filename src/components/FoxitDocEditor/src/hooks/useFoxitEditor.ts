/**
 * Foxit 编辑器核心逻辑 Hook
 */

import { ref, unref, nextTick, markRaw } from 'vue';
import { FoxitOffice } from '../utils/FoxitOffice';
import { preview, edit, editById } from '/@/api/example/foxit';
import { useMessage } from '/@/hooks/web/useMessage';
import type {
  FoxitEditorConfig,
  FoxitInitParams,
  FoxitApiResponse,
  SaveResult,
  FoxitError,
} from '../types';

/**
 * 等待 Foxit Frame 准备就绪
 */
async function waitForFoxitFrameReady(frameId: string, timeout = 5000): Promise<void> {
  const startTime = Date.now();
  
  return new Promise((resolve, reject) => {
    const checkFrame = () => {
      // 检查是否超时
      if (Date.now() - startTime > timeout) {
        reject(new Error('Foxit frame 加载超时'));
        return;
      }

      // 检查 getFrameAPI 是否可用
      if (typeof (window as any).getFrameAPI === 'function') {
        const frameAPI = (window as any).getFrameAPI(frameId);
        if (frameAPI) {
          resolve();
          return;
        }
      }

      // 继续等待
      setTimeout(checkFrame, 100);
    };

    checkFrame();
  });
}

export function useFoxitEditor() {
  const { createMessage } = useMessage();

  // 状态
  const loading = ref(false);
  const visible = ref(false);
  const editorInstance = ref<FoxitOffice | null>(null);
  const docId = ref('');
  const filePath = ref('');
  const editorUrl = ref('');
  const originalFilePath = ref(''); // 保存原始文件路径

  /**
   * 初始化编辑器
   */
  const initEditor = async (
    config: FoxitEditorConfig,
    onReady?: (instance: FoxitOffice) => void,
  ): Promise<void> => {
    loading.value = true;

    try {
      let apiResponse: FoxitApiResponse;

      // 如果直接提供了 URL，跳过 API 调用
      if (config.url) {
        apiResponse = {
          docId: config.docId || config.fileId || `doc_${Date.now()}`,
          editorUrl: config.url || '',
          filePath: config.filePath || '',
        };
      } else {
        // 准备选中文本右键菜单配置
        const selectedTextRightMenu = config.selectedTextRightMenu || {
          enable: true,
          items: [
            { title: '摘要', key: 'summary' },
            { title: '扩写', key: 'expand' },
            { title: '润色', key: 'polish' },
            { title: '纠错', key: 'correct' },
          ],
        };

        const params: FoxitInitParams = {
          filePath: config.filePath || '',
          bizType: config.bizType,
          createNewFile: config.createNewFile,
          optType: config.mode,
          name: config.name,
        };

        // 获取水印配置（支持 boolean 或 WatermarkConfig 对象）
        const watermarkEnabled = typeof config.watermark === 'boolean' 
          ? config.watermark 
          : config.watermark?.enabled ?? false;

        // 根据模式调用不同的 API
        if (config.mode === 'view') {
          const res = await preview({
            filePath: params.filePath,
            bizType: params.bizType,
            selectedTextRightMenu,
            watermark: watermarkEnabled,
          });
          apiResponse = res.data;
        } else if (config.mode === 'editById') {
          const res = await editById({
            fileId: config.fileId,
            bizType: config.bizType,
            createNewFile: config.createNewFile,
            selectedTextRightMenu,
            watermark: watermarkEnabled,
          });
          apiResponse = res.data;
        } else {
          const res = await edit({
            filePath: params.filePath,
            bizType: params.bizType,
            createNewFile: params.createNewFile,
            selectedTextRightMenu,
            watermark: watermarkEnabled,
          });
          apiResponse = res.data;
        }
      }

      if (!apiResponse) {
        throw new Error('文件不存在或无法访问');
      }

      // 设置状态
      docId.value = apiResponse.docId;
      filePath.value = apiResponse.filePath;
      editorUrl.value = apiResponse.editorUrl;
      
      // 保存原始文件路径（用于套红等场景）
      if (config.originalFilePath) {
        originalFilePath.value = config.originalFilePath;
      } else if (!config.createNewFile) {
        // 如果不是创建新文件，当前路径就是原始路径
        originalFilePath.value = config.filePath || '';
      } else {
        // 创建新文件时，原始路径就是模板路径
        originalFilePath.value = config.filePath || '';
      }
      
      // 先显示模态框，让 iframe 开始加载
      visible.value = true;
      
      // 广播编辑器打开状态
      window.dispatchEvent(new CustomEvent('foxit-editor-status', {
        detail: { status: 'opened' }
      }));

      // 等待 DOM 更新
      await nextTick();

      // 等待 Foxit iframe 加载完成
      await waitForFoxitFrameReady(apiResponse.docId);

      // 创建编辑器实例，使用 markRaw 避免被 Vue 响应式系统包装
      const foxitOffice = markRaw(new FoxitOffice());
      editorInstance.value = foxitOffice;

      // 初始化编辑器
      foxitOffice.edit(
        {
          docId: apiResponse.docId,
          editorUrl: apiResponse.editorUrl,
        },
        (instance) => {
          // 应用配置
          applyEditorConfig(instance, config);

          // 触发就绪回调
          if (onReady) {
            onReady(instance);
          }
        },
      );
    } catch (error: any) {
      const foxitError: FoxitError = {
        type: 'init',
        message: error.message || '初始化编辑器失败',
        detail: error,
      };
      createMessage.error(foxitError.message);
      throw foxitError;
    } finally {
      loading.value = false;
    }
  };

  /**
   * 应用编辑器配置
   */
  const applyEditorConfig = (instance: FoxitOffice, config: FoxitEditorConfig): void => {
    // 设置自动保存
    if (config.disableAutoSave !== undefined) {
      instance.setDisableAutoSave(config.disableAutoSave);
    } else {
      instance.setDisableAutoSave(true);
    }

    // 设置修订追踪
    if (config.enableTrackChange !== undefined) {
      instance.setTrackChange(config.enableTrackChange);
    }

    // 根据模式设置视图模式
    if (config.mode === 'view') {
      instance.setViewMode('all');
    } else if (config.mode === 'taohong' || config.mode === 'taohongByServer') {
      instance.setTrackChange(false);
      instance.setViewMode('final');
    }
  };

  /**
   * 保存文档
   */
  const saveDocument = (): Promise<SaveResult> => {
    return new Promise((resolve, reject) => {
      const instance = unref(editorInstance);
      if (!instance) {
        reject({
          type: 'save',
          message: '编辑器实例不存在',
        } as FoxitError);
        return;
      }

      // 提前获取响应式变量的值，避免在回调中访问
      const currentDocId = unref(docId);

      // 使用普通函数避免 Vue 响应式代理问题
      instance.ensureSave(function(res) {
        if (res && res.content.status) {
          instance.saveVersion(function(data) {
            const info = data.content.body.info;
            if (info.status) {
              console.log('[FoxitEditor] 保存结果:', {
                unchanged: info.unchanged,
                downUrl: info.downUrl,
                currentFilePath: filePath.value
              });
              
              // 无论内容是否变更，都要返回结果
              if (info.downUrl) {
                filePath.value = info.downUrl;
              }
              
              const result: SaveResult = {
                filePath: filePath.value || info.downUrl,
                docId: currentDocId,
                success: true,
                downUrl: info.downUrl,
              };
              
              if (info.unchanged) {
                createMessage.info('文档无变更');
              } else {
                createMessage.success('保存成功');
              }
              
              resolve(result);
            } else {
              const error: FoxitError = {
                type: 'save',
                message: '保存失败',
                detail: data,
              };
              createMessage.error(error.message);
              reject(error);
            }
          });
        } else {
          const error: FoxitError = {
            type: 'save',
            message: '文档保存检查失败',
            detail: res,
          };
          reject(error);
        }
      });
    });
  };

  /**
   * 显示所有痕迹
   */
  const showAllTrackChanges = (): void => {
    unref(editorInstance)?.showAllComments();
  };

  /**
   * 隐藏所有痕迹
   */
  const hideAllTrackChanges = (): void => {
    unref(editorInstance)?.hideAllComments();
  };

  /**
   * 关闭编辑器
   */
  const closeEditor = (): void => {
    visible.value = false;
    
    // 广播编辑器关闭状态
    window.dispatchEvent(new CustomEvent('foxit-editor-status', {
      detail: { status: 'closed' }
    }));
    
    // 延迟清理，确保动画完成
    setTimeout(() => {
      editorInstance.value?.destroy();
      editorInstance.value = null;
      docId.value = '';
      filePath.value = '';
      editorUrl.value = '';
    }, 300);
  };

  /**
   * 获取编辑器实例
   */
  const getEditorInstance = (): FoxitOffice | null => {
    return unref(editorInstance);
  };

  /**
   * 获取当前文档信息
   */
  const getDocumentInfo = () => {
    return {
      docId: unref(docId),
      filePath: unref(filePath),
      editorUrl: unref(editorUrl),
      originalFilePath: unref(originalFilePath),
    };
  };

  return {
    // 状态
    loading,
    visible,
    docId,
    filePath,
    editorUrl,

    // 方法
    initEditor,
    saveDocument,
    showAllTrackChanges,
    hideAllTrackChanges,
    closeEditor,
    getEditorInstance,
    getDocumentInfo,
  };
}

