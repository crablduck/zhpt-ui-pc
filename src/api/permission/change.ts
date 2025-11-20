import { defHttp } from '/@/utils/http/axios';

export enum Api {
  GetChangeList = '/api/permission/change',
  DeleteChange = '/api/permission/change',
}

export interface ChangeListParams {
  organizeName?: string;
  startTime?: string;
  endTime?: string;
  pageSize?: number;
  currentPage?: number;
  sort?: string;
  sidx?: string;
  [key: string]: any;
}

export interface ChangeItem {
  id?: string;
  changeTime?: string | number;
  operationType?: string | number;
  approvalDoc?: string;
  oldName?: string;
  newName?: string;
  description?: string;
  deleteUserId?: string;
  [key: string]: any;
}

export interface ChangeListResult {
  list: ChangeItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  } | null;
}

/**
 * 获取变更列表
 */
export function getChangeList(params: ChangeListParams) {
  return defHttp.get<{ data: ChangeListResult }>({
    url: Api.GetChangeList,
    params,
  });
}

/**
 * 创建变更记录
 */
export function createChange(params: any) {
  return defHttp.post({
    url: Api.GetChangeList,
    data: params,
  });
}

/**
 * 删除变更记录
 */
export function deleteChange(id: string) {
  return defHttp.delete({
    url: `${Api.DeleteChange}/${id}`,
  });
}
