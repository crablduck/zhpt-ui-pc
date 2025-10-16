import { defHttp } from '/@/utils/http/axios';

enum Api {
  // 根据接口文档更新API路径
  Prefix = '/api/pub/bulletin',
}

// 分页查询公告列表
export function getAnnouncementListApi(params) {
  return defHttp.get({ 
    url: Api.Prefix + '/list', 
    params 
  });
}

// 创建公告
export function createAnnouncementApi(data) {
  return defHttp.post({ 
    url: Api.Prefix, 
    data 
  });
}

// 更新公告
export function updateAnnouncementApi(data) {
  return defHttp.put({ 
    url: Api.Prefix + '/' + data.id, 
    data 
  });
}

// 获取公告详情
export function getAnnouncementInfoApi(params) {
  return defHttp.get({ 
    url: Api.Prefix + '/' + params.id 
  });
}

// 删除公告
export function deleteAnnouncementApi(id) {
  return defHttp.delete({ 
    url: Api.Prefix + '/' + id 
  });
}

// 保存草稿（使用创建接口，flowStatus设为0）
export function saveDraftAnnouncementApi(data) {
  return defHttp.post({ 
    url: Api.Prefix, 
    data: { ...data, flowStatus: 0 } 
  });
}

// 置顶/取消置顶公告
export function setAnnouncementTopApi(id, isTop) {
  return defHttp.put({ url: Api.Prefix + `/${id}/Actions/SetTop`, data: { isTop } });
}

// 设为漂浮公告
export function setFloatingAnnouncementApi(ids) {
  return defHttp.put({ url: Api.Prefix + '/Actions/SetFloating', data: { ids } });
}

// 跟踪反馈
export function trackFeedbackApi(ids) {
  return defHttp.post({ url: Api.Prefix + '/Actions/TrackFeedback', data: { ids } });
}

// 获取浏览记录
export function getViewRecordsApi(id) {
  return defHttp.get({ url: Api.Prefix + `/${id}/ViewRecords` });
}

// 获取反馈列表
export function getFeedbackListApi(data) {
  return defHttp.post({ url: Api.Prefix + '/FeedbackList', data });
}

// 获取未反馈人员列表
export function getUnfeedbackListApi(data) {
  return defHttp.post({ url: Api.Prefix + '/UnfeedbackList', data });
}

// 确认反馈
export function confirmFeedbackApi(id) {
  return defHttp.put({ url: Api.Prefix + `/Feedback/${id}/Confirm` });
}