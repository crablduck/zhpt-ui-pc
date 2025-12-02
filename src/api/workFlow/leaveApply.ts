import { defHttp } from '/@/utils/http/axios';

enum Api {
  Prefix = '/api/workflow/Form/LeaveApply',
}

export interface FlowLeaveParams {
  userIds: string;
  queryMonth?: string;
}

/**
 * 获取流程请假信息
 */
export function getFlowLeave(params: FlowLeaveParams) {
  return defHttp.get({
    url: `${Api.Prefix}/flowLeave`,
    params,
  });
}
