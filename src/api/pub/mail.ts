import { defHttp } from '/@/utils/http/axios';

export enum Api {
  GetAttachList = '/api/permission/OrganizeAttach',
  GetAttachDetail = '/api/permission/OrganizeAttach',
  CreateAttach = '/api/permission/OrganizeAttach',
  UpdateAttach = '/api/permission/OrganizeAttach',
}

export interface AttachListParams {
  organizeId?: string;
  creatorTime?: string;
  pageSize?: number;
  currentPage?: number;
  sort?: string;
  sidx?: string;
  [key: string]: any;
}

export interface AttachItem {
  id?: string;
  sendTime?: string | number;
  senderDeptName?: string;
  title?: string;
  type?: string;
  describe?: string;
  operater?: string;
  [key: string]: any;
}

export interface AttachListResult {
  list: AttachItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  } | null;
}

export interface AttachDetail {
  id?: string;
  organizeId?: string;
  organizeName?: string;
  attachmentTitle?: string;
  description?: string;
  attachmentId?: string;
  creatorUserName?: string;
  creatorUserId?: string;
  attachmentType?: string;
  attachmentInfo?: Array<{
    id: string;
    originalFilename: string;
    [key: string]: any;
  }>;
  [key: string]: any;
}

export interface CreateAttachParams {
  organizeId: string;
  organizeName: string;
  attachmentTitle: string;
  description: string;
  attachmentId: string; // 多个用逗号隔开
  creatorUserName: string;
  creatorUserId: string;
  attachmentType: string;
}

/**
 * 获取附件列表
 */
export function getAttachList(params: AttachListParams) {
  return defHttp.get<{ data: AttachListResult }>({
    url: Api.GetAttachList,
    params,
  });
}

/**
 * 获取附件详情
 */
export function getAttachDetail(id: string) {
  return defHttp.get<{ data: AttachDetail }>({
    url: `${Api.GetAttachDetail}/${id}`,
  });
}

/**
 * 新建附件
 */
export function createAttach(params: CreateAttachParams) {
  return defHttp.post({
    url: Api.CreateAttach,
    data: params,
  });
}

/**
 * 更新附件
 */
export function updateAttach(id: string, params: CreateAttachParams) {
  return defHttp.put({
    url: `${Api.UpdateAttach}/${id}`,
    data: params,
  });
}

/**
 * 删除附件
 */
export function deleteAttach(id: string) {
  return defHttp.delete({
    url: `${Api.GetAttachList}/${id}`,
  });
}
