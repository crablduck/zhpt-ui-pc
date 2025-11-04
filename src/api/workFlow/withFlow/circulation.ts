import { defHttp } from '/@/utils/http/axios';

enum Api {
  CirculationPage = '/api/oa/circulation/page',
  CirculationDetail = '/api/oa/circulation/detail',
  CirculationRecord = '/api/oa/circulation/record',
  FeedbackRecord = '/api/oa/circulation/feedback',
  FlowTemplateList = '/api/oa/circulation/flowTemplateList',
}

/**
 * 传阅管理分页列表
 */
export const getCirculationPageApi = (params: any) => {
  return defHttp.get({ url: Api.CirculationPage, params });
};

/**
 * 传阅详情
 */
export const getCirculationDetailApi = (id: string) => {
  return defHttp.get({ url: `${Api.CirculationDetail}/${id}` });
};

/**
 * 传阅记录
 */
export const getCirculationRecordApi = (id: string) => {
  return defHttp.get({ url: `${Api.CirculationRecord}/${id}` });
};

/**
 * 反馈记录
 */
export const getFeedbackRecordApi = (id: string) => {
  return defHttp.get({ url: `${Api.FeedbackRecord}/${id}` });
};

/**
 * 获取流程模板列表(用于下拉选择)
 */
export const getFlowTemplateListApi = () => {
  return defHttp.get({ url: Api.FlowTemplateList });
};

