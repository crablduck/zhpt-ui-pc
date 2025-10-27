import { defHttp } from '/@/utils/http/axios';

enum Api {
  Common = '/api/common',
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
