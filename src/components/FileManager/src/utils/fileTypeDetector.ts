/**
 * 文件类型检测工具
 */

import { FileType } from '../types';

// 文件扩展名映射
const FILE_TYPE_MAP: Record<string, FileType> = {
  // 图片
  png: FileType.IMAGE,
  jpg: FileType.IMAGE,
  jpeg: FileType.IMAGE,
  gif: FileType.IMAGE,
  bmp: FileType.IMAGE,
  webp: FileType.IMAGE,
  svg: FileType.IMAGE,
  
  // 视频
  mp4: FileType.VIDEO,
  avi: FileType.VIDEO,
  wmv: FileType.VIDEO,
  mpg: FileType.VIDEO,
  mpeg: FileType.VIDEO,
  mov: FileType.VIDEO,
  flv: FileType.VIDEO,
  mkv: FileType.VIDEO,
  rmvb: FileType.VIDEO,
  
  // 音频
  mp3: FileType.AUDIO,
  wma: FileType.AUDIO,
  wav: FileType.AUDIO,
  flac: FileType.AUDIO,
  ape: FileType.AUDIO,
  
  // Office 文档
  doc: FileType.DOCUMENT,
  docx: FileType.DOCUMENT,
  xls: FileType.DOCUMENT,
  xlsx: FileType.DOCUMENT,
  ppt: FileType.DOCUMENT,
  pptx: FileType.DOCUMENT,
  
  // PDF
  pdf: FileType.PDF,
  
  // 压缩包
  zip: FileType.ZIP,
  rar: FileType.ZIP,
  '7z': FileType.ZIP,
  tar: FileType.ZIP,
  gz: FileType.ZIP,
};

/**
 * 根据文件扩展名获取文件类型
 */
export function getFileType(extension: string): FileType {
  const ext = extension.toLowerCase().replace('.', '');
  return FILE_TYPE_MAP[ext] || FileType.OTHER;
}

/**
 * 判断是否可以预览
 */
export function canPreview(fileType: FileType): boolean {
  return [FileType.IMAGE, FileType.DOCUMENT, FileType.PDF].includes(fileType);
}

/**
 * 判断是否为 Office 文档
 */
export function isOfficeDocument(extension: string): boolean {
  const ext = extension.toLowerCase().replace('.', '');
  return ['doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx'].includes(ext);
}

/**
 * 判断是否为图片
 */
export function isImage(extension: string): boolean {
  return getFileType(extension) === FileType.IMAGE;
}

/**
 * 判断是否为 PDF
 */
export function isPDF(extension: string): boolean {
  return getFileType(extension) === FileType.PDF;
}

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes === 0) return '0 B';
  
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return (bytes / Math.pow(k, i)).toFixed(2) + ' ' + sizes[i];
}

/**
 * 获取文件图标类名
 */
export function getFileIcon(extension: string): string {
  const fileType = getFileType(extension);
  
  const iconMap: Record<FileType, string> = {
    [FileType.IMAGE]: 'icon-zhpt-file-image',
    [FileType.VIDEO]: 'icon-zhpt-file-video',
    [FileType.AUDIO]: 'icon-zhpt-file-audio',
    [FileType.DOCUMENT]: 'icon-zhpt-file-word',
    [FileType.PDF]: 'icon-zhpt-file-pdf',
    [FileType.ZIP]: 'icon-zhpt-file-zip',
    [FileType.OTHER]: 'icon-zhpt-file-unknown',
  };
  
  return iconMap[fileType] || 'icon-zhpt-file-unknown';
}

