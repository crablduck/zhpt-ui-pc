import { defHttp } from '/@/utils/http/axios';

enum Api {
  Common = '/api/common',
  File = '/api/file',
}

// 导入
export function upload(file) {
  const formData = new FormData();
  formData.append('file', file);
  return defHttp.post({
    url: Api.Common + '/upload/',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
}

//下载 
export function download(fileId: string) {
  return defHttp.get({
    url: `/api/common/upload/${fileId}`,
    responseType: 'blob',
  },
  {
    isTransformResponse: false, // 不转换响应数据，直接返回blob
  },
  );
}

// 获取文件信息
export function getUploadInfo(fileId: string) {
  return defHttp.get({
    url: `/api/common/upload/info/${fileId}`,
  });
}

// Word文档转HTML
export function docToHtml(file: File) {
  const formData = new FormData();
  formData.append('file', file);
  return defHttp.post({
    url: Api.File + '/docToHtmlByFile',
    data: formData,
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
}

// 打包下载多个文件
export function packageDownload(fileIds: string) {
  return defHttp.get(
    {
      url: `/api/common/upload/packageDownload/${fileIds}`,
      responseType: 'blob',
    },
    {
      isTransformResponse: false, // 不转换响应数据，直接返回blob
      isReturnNativeResponse: true, // 返回原生响应对象，以便获取响应头
    },
  );
}
