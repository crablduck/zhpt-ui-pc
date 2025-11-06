import { defHttp } from '/@/utils/http/axios';

enum Api {
  CirculationList = '/api/common/circulate/list',
  CirculationDetail = '/api/common/circulate',
  CirculationDetailFeedback = '/api/common/circulate/detail',
  CirculationUnfeedbackUsers = '/api/common/circulate',
  CirculationWithHistory = '/api/common/circulate/with-history',
}

/**
 * 传阅管理分页列表
 */
export const getCirculationPageApi = (params: Record<string, any>) => {
  return defHttp.get({ url: Api.CirculationList, params });
};

/**
 * 获取传阅批次详情
 */
export const getCirculationDetailApi = (batchId: string) => {
  return defHttp.get({ url: `${Api.CirculationDetail}/${batchId}` });
};

/**
 * 获取传阅批次的接收人记录
 */
export const getCirculationRecordApi = (batchId: string) => {
  return defHttp.get({ url: `${Api.CirculationDetail}/${batchId}` });
};

/**
 * 获取传阅明细的反馈列表
 */
export const getCirculationDetailFeedbackApi = (detailId: string, params?: Record<string, any>) => {
  return defHttp.get({ url: `${Api.CirculationDetailFeedback}/${detailId}/feedback`, params });
};

/**
 * 获取传阅批次的未反馈人员列表
 */
export const getUnfeedbackUsersApi = (batchId: string, params?: Record<string, any>) => {
  return defHttp.get({ url: `${Api.CirculationUnfeedbackUsers}/${batchId}/unfeedback-users`, params });
};

/**
 * 发起传阅（带历史记录）
 * @param data 传阅数据
 */
export const sendCirculationWithHistoryApi = (data: {
  bizType: string;          // 业务类型
  bizId: string;            // 业务ID
  bizTitle: string;         // 业务标题
  nodeCode?: string;        // 节点编码
  nodeName?: string;        // 节点名称
  circulateUserName: string; // 传阅人姓名
  circulateUserId: string;   // 传阅人ID
  audienceType?: string;     // 受众类型
  audienceDesc?: string;     // 受众描述
  receivers: Array<{         // 接收人列表
    userId: string;
    userName: string;
  }>;
  circulateTime: number;     // 传阅时间(时间戳)
  remarks?: string;          // 备注
  NeedFeedback: number;      // 是否需要反馈（0-否，1-是）
  opinions?: string;         // 传阅意见
}) => {
  return defHttp.post({ url: Api.CirculationWithHistory, data });
};

