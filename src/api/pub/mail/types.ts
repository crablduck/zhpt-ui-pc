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
