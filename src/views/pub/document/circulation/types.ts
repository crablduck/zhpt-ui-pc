// 传阅状态枚举
export enum CirculationStatus {
  PENDING = 'pending',
  READ = 'read',
  COMPLETED = 'completed'
}

// 反馈状态枚举
export enum FeedbackStatus {
  NONE = 'none',
  PENDING = 'pending',
  COMPLETED = 'completed'
}

// 传阅记录接口
export interface CirculationRecord {
  id: string;
  title: string; // 对应API中的title字段
  circulator: string; // 对应API中的circulator字段
  circulationTime: string;
  circulationStatus: '待阅' | '已阅'; // 对应API中的状态值
  needFeedback: boolean; // 对应API中的needFeedback字段
  feedbackStatus?: '未反馈' | '已反馈'; // 对应API中的feedbackStatus字段
  content: string;
  createTime: string;
  updateTime: string;
}

// 搜索表单数据接口
export interface SearchFormData {
  title?: string;
  circulator?: string;
  circulationDateRange?: [string, string];
  circulationStatus?: string;
}

// 搜索请求接口
export interface SearchRequest {
  pageNum: number;
  pageSize: number;
  documentTitle?: string;
  circulationPerson?: string;
  startDate?: string;
  endDate?: string;
  circulationStatus?: string;
}

// API响应接口
export interface ApiResponse<T> {
  code: number;
  message: string;
  data: {
    records: T[];
    total: number;
    current: number;
    size: number;
  };
}

// 传阅人员选项接口
export interface PersonOption {
  label: string;
  value: string;
}

// 状态选项接口
export interface StatusOption {
  label: string;
  value: string;
}

// 传阅状态标签映射
export const CIRCULATION_STATUS_LABELS: Record<CirculationStatus, string> = {
  [CirculationStatus.PENDING]: '待阅',
  [CirculationStatus.READ]: '已阅',
  [CirculationStatus.COMPLETED]: '已完成'
};

// 反馈状态标签映射
export const FEEDBACK_STATUS_LABELS: Record<FeedbackStatus, string> = {
  [FeedbackStatus.NONE]: '未反馈',
  [FeedbackStatus.PENDING]: '待反馈',
  [FeedbackStatus.COMPLETED]: '已反馈'
};

// 传阅记录详情接口
export interface CirculationRecordDetail {
  id: string;
  userName: string;
  status: '未读' | '已读';
  readTime?: string;
  userId?: string;
}

// 传阅记录响应接口
export interface CirculationRecordsResponse {
  documentId: string;
  documentTitle: string;
  records: CirculationRecordDetail[];
}

// 反馈记录详情接口
export interface FeedbackRecordDetail {
  id: string;
  feedbackUser: string;
  department: string;
  feedbackTime: string;
  isCompleted: boolean;
  completionStatus: string;
  attachments?: string[];
  userId?: string;
}

// 反馈记录响应接口
export interface FeedbackRecordsResponse {
  documentId: string;
  documentTitle: string;
  records: FeedbackRecordDetail[];
}