import { defHttp } from '/@/utils/http/axios';

enum Api {
  Prefix = '/api/pub/mail',
}

// 邮件项类型
export interface MailItem {
  id: string;
  title?: string; // 邮件标题
  subject?: string; // 邮件主题（兼容旧字段）
  senderId: string; // 发件人ID
  senderName: string; // 发件人姓名
  senderDept?: string; // 发件人部门（兼容旧字段）
  receiverDeptName?: string; // 收件人部门名称
  sendTime?: string | number; // 发送时间（兼容旧字段，支持时间戳）
  lastModifyTime?: string | number; // 最后修改时间（支持时间戳）
  recipients?: string; // 收件人
  cc?: string; // 抄送
  importance?: string; // 重要程度：一般、重要、紧急
  needFeedback?: boolean; // 是否需要反馈
  content?: string; // 邮件内容
  read?: boolean; // 是否已读（兼容旧字段）
  isRead?: number; // 是否已读(0未读1已读)
}

// 附件类型
export interface Attachment {
  name: string;
  url: string;
  size?: number;
}

// 邮件列表查询参数
export interface MailListQuery {
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  keyword?: string;
}

// 邮件高级筛选参数
export interface MailFilterParams {
  senderName?: string; // 发件人
  senderDeptName?: string; // 科室
  isRead?: string; // 阅读状态(0未读1已读)
  hasAttach?: string; // 是否有附件(0无1有)
  title?: string; // 主题
  receiveTimeStart?: string; // 收件开始时间
  receiveTimeEnd?: string; // 收件结束时间
  sendTimeStart?: string; // 发件开始时间
  sendTimeEnd?: string; // 发件结束时间
  content?: string; // 正文
}

// 邮件列表响应
export interface MailListResponse {
  list: MailItem[];
  pagination: {
    total: number;
    currentPage: number;
    pageSize: number;
  };
}

// 获取收件箱邮件列表
export function getMailList(query?: MailListQuery & Partial<MailFilterParams>): Promise<{ data: MailListResponse }> {
  return defHttp.get({
    url: Api.Prefix + '/receive/list',
    params: {
      keyword: query?.keyword || '',
      pageSize: query?.pageSize || 20,
      currentPage: query?.currentPage || 1,
      ...query,
    },
  });
}

// 获取已发送邮件列表
export function getSentMailList(query?: MailListQuery & Partial<MailFilterParams>): Promise<{ data: MailListResponse }> {
  return defHttp.get({
    url: Api.Prefix + '/send/list',
    params: {
      keyword: query?.keyword || '',
      pageSize: query?.pageSize || 20,
      currentPage: query?.currentPage || 1,
      ...query,
    },
  });
}

// 获取草稿箱邮件列表
export function getDraftMailList(query?: MailListQuery & Partial<MailFilterParams>): Promise<{ data: MailListResponse }> {
  return defHttp.get({
    url: Api.Prefix + '/draft/list',
    params: {
      keyword: query?.keyword || '',
      pageSize: query?.pageSize || 20,
      currentPage: query?.currentPage || 1,
      ...query,
    },
  });
}

// 获取已删除邮件列表（收件箱）
export function getDeletedMailList(query?: MailListQuery & Partial<MailFilterParams>): Promise<{ data: MailListResponse }> {
  return defHttp.get({
    url: Api.Prefix + '/receive/deleted/list',
    params: {
      keyword: query?.keyword || '',
      pageSize: query?.pageSize || 20,
      currentPage: query?.currentPage || 1,
      ...query,
    },
  });
}

// 获取已删除邮件列表（已发送）
export function getSentDeletedMailList(query?: MailListQuery & Partial<MailFilterParams>): Promise<{ data: MailListResponse }> {
  return defHttp.get({
    url: Api.Prefix + '/deleted/list',
    params: {
      keyword: query?.keyword || '',
      pageSize: query?.pageSize || 20,
      currentPage: query?.currentPage || 1,
      ...query,
    },
  });
}

// 获取已删除收件邮件详情
export function getDeletedMailDetail(id: string): Promise<{ data: MailDetailItem }> {
  return defHttp.get({
    url: Api.Prefix + '/receive/' + id,
  });
}

// 邮件详情类型（完整字段）
export interface MailDetailItem extends MailItem {
  mailId?: string;
  receiverId?: string;
  receiverName?: string;
  receiverType?: number;
  senderDeptName?: string;
  isRead?: number;
  isNeedReport?: number;
  hasAttachment?: number;
  readTime?: string | number;
  mobilePhone?: string;
  receiverDept?: string;
  creatorTime?: string | number;
  creatorUserId?: string;
  deleteMark?: number;
  deleteTime?: string | number;
  deleteUserId?: string;
  tenantId?: string;
  // 收件人字段
  allReceiver?: string; // 所有收件人（格式化后的字符串）
  allCcReceiver?: string; // 所有抄送人（格式化后的字符串）
  allCcReceiverId?: string; // 所有抄送人ID（逗号分隔）
  // 收件人、抄送、密送数组
  receivers?: Array<{ userId: string; userName: string }>;
  ccReceivers?: Array<{ userId: string; userName: string }>;
  bccReceivers?: Array<{ userId: string; userName: string }>;
  // 附件数组
  attachmentList?: Array<{ attachName: string; attachId: string; attachSort: number; originalName?: string }>;
  attachments?: Array<{
    attachOriginName: string;
    attachName: string;
    attachPath: string;
    attachId?: string;
    attachSort?: number;
  }>;
  // 转发邮件信息（如果是转发邮件，此字段包含原始邮件的完整信息）
  forwardInfo?: Partial<MailDetailItem>;
}

// 获取收件箱邮件详情
export function getMailDetail(id: string): Promise<{ data: MailDetailItem }> {
  return defHttp.get({
    url: Api.Prefix + '/receive/' + id,
  });
}

// 获取已发送邮件详情
export function getSentMailDetail(id: string): Promise<{ data: MailDetailItem }> {
  return defHttp.get({
    url: Api.Prefix + '/' + id,
  });
}

// 用户信息类型
export interface UserItem {
  id: string;
  realName: string;
  account?: string;
  organize?: string;
}

// 获取用户列表查询参数
export interface UserListQuery {
  keyword?: string;
  currentPage?: number;
  pageSize?: number;
}

// 获取用户列表响应
export interface UserListResponse {
  list: UserItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

// 获取用户列表
export function getUserList(query?: UserListQuery): Promise<{ data: UserListResponse }> {
  return defHttp.get({
    url: '/api/permission/Users/noAuth',
    params: query,
  });
}

// 根据用户ID列表获取用户信息
export function getUserListByIds(ids: string[]): Promise<{ data: { list: UserItem[] } }> {
  return defHttp.post({
    url: '/api/permission/Users/getUserList',
    data: { ids },
  });
}

// 发送邮件参数
export interface SendMailParams {
  title: string; // 邮件主题
  senderId: string; // 发件人ID
  optType: string; // 邮件类型(0-发送,1-回复,2-转发)
  importance: string; // 紧急程度(1:一般,2:重要,3:紧急)
  status: string; // 状态(0:草稿,1:已发送)
  hasAttachment: string; // 是否有附件(0:无,1:有)
  isNeedReport: string; // 是否要求反馈(0:不需要,1:需要)
  receivers: Array<{ userId: string; userName: string }>; // 收件人
  ccReceivers?: Array<{ userId: string; userName: string }>; // 抄送
  bccReceivers?: Array<{ userId: string; userName: string }>; // 密送
  attachments?: Array<{ attachName: string; attachId: string; attachSort: number; attachOriginName: string; attachPath: string }>; // 附件
  content?: string; // 正文
}

// 发送邮件
export function sendMail(data: SendMailParams) {
  return defHttp.post({ url: Api.Prefix + '/', data });
}

// 删除邮件
export function deleteMail(id: string) {
  return defHttp.delete({ url: Api.Prefix + '/receive/' + id });
}

// 删除已发送邮件
export function deleteSentMail(id: string) {
  return defHttp.delete({ url: Api.Prefix + '/' + id });
}

// 删除草稿
export function deleteDraftMail(id: string) {
  return defHttp.delete({ url: Api.Prefix + '/' + id });
}

// 获取反馈列表
export function getFeedbackList(relationId: string, params?: { currentPage?: number; pageSize?: number }) {
  return defHttp.get({
    url: `/api/pub/common/feedback/MAIL/${relationId}`,
    params: {
      currentPage: params?.currentPage || 1,
      pageSize: params?.pageSize || 10,
    },
  });
}

// 获取未反馈人员列表
export function getUnfeedbackUsers(relationId: string, params?: { currentPage?: number; pageSize?: number }) {
  return defHttp.get({
    url: `/api/pub/common/feedback/unfeedbackUsers/MAIL/${relationId}`,
    params: {
      currentPage: params?.currentPage || 1,
      pageSize: params?.pageSize || 10,
    },
  });
}

// 单个提醒
export function remindSingle(relationId: string, userId: string) {
  return defHttp.post({
    url: `/api/pub/common/feedback/remind/MAIL/${relationId}`,
    data: { userId },
  });
}

// 批量提醒
export function batchRemind(relationId: string, userIds: string[]) {
  return defHttp.post({
    url: `/api/pub/common/feedback/batchRemind/MAIL/${relationId}`,
    data: { userIds },
  });
}

// 提交反馈参数类型
export interface SubmitFeedbackParams {
  relationType: string; // 关联类型（MAIL）
  relationId: string; // 关联ID（邮件ID）
  receiverId: string; // 接收人ID（发件人ID）
  receiverName: string; // 接收人姓名
  feedbackContent: string; // 反馈内容
  attachment?: string; // 附件ID（可选）
  attachmentInfo?: any; // 附件信息（可选）
}

// 提交反馈
export function submitFeedback(data: SubmitFeedbackParams) {
  return defHttp.post({
    url: '/api/pub/common/feedback/submitFeedback',
    data,
  });
}

// 彻底删除邮件（收件箱）
export function permanentlyDeleteMail(id: string) {
  return defHttp.delete({
    url: Api.Prefix + '/receive/physics/' + id,
  });
}

// 彻底删除邮件（已发送）
export function permanentlyDeleteSentMail(id: string) {
  return defHttp.delete({
    url: Api.Prefix + '/physics/' + id,
  });
}

// 恢复邮件（收件箱）
export function recoveryMail(id: string) {
  return defHttp.get({
    url: Api.Prefix + '/receive/recovery/' + id,
  });
}

// 恢复邮件（已发送）
export function recoverySentMail(id: string) {
  return defHttp.get({
    url: Api.Prefix + '/recovery/' + id,
  });
}
