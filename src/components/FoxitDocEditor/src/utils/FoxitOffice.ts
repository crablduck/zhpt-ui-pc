/**
 * Foxit Office API 封装类
 * 优化版本，添加 TypeScript 支持和更完善的功能
 */

import type { FoxitViewMode, BookmarkAction } from '../types';

export interface FoxitAPIInstance {
  AddActionEventListener: (event: string, callback: (res: any) => void) => void;
  CallFrameAPI: (command: string, params?: any, callback?: (data: any) => void) => void;
}

export interface FoxitOfficeParams {
  docId: string;
  editorUrl: string;
}

export class FoxitOffice {
  public docId: string = '';
  public fxapi: FoxitAPIInstance | null = null;
  public editorUrl: string = '';

  /**
   * 预览文档
   */
  public preview(param: FoxitOfficeParams, callback?: (instance: FoxitOffice) => void): void {
    this.edit(param, callback);
  }

  /**
   * 编辑文档
   */
  public edit(param: FoxitOfficeParams, callback?: (instance: FoxitOffice) => void): void {
    this.docId = param.docId;
    this.editorUrl = param.editorUrl;
    this.fxapi = (window as any).getFrameAPI(this.docId);

    const _this = this;

    this.fxapi!.AddActionEventListener('documentLoaded', function () {
      // 默认禁用自动保存
      _this.fxapi!.CallFrameAPI('disableAutoSave', { disable: true });
      // 默认关闭修订追踪
      _this.fxapi!.CallFrameAPI('trackChange', { status: false });

      if (callback) {
        callback(_this);
      }
    });
  }

  /**
   * 显示所有修订标记
   */
  public showAllComments(): void {
    this.fxapi?.CallFrameAPI('viewMode', { mode: 'all' });
  }

  /**
   * 隐藏所有修订标记
   */
  public hideAllComments(): void {
    this.fxapi?.CallFrameAPI('viewMode', { mode: 'final' });
  }

  /**
   * 设置视图模式
   */
  public setViewMode(mode: FoxitViewMode): void {
    this.fxapi?.CallFrameAPI('viewMode', { mode });
  }

  /**
   * 启用/禁用修订追踪
   */
  public setTrackChange(enabled: boolean): void {
    this.fxapi?.CallFrameAPI('trackChange', { status: enabled });
  }

  /**
   * 禁用/启用自动保存
   */
  public setDisableAutoSave(disabled: boolean): void {
    this.fxapi?.CallFrameAPI('disableAutoSave', { disable: disabled });
  }

  /**
   * 确保文档已保存
   */
  public ensureSave(callback: (res: any) => void): void {
    // 使用普通函数包装，避免 Vue 响应式代理问题
    this.fxapi?.CallFrameAPI('ensureSave', function(res: any) {
      callback(res);
    });
  }

  /**
   * 保存版本
   */
  public saveVersion(callback: (data: any) => void): void {
    // 使用普通函数包装，避免 Vue 响应式代理问题
    this.fxapi?.CallFrameAPI('saveVersion', function(data: any) {
      callback(data);
    });
  }

  /**
   * 获取书签列表
   */
  public getBookmarks(callback: (data: any) => void): void {
    // 使用普通函数包装，避免 Vue 响应式代理问题
    this.fxapi?.CallFrameAPI('getBookmarks', function(data: any) {
      callback(data);
    });
  }

  /**
   * 替换书签内容
   */
  public replaceBookmarkContent(bookmarkAction: BookmarkAction, callback?: (data: any) => void): void {
    if (callback) {
      // 使用普通函数包装，避免 Vue 响应式代理问题
      this.fxapi?.CallFrameAPI('replaceContent', { actions: [bookmarkAction] }, function(data: any) {
        callback(data);
      });
    } else {
      this.fxapi?.CallFrameAPI('replaceContent', { actions: [bookmarkAction] });
    }
  }

  /**
   * 插入文档（用于套红）
   */
  public insertDoc(params: {
    sourceUrl: string;
    title: string;
    position: 'beginning' | 'end';
    name?: string;
  }, callback?: (data: any) => void): void {
    if (callback) {
      // 使用普通函数包装，避免 Vue 响应式代理问题
      this.fxapi?.CallFrameAPI('insertDoc', params, function(data: any) {
        callback(data);
      });
    } else {
      this.fxapi?.CallFrameAPI('insertDoc', params);
    }
  }

  /**
   * 调用任意 Frame API
   */
  public callAPI(command: string, params?: any, callback?: (data: any) => void): void {
    if (callback) {
      // 使用普通函数包装，避免 Vue 响应式代理问题
      this.fxapi?.CallFrameAPI(command, params, function(data: any) {
        callback(data);
      });
    } else {
      this.fxapi?.CallFrameAPI(command, params);
    }
  }

  /**
   * 销毁实例
   */
  public destroy(): void {
    this.docId = '';
    this.fxapi = null;
    this.editorUrl = '';
  }
}

// 兼容旧版本的导出方式
export function FoxitOfficeClass() {
  return new FoxitOffice();
}

