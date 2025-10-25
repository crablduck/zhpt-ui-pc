import { defHttp } from '/@/utils/http/axios';

enum Api {
  Preview = '/api/foxit/office/previewAll',
  Edit = '/api/foxit/office/edit',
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

export function getTemplateDownloadInfo(data) {
  return defHttp.post({ url: Api.GetTemplateDownloadInfo, data });
}

export function doTaohong(data) {
  return defHttp.post({ url: Api.DoTaohong, data });
}

export function downloadFileWithWatermark(data) {
  return defHttp.post({ url: Api.DownloadFileWithWatermark, data });
}
