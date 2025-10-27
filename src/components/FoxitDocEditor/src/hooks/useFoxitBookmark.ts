/**
 * Foxit 书签操作 Hook
 */

import type { FoxitOffice } from '../utils/FoxitOffice';
import type { BookmarkContent, BookmarkAction } from '../types';

export function useFoxitBookmark(editorInstance: () => FoxitOffice | null) {
  /**
   * 替换书签内容
   */
  const replaceBookmarks = (
    bookmarks: BookmarkContent[],
    callback?: (success: boolean, data?: any) => void,
  ): void => {
    const instance = editorInstance();
    if (!instance) {
      console.error('编辑器实例不存在');
      callback?.(false);
      return;
    }

    const bookmarkAction: BookmarkAction = {
      type: 'bookmark',
      data: bookmarks,
    };

    instance.replaceBookmarkContent(bookmarkAction, function(data) {
      console.log('书签替换结果：', data);
      callback?.(true, data);
    });
  };

  /**
   * 获取所有书签
   */
  const getBookmarks = (): Promise<any> => {
    return new Promise((resolve, reject) => {
      const instance = editorInstance();
      if (!instance) {
        reject(new Error('编辑器实例不存在'));
        return;
      }

      instance.getBookmarks(function(data) {
        resolve(data);
      });
    });
  };

  /**
   * 批量设置书签值
   */
  const setBookmarkValues = (bookmarkMap: Record<string, string>): Promise<boolean> => {
    return new Promise((resolve) => {
      const bookmarks: BookmarkContent[] = Object.entries(bookmarkMap).map(([name, content]) => ({
        name,
        content,
      }));

      replaceBookmarks(bookmarks, function(success) {
        resolve(success);
      });
    });
  };

  /**
   * 设置单个书签值
   */
  const setBookmarkValue = (name: string, content: string): Promise<boolean> => {
    return setBookmarkValues({ [name]: content });
  };

  return {
    replaceBookmarks,
    getBookmarks,
    setBookmarkValues,
    setBookmarkValue,
  };
}

