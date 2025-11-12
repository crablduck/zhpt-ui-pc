import { defHttp } from '/@/utils/http/axios';

enum Api {
  UserCirculationList = '/api/common/circulate/user/list',
  SubmitFeedback = '/api/common/circulate/detail',
  MarkRead = '/api/common/circulate/biz/read',
}

/**
 * 获取当前用户的传阅列表
 */
export const getCirculationListApi = (params: Record<string, any>) => {
  const userId = params.userId || '';
  return defHttp.get({ url: `${Api.UserCirculationList}/${userId}`, params });
};

/**
 * 提交传阅反馈
 */
export const submitFeedbackApi = (detailId: string, data: Record<string, any>) => {
  return defHttp.post({ url: `${Api.SubmitFeedback}/${detailId}/feedback`, data });
};

/**
 * 标记传阅为已读
 */
export const markCirculationReadApi = (params: { bizId: string; userId: string; clientType?: string }) => {
  return defHttp.put({ url: Api.MarkRead, params });
};

