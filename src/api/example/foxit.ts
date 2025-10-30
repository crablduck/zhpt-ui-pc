import { defHttp } from '/@/utils/http/axios';

enum Api {
  Preview = '/api/foxit/office/previewAll',
  Edit = '/api/foxit/office/edit',
  EditById = '/api/foxit/office/editById',
  GetTemplateDownloadInfo = '/api/foxit/office/getTemplateDownloadInfo',
  DoTaohong = '/api/foxit/office/doTaohong',
  DownloadFileWithWatermark = '/api/foxit/office/downloadFileWithWatermark'
}
// 预览
export function preview(data) {
  return defHttp.post({ url: Api.Preview, data });
}
// 编辑
export function edit(data) {
  return defHttp.post({ url: Api.Edit, data });
}

// 根据文件ID编辑
export function editById(data) {
  return defHttp.post({ url: Api.EditById, data });
}

export function getTemplateDownloadInfo(data) {
  return defHttp.post({ url: Api.GetTemplateDownloadInfo, data });
}

export function doTaohong(data) {
  return defHttp.post({ url: Api.DoTaohong, data });
}

export function downloadFileWithWatermark(data) {
  return defHttp.post({ url: Api.DownloadFileWithWatermark, data });
}
