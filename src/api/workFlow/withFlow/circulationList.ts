import { defHttp } from '/@/utils/http/axios';

enum Api {
  UserCirculationList = '/api/common/circulate/user/list',
  SubmitFeedback = '/api/common/circulate/detail',
}

/**
 * 获取当前用户的传阅列表
 */
export const getCirculationListApi = (params: Record<string, any>) => {
  return defHttp.get({ url: Api.UserCirculationList, params });
};

/**
 * 提交传阅反馈
 */
export const submitFeedbackApi = (detailId: string, data: Record<string, any>) => {
  return defHttp.post({ url: `${Api.SubmitFeedback}/${detailId}/feedback`, data });
};

