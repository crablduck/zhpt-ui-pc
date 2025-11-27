import { defHttp } from '/@/utils/http/axios';

export enum Api {
  GetPageList = '/api/hr/assessment/config/getPageList',
  GetDetail = '/api/hr/assessment/config',
  Create = '/api/hr/assessment/config',
  Update = '/api/hr/assessment/config',
  Delete = '/api/hr/assessment/config',
}

export interface AssessmentConfigQuery {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  configId?: string;
  assessmentYear?: string;
  startTime?: string;
  endTime?: string;
  isCurrent?: number;
}

export interface AssessmentConfigListItem {
  id: string;
  assessmentYear: number;
  startTime: string;
  endTime: string;
  status: number;
  statusName: string;
  modifyTime: string;
  modifyUser: string;
  modifyUserName: string;
}

export interface AssessmentConfigDetail {
  id: string;
  assessmentYear: number;
  startTime: string;
  endTime: string;
  remark?: string;
  isCurrent: number;
  status: number;
  statusName: string;
  createTime: string;
  createUser: string;
  createUserName: string;
  modifyTime: string;
  modifyUser: string;
  modifyUserName: string;
}

export interface AssessmentConfigForm {
  id?: string;
  assessmentYear: string;
  startTime?: string;
  endTime?: string;
  auditDate?: string;
  status?: number;
}

export interface PageListResult {
  list: AssessmentConfigListItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

/**
 * 获取年度考核配置分页列表
 */
export function getAssessmentConfigPageList(params: AssessmentConfigQuery) {
  return defHttp.post<{ data: PageListResult }>({
    url: Api.GetPageList,
    data: params,
  });
}

/**
 * 获取年度考核配置详情
 */
export function getAssessmentConfigDetail(id: string) {
  return defHttp.get<{ data: AssessmentConfigDetail }>({
    url: `${Api.GetDetail}/${id}`,
  });
}

/**
 * 创建年度考核配置
 */
export function createAssessmentConfig(params: AssessmentConfigForm) {
  return defHttp.post({
    url: Api.Create,
    data: params,
  });
}

/**
 * 更新年度考核配置
 */
export function updateAssessmentConfig(id: string, params: AssessmentConfigForm) {
  return defHttp.put({
    url: `${Api.Update}/${id}`,
    data: params,
  });
}

/**
 * 删除年度考核配置
 */
export function deleteAssessmentConfig(id: string) {
  return defHttp.delete({
    url: `${Api.Delete}/${id}`,
  });
}
