import { defHttp } from '/@/utils/http/axios';

enum Api {
  CirculationList = '/api/common/circulate/list',
  CirculationDetail = '/api/common/circulate',
  CirculationDetailFeedback = '/api/common/circulate/detail',
  CirculationUnfeedbackUsers = '/api/common/circulate',
  CirculationAdd = '/api/common/circulate/add',
  CirculationReceiverUpdate = '/api/common/circulate/receivers',
  CirculationBizUsers = '/api/common/circulate/biz',
  CirculationMarkRead = '/api/common/circulate/biz/read',
  CirculationRemind = '/api/common/circulate/detail',
  CirculationDelete = '/api/common/circulate',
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
 * 创建传阅（过滤已存在的传阅人，只创建新增的传阅记录）
 * @param data 传阅数据
 */
export const sendCirculationWithHistoryApi = (data: {
  id?: string;              // 传阅批次ID（可选）
  bizType: string;          // 业务类型
  bizId: string;            // 业务ID
  bizTitle?: string;        // 业务标题
  flowId?: string;          // 流程ID
  nodeCode?: string;        // 节点编码
  nodeName?: string;        // 节点名称
  circulateUserName?: string; // 传阅人姓名
  circulateUserId: string;   // 传阅人ID
  audienceType?: string;     // 受众类型
  audienceDesc?: string;     // 受众描述
  receivers: Array<{         // 接收人列表
    userId: string;
    userName: string;
  }>;
  circulateTime?: string | number;     // 传阅时间
  remarks?: string;          // 备注
  NeedFeedback?: number;     // 是否需要反馈（0-否，1-是）
  opinions?: string;         // 传阅意见
}) => {
  return defHttp.post({ url: Api.CirculationAdd, data });
};

/**
 * 根据业务ID获取传阅人列表（区分待阅、已阅）
 */
export const getCirculationBizUsersApi = (params: { bizId: string; bizType: string }) => {
  return defHttp.get({ url: `${Api.CirculationBizUsers}/${params.bizId}/users`, params: { bizType: params.bizType } });
};

/**
 * 更新传阅接收人（待阅列表支持删除新增）
 */
export const updateCirculationReceiversApi = (data: {
  id: string;                // 传阅ID
  bizId: string;             // 业务主键/实例ID
  circulateUserId: string;   // 传阅发起人ID
  circulateUserName?: string;// 传阅发起人姓名
  addReceivers?: Array<{     // 新增的接收人列表
    userId: string;
    userName: string;
  }>;
  removeReceiverIds?: string[]; // 要删除的接收人ID列表
  opinions?: string;         // 传阅意见
  needFeedback?: number;     // 是否需要反馈（0-否，1-是）
}) => {
  return defHttp.put({ url: Api.CirculationReceiverUpdate, data });
};

/**
 * 标记传阅为已读
 */
export const markCirculationReadApi = (params: { bizId: string; userId: string; clientType?: string }) => {
  return defHttp.put({ url: Api.CirculationMarkRead, params });
};

/**
 * 催阅
 */
export const remindCirculationApi = (detailId: string) => {
  return defHttp.post({ url: `${Api.CirculationRemind}/${detailId}/remind` });
};

/**
 * 删除传阅
 */
export const deleteCirculationApi = (batchId: string) => {
  return defHttp.delete({ url: `${Api.CirculationDelete}/${batchId}` });
};

