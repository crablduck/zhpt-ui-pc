import { defHttp } from '/@/utils/http/axios';
import { mockMailList } from './mock';
import { mockDelay } from './mock';

enum Api {
  Prefix = '/api/pub/mail',
}

// 邮件项类型
export interface MailItem {
  id: string;
  subject: string; // 邮件主题
  senderId: string; // 发件人ID
  senderName: string; // 发件人姓名
  senderDept: string; // 发件人部门
  sendTime: string; // 发送时间
  recipients: string; // 收件人
  cc: string; // 抄送
  importance: string; // 重要程度：一般、重要、紧急
  needFeedback: boolean; // 是否需要反馈
  attachments: Attachment[]; // 附件列表
  content: string; // 邮件内容
  read: boolean; // 是否已读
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

// 邮件列表响应
export interface MailListResponse {
  list: MailItem[];
  pagination: {
    total: number;
    currentPage: number;
    pageSize: number;
  };
}

// 获取邮件列表（目前使用模拟数据）
export async function getMailList(query?: MailListQuery): Promise<{ data: MailListResponse }> {
  // TODO: 替换为真实API调用
  // return defHttp.get({
  //   url: Api.Prefix + '/list',
  //   params: query,
  // });

  // 模拟API延迟
  await mockDelay(300);

  // 返回模拟数据
  return {
    data: {
      list: mockMailList,
      pagination: {
        total: mockMailList.length,
        currentPage: query?.currentPage || 1,
        pageSize: query?.pageSize || 10,
      },
    },
  };
}

// 获取邮件详情
export async function getMailDetail(id: string): Promise<{ data: MailItem }> {
  // TODO: 替换为真实API调用
  // return defHttp.get({
  //   url: Api.Prefix + '/' + id,
  // });

  // 模拟API延迟
  await mockDelay(200);

  // 从模拟数据中找到对应邮件
  const mail = mockMailList.find(m => m.id === id);
  if (!mail) {
    throw new Error('邮件不存在');
  }

  return {
    data: mail,
  };
}

// 用户信息类型
export interface UserItem {
  id: string;
  realName: string;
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
    url: '/api/permission/Users',
    params: query,
  });
}
