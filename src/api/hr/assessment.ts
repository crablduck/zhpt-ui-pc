import { defHttp } from '/@/utils/http/axios';

export enum Api {
  GetPageList = '/api/hr/assessment/config/getPageList',
  GetDetail = '/api/hr/assessment/config',
  Create = '/api/hr/assessment/config',
  Update = '/api/hr/assessment/config',
  Delete = '/api/hr/assessment/config',
  // 配额配置相关
  ConfigItemGetListWithLastYear = '/api/hr/assessment/config-item/getListWithLastYear',
  ConfigItemBatchSave = '/api/hr/assessment/config-item/batchSave',
  // 考评科室相关
  DeptpoolGetPageList = '/api/hr/assessment/deptpool/getPageList',
  DeptpoolGetDetail = '/api/hr/assessment/deptpool/getDetail',
  DeptpoolCreate = '/api/hr/assessment/deptpool/create',
  DeptpoolUpdate = '/api/hr/assessment/deptpool/update',
  DeptpoolDelete = '/api/hr/assessment/deptpool/delete',
  // 年度考核主表（个人上报）
  AssessmentMainPage = '/api/hr/assessment/main/page',
  AssessmentMainDetail = '/api/hr/assessment/main/detail',
  AssessmentMainSimple = '/api/hr/assessment/main',
  AssessmentMainSave = '/api/hr/assessment/main/save',
  AssessmentMainDelete = '/api/hr/assessment/main/delete',
  AssessmentMainWithdraw = '/api/hr/assessment/main/withdraw',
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
  startTime?: number;
  endTime?: number;
  auditDate?: number;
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

/**
 * 获取配额配置列表（包含前一年数据）
 */
export function getAssessmentConfigItemListWithLastYear(params: any) {
  return defHttp.post({
    url: Api.ConfigItemGetListWithLastYear,
    data: params,
  });
}

/**
 * 批量保存配额配置（创建/更新）
 */
export function saveAssessmentConfigItems(params: any) {
  return defHttp.post({
    url: Api.ConfigItemBatchSave,
    data: params,
  });
}

// ==================== 考评科室相关 ====================

export interface AssessmentDeptpoolQuery {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  deptPoolId?: string;
  assessmentYear?: number;
  deptName?: string;
  deptId?: string;
  deptType?: number;
  hasCheckGroup?: number;
  participantName?: string;
}

export interface AssessmentDeptpoolListItem {
  id: string;
  assessmentYear: number;
  deptName: string;
  deptId: string;
  deptType: number;
  deptTypeName: string;
  hasCheckGroup: number;
  hasCheckGroupName: string;
  deptMemberCount: number;
  checkGroupMemberCount: number;
  participantCount: number;
  nonParticipantCount: number;
  undeterminedGradeCount: number;
  notParticipatingCount: number;
  createTime: string;
  createUser: string;
  createUserName: string;
  modifyTime: string;
  modifyUser: string;
  modifyUserName: string;
}

export interface DeptpoolPageListResult {
  list: AssessmentDeptpoolListItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

/**
 * 获取考评科室分页列表
 */
export function getAssessmentDeptpoolPageList(params: AssessmentDeptpoolQuery) {
  return defHttp.post<{ data: DeptpoolPageListResult }>({
    url: Api.DeptpoolGetPageList,
    data: params,
  });
}

/**
 * 获取考评科室详情
 */
export function getAssessmentDeptpoolDetail(assessmentYear: number, id: string) {
  return defHttp.get({
    url: `${Api.DeptpoolGetDetail}/${assessmentYear}/${id}`,
  });
}

/**
 * 创建考评科室
 */
export function createAssessmentDeptpool(params: any) {
  return defHttp.post({
    url: Api.DeptpoolCreate,
    data: params,
  });
}

/**
 * 更新考评科室
 */
export function updateAssessmentDeptpool(id: string, params: any) {
  return defHttp.put({
    url: `${Api.DeptpoolUpdate}/${id}`,
    data: params,
  });
}

/**
 * 删除考评科室
 */
export function deleteAssessmentDeptpool(id: string) {
  return defHttp.delete({
    url: `${Api.DeptpoolDelete}/${id}`,
  });
}

// ==================== 年度考核主表（个人上报） ====================

// 对应文档 HrYearAssessmentMainQuery
export interface AssessmentMainQuery {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  id?: string;
  assessmentYear?: string;
  userId?: string;
  deptPoolId?: string;
  deptId?: string;
  deptName?: string;
  reportStatus?: number;
  flowStatus?: number;
}

export interface AssessmentMainPageResult {
  list: any[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

/**
 * 获取年度考核主表分页列表
 */
export function getAssessmentMainPageList(params: AssessmentMainQuery) {
  return defHttp.post<{ data: AssessmentMainPageResult }>({
    url: Api.AssessmentMainPage,
    data: params,
  });
}

/**
 * 根据 userId 获取年度考核上报详情（包含 paperList 等）
 */
export function getAssessmentMainDetailByUser(assessmentYear: number, userId: string) {
  return defHttp.get({
    url: `${Api.AssessmentMainDetail}/${assessmentYear}/${userId}`,
  });
}

/**
 * 根据 userId 获取年度考核简单信息
 */
export function getAssessmentMainSimpleByUser(userId: string) {
  return defHttp.get({
    url: `${Api.AssessmentMainSimple}/${userId}`,
  });
}

/**
 * 新增或更新年度考核（个人上报）
 */
export function saveAssessmentMain(data: any) {
  return defHttp.post({
    url: Api.AssessmentMainSave,
    data,
  });
}

/**
 * 删除年度考核
 */
export function deleteAssessmentMain(id: string) {
  return defHttp.delete({
    url: `${Api.AssessmentMainDelete}/${id}`,
  });
}

/**
 * 撤回年度考核
 */
export function withdrawAssessmentMain(id: string) {
  return defHttp.post({
    url: `${Api.AssessmentMainWithdraw}/${id}`,
  });
}
