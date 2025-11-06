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
 * @param data.taskId - 任务ID
 * @param data.circulateUserIds - 传阅人员ID列表
 * @param data.needFeedback - 是否需要反馈（0-否，1-是）
 */
export const sendCirculationWithHistoryApi = (data: {
  taskId: string;
  circulateUserIds: string[];
  needFeedback: number;
}) => {
  return defHttp.post({ url: Api.CirculationWithHistory, data });
};

