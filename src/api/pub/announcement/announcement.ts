import { defHttp } from '/@/utils/http/axios';

enum Api {
  // 根据接口文档更新API路径
  Prefix = '/api/pub/bulletin',
  BulletinConfig = '/api/pub/bulletin-config/code',
}

// 分页查询公告列表
export function getAnnouncementListApi(params) {
  return defHttp.get({
    url: Api.Prefix + '/list',
    params,
  });
}

// 创建公告
export function createAnnouncementApi(data) {
  return defHttp.post({
    url: Api.Prefix,
    data,
  });
}

// 更新公告
export function updateAnnouncementApi(data) {
  return defHttp.put({
    url: Api.Prefix + '/' + data.id,
    data,
  });
}

// 获取公告详情
export function getAnnouncementInfoApi(params) {
  return defHttp.get({
    url: Api.Prefix + '/' + params.id,
  });
}

// 删除公告
export function deleteAnnouncementApi(id) {
  return defHttp.delete({
    url: Api.Prefix + '/' + id,
  });
}

// 根据模块编码获取公告配置
export function getBulletinConfigByCodeApi(modCode: string) {
  return defHttp.get({
    url: Api.BulletinConfig + '/' + modCode,
  });
}

// 保存草稿（使用创建接口，flowStatus设为0）
export function saveDraftAnnouncementApi(data) {
  return defHttp.post({
    url: Api.Prefix,
    data: { ...data, flowStatus: 0 },
  });
}

// 置顶/取消置顶公告
export function setAnnouncementTopApi(id, isTop, topExpireDate?) {
  return defHttp.post({
    url: Api.Prefix + `/${id}/top`,
    data: {
      isTop: isTop ? 1 : 0, // 0-否，1-是
      topExpireDate: topExpireDate || '',
    },
  });
}

// 获取当前漂浮公告
export function getCurrentFloatingAnnouncementApi(bulletinId: string) {
  return defHttp.get({
    url: Api.Prefix + `/${bulletinId}/float/get`,
  });
}

// 设置漂浮公告
export function setFloatingAnnouncementApi(bulletinId: string, data: { isFloat: number; floatExpireDate: string }) {
  return defHttp.post({
    url: Api.Prefix + `/${bulletinId}/float/set`,
    data,
  });
}

// 跟踪反馈
export function trackFeedbackApi(ids) {
  return defHttp.post({ url: Api.Prefix + '/Actions/TrackFeedback', data: { ids } });
}

// 保存置顶排序
// TODO: 这是一个临时接口，后续需要替换为真实的后端接口地址
export function saveTopSortApi(data: TopSortItem[]) {
  return defHttp.post({
    url: Api.Prefix + '/top-sort/save', // 临时接口地址，待后端提供
    data,
  });
}

// 置顶排序项类型
export interface TopSortItem {
  id: string;
  sortCode: number;
}

// ==================== 公告反馈相关接口（根据接口文档） ====================

// 1.获取某公告的所有反馈信息
export function getBulletinFeedbackListApi(bulletinId: string) {
  return defHttp.get({
    url: Api.Prefix + `/feedback/${bulletinId}`,
  });
}

// 2.获取未反馈人员列表
export function getUnfeedbackUsersApi(bulletinId: string, params?: { currentPage?: number; pageSize?: number }) {
  return defHttp.get({
    url: Api.Prefix + `/feedback/unfeedbackUsers/${bulletinId}`,
    params,
  });
}

// 3.用户提交公告反馈
export function submitFeedbackApi(data: BulletinFeedbackForm) {
  return defHttp.post({
    url: Api.Prefix + `/feedback/submitFeedback`,
    data,
  });
}

// 4.提醒单个未反馈人员
export function remindSingleUserApi(bulletinId: string, userId: string) {
  return defHttp.post({
    url: Api.Prefix + `/feedback/remind/${bulletinId}?userId=${userId}`,
  });
}

// 5.批量提醒未反馈人员
export function batchRemindUsersApi(bulletinId: string, userIds: string[]) {
  return defHttp.post({
    url: Api.Prefix + `/feedback/batchRemind/${bulletinId}`,
    data: userIds,
    params: { bulletinId, userIds },
  });
}

// 6.获取当前用户的反馈信息
export function getCurrentUserFeedbackApi(bulletinId: string, userId: string) {
  return defHttp.get({
    url: Api.Prefix + `/feedback/getCurrentUserFeedback/${bulletinId}`,
    params: { userId },
  });
}

// ==================== 类型定义 ====================

// 公告反馈表单类型
export interface BulletinFeedbackForm {
  id?: string;
  bulletinId: string;
  receiverId: string;
  receiverName: string;
  feedbackUserId?: string;     // 反馈人ID（当前用户的userId）
  feedbackUserName?: string;   // 反馈人姓名（当前用户的userName）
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

// ==================== 浏览记录相关接口 ====================

// 1.记录用户浏览行为
export function recordViewLogApi(bulletinId: string) {
  return defHttp.put({
    url: Api.Prefix + `/view-log/${bulletinId}`,
  });
}

// 2.获取公告浏览记录（含用户和次数分组）
export function getViewRecordsApi(bulletinId: string, params?: ViewRecordQuery) {
  return defHttp.get({
    url: Api.Prefix + `/view-log/record-group/${bulletinId}`,
    params,
  });
}

// 3.获取某用户的详细浏览记录
export function getViewRecordDetailApi(bulletinId: string, params?: ViewRecordDetailQuery) {
  return defHttp.get({
    url: Api.Prefix + `/view-log/record-detail/${bulletinId}`,
    params,
  });
}

// ==================== 浏览记录类型定义 ====================

// 浏览记录查询参数
export interface ViewRecordQuery {
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  keyword?: string;
}

// 浏览记录详情查询参数
export interface ViewRecordDetailQuery extends ViewRecordQuery {
  userId?: string;
  startTime?: string;
  endTime?: string;
}

// 浏览记录分组VO
export interface BulletinViewLogRecordGroupVO {
  userId: string;
  userName: string;
  viewCount: number;
  viewTime: string; // ISO 8601 格式的时间字符串
}

// ==================== 公告配置类型定义 ====================

// 公告配置
export interface BulletinConfig {
  id: string;
  modCode: string;
  modName: string;
  isLimit: number; // 是否限制
  isSms: number; // 是否发送短信
  isEditTimer: number; // 是否可编辑时间：0-不可编辑，1-可编辑
  enableFlow: number; // 是否启用流程：0-不启用，1-启用
  flowTemplateId: string | null;
  flowTemplateName: string | null;
  enabledMark: number;
  sortCode: number;
  description: string;
}
