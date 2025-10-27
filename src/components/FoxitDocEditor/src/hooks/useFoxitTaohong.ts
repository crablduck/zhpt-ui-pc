/**
 * Foxit 套红功能 Hook
 */

import { useMessage } from '/@/hooks/web/useMessage';
import { getTemplateDownloadInfo, doTaohong } from '/@/api/example/foxit';
import type { FoxitOffice } from '../utils/FoxitOffice';
import type { TaohongConfig, FoxitError } from '../types';

export function useFoxitTaohong(
  editorInstance: () => FoxitOffice | null,
  getDocumentInfo: () => { docId: string; filePath: string; originalFilePath?: string },
) {
  const { createMessage } = useMessage();

  /**
   * 前端套红（插入红头模板到文档）
   */
  const taohongByClient = async (config: TaohongConfig): Promise<void> => {
    const instance = editorInstance();
    if (!instance) {
      throw new Error('编辑器实例不存在');
    }

    try {
      // 获取模板下载信息
      const res = await getTemplateDownloadInfo({
        templatePath: config.templatePath,
      });

      if (!res.data) {
        throw new Error('无法获取模板信息');
      }

      // 插入文档
      instance.insertDoc(
        {
          sourceUrl: res.data.sourceUrl,
          title: res.data.title,
          position: config.position || 'beginning',
          name: '',
        },
        function(data) {
          console.log('套红成功：', data);
          createMessage.success('套红成功');
        },
      );
    } catch (error: any) {
      const foxitError: FoxitError = {
        type: 'taohong',
        message: error.message || '前端套红失败',
        detail: error,
      };
      createMessage.error(foxitError.message);
      throw foxitError;
    }
  };

  /**
   * 清理文件路径中的 /null/ 部分
   */
  const cleanFilePath = (path: string): string => {
    if (!path) return '';
    // 移除路径中的 /null/ 或 /null 部分
    return path.replace(/\/null\/?/g, '/').replace(/\/\//g, '/');
  };

  /**
   * 服务端套红（通过后端接口处理）
   */
  const taohongByServer = async (config: TaohongConfig): Promise<any> => {
    const { docId, originalFilePath } = getDocumentInfo();

    if (!docId) {
      throw new Error('文档ID不存在');
    }

    // 使用原始文件路径进行套红，并清理路径中的 /null/ 部分
    const rawPath = originalFilePath || '';
    const zwPath = cleanFilePath(rawPath);
    
    console.log('服务端套红参数：', {
      currentDocId: docId,
      templatePath: config.templatePath,
      zwDocPath: zwPath,
      原始路径: rawPath,
      清理后路径: zwPath,
      templateBookmarkName: config.templateBookmarkName || 'Content',
    });

    try {
      const res = await doTaohong({
        currentDocId: docId,
        templatePath: config.templatePath,
        zwDocPath: zwPath,
        templateBookmarkName: config.templateBookmarkName || 'Content',
      });

      console.log('服务端套红成功：', res);
      createMessage.success('套红成功');
      return res;
    } catch (error: any) {
      const foxitError: FoxitError = {
        type: 'taohong',
        message: error.message || '服务端套红失败',
        detail: error,
      };
      createMessage.error(foxitError.message);
      throw foxitError;
    }
  };

  /**
   * 执行套红操作（根据配置自动选择前端或后端）
   */
  const executeTaohong = async (
    config: TaohongConfig,
    useServer: boolean = false,
  ): Promise<void> => {
    if (useServer) {
      await taohongByServer(config);
    } else {
      await taohongByClient(config);
    }
  };

  return {
    taohongByClient,
    taohongByServer,
    executeTaohong,
  };
}

