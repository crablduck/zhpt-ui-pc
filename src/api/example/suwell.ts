import { defHttp } from '/@/utils/http/axios';

enum Api {
  Preview = '/api/example/demo/suwell/preview',
  Edit = '/api/example/demo/suwell/edit',
  Draft = '/api/example/demo/suwell/draft',
  GetTemplate = '/api/example/demo/suwell/getTemplate',
  DownloadByFileUnid = '/api/suwell/office/downloadByFileUnid',
}

// 起草
export function draft(data) {
  return defHttp.post({ url: Api.Draft, data });
}

// 预览
export function preview(data) {
  return defHttp.post({ url: Api.Preview, data });
}
// 编辑
export function edit(data) {
  return defHttp.post({ url: Api.Edit, data });
}

export function getTemplate() {
  return defHttp.post({ url: Api.GetTemplate });
}

//下载文件
export function downloadByFileUnid(data) {
  return defHttp.post({ url: Api.DownloadByFileUnid, data });
}
