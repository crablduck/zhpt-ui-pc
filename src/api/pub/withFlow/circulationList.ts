import { defHttp } from '/@/utils/http/axios';

enum Api {
  CirculationList = '/api/oa/circulation/list',
  SubmitFeedback = '/api/oa/circulation/feedback/submit',
  FlowTemplateList = '/api/oa/circulation/flowTemplateList',
}

/**
 * 传阅列表(待阅/已阅)
 */
export const getCirculationListApi = (params: any) => {
  return defHttp.get({ url: Api.CirculationList, params });
};

/**
 * 提交反馈
 */
export const submitFeedbackApi = (data: any) => {
  return defHttp.post({ url: Api.SubmitFeedback, data });
};

/**
 * 获取流程模板列表(用于下拉选择)
 */
export const getFlowTemplateListApi = () => {
  return defHttp.get({ url: Api.FlowTemplateList });
};

