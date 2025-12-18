import { defHttp } from '/@/utils/http/axios';
import type { FlowLeaveParams } from '/@/api/workFlow/leaveApply';

export interface AttendanceLeaveParams extends FlowLeaveParams {
  // 考勤单据ID（kqId），在查看/编辑/审批模式下由流程表单的 config.id 传入
  kqId?: string;
}

/**
 * 获取考勤请假信息（按考勤单据维度）
 * 仅在“查看 / 编辑 / 审批”模式下初始化使用，其它场景仍使用 getFlowLeave
 */
export function getAttendanceLeaveList(params: AttendanceLeaveParams) {
  return defHttp.get({
    url: '/api/hr/attendance/leave/list',
    params,
  });
}
