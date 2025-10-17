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

// ==================== 公告反馈相关接口（根据接口文档） ====================

// 1.获取某公告的所有反馈信息
export function getBulletinFeedbackListApi(bulletinId: string) {
  return defHttp.get({ 
    url: Api.Prefix + `/feedback/${bulletinId}` 
  });
}

// 2.获取未反馈人员列表
export function getUnfeedbackUsersApi(bulletinId: string) {
  return defHttp.get({ 
    url: Api.Prefix + `/feedback/unfeedbackUsers/${bulletinId}` 
  });
}

// 3.用户提交公告反馈
export function submitFeedbackApi(data: BulletinFeedbackForm) {
  return defHttp.post({ 
    url: Api.Prefix + `/feedback/submitFeedback`,
    data 
  });
}

// 4.提醒单个未反馈人员
export function remindSingleUserApi(bulletinId: string, userId: string) {
  return defHttp.post({ 
    url: Api.Prefix + `/feedback/remind/${bulletinId}`,
    params: { userId, bulletinId }
  });
}

// 5.批量提醒未反馈人员
export function batchRemindUsersApi(bulletinId: string, userIds: string[]) {
  return defHttp.post({ 
    url: Api.Prefix + `/feedback/batchRemind/${bulletinId}`,
    data: userIds,
    params: { bulletinId, userIds }
  });
}

// ==================== 类型定义 ====================

// 公告反馈表单类型
export interface BulletinFeedbackForm {
  id?: string;
  bulletinId: string;
  receiverId: string;
  receiverName: string;
  feedbackContent?: string;
  feedbackMaterials?: string;
  feedbackSource?: string; // manual(手动)/popup(弹窗)/reminder(提醒)
  ipAddress?: string;
  deviceInfo?: string;
  attachment?: string;
  attachmentInfo?: string;
  tenantId?: string;
}

// 公告反馈查询结果类型
export interface BulletinFeedbackQuery {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  id?: string;
  bulletinId?: string;
  receiverId?: string;
  receiverName?: string;
  feedbackUserId?: string;
  feedbackUserName?: string;
  feedbackContent?: string;
  feedbackTime?: string;
  feedbackMaterials?: string;
  confirmed?: number; // 是否已确认
  attachment?: string;
  attachmentInfo?: string;
}

// 未反馈人员信息类型
export interface BulletinUnFeedbackVo {
  bulletinId: string;
  userId: string;
  realName?: string;
  staffNumber?: string;
  mobilePhone?: string;
}