import { defHttp } from '/@/utils/http/axios';

// 考核模板管理
export enum TemplateApi {
  GetPageList = '/api/hr/assessment/quotas-template/getPageList',
  GetList = '/api/hr/assessment/quotas-template/getList',
  GetDetail = '/api/hr/assessment/quotas-template',
  Create = '/api/hr/assessment/quotas-template',
  Update = '/api/hr/assessment/quotas-template',
  Delete = '/api/hr/assessment/quotas-template',
  BatchDelete = '/api/hr/assessment/quotas-template/batchDelete',
}

// 考核模板指标管理
export enum QuotasDetailApi {
  GetPageList = '/api/hr/assessment/quotas-detail/getPageList',
  GetList = '/api/hr/assessment/quotas-detail/list',
  GetDetail = '/api/hr/assessment/quotas-detail/getDetail',
  Create = '/api/hr/assessment/quotas-detail/create',
  Update = '/api/hr/assessment/quotas-detail/update',
  Delete = '/api/hr/assessment/quotas-detail/delete',
  BatchDelete = '/api/hr/assessment/quotas-detail/batchDelete',
  GetListByTemplate = '/api/hr/assessment/quotas-detail/getListByTemplate',
  GetListByParent = '/api/hr/assessment/quotas-detail/getListByParent',
  GetTreeByTemplate = '/api/hr/assessment/quotas-detail/getTreeByTemplate',
}

// 模板查询参数
export interface TemplateQuery {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  templateId?: string;
  templateName?: string;
  templateType?: string;
  isDefault?: number;
  status?: number;
  startTime?: string;
  endTime?: string;
}

// 模板列表项
export interface TemplateListItem {
  id: string;
  templateName: string;
  templateType: string;
  templateDesc: string;
  isDefault: number;
  status: number;
  createTime: string;
  createUser: string;
  modifyTime: string;
  modifyUser: string;
}

// 模板表单
export interface TemplateForm {
  id?: string;
  templateName: string;
  templateType: string;
  templateDesc?: string;
  isDefault?: number;
  status?: number;
}

// 指标查询参数
export interface QuotasDetailQuery {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  quotasId?: string;
  title?: string;
  parentId?: string;
  templateId?: string;
}

// 指标详情
export interface QuotasDetailItem {
  id: string;
  title: string;
  parentId: string;
  parentName: string;
  score: number;
  defaultScore: number;
  sortSeq: number;
  templateId: string;
  children?: QuotasDetailItem[];
  createTime: string;
  createUser: string;
  modifyTime: string;
  modifyUser: string;
}

// 指标表单
export interface QuotasDetailForm {
  id?: string;
  title: string;
  parentId?: string;
  score?: number;
  defaultScore?: number;
  sortSeq?: number;
  templateId: string;
}

export interface PageListResult<T> {
  list: T[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

/**
 * 获取考核模板分页列表
 */
export function getTemplatePageList(params: TemplateQuery) {
  return defHttp.get<{ data: PageListResult<TemplateListItem> }>({
    url: TemplateApi.GetPageList,
    params: params,
  });
}

/**
 * 获取考核模板列表-所有模板
 */
export function getTemplateList() {
  return defHttp.get<{ data: TemplateListItem[] }>({
    url: TemplateApi.GetList,
  });
}

/**
 * 获取考核模板详情
 */
export function getTemplateDetail(id: string) {
  return defHttp.get<{ data: TemplateListItem }>({
    url: `${TemplateApi.GetDetail}/${id}`,
  });
}

/**
 * 创建考核模板
 */
export function createTemplate(params: TemplateForm) {
  return defHttp.post({
    url: TemplateApi.Create,
    data: params,
  });
}

/**
 * 更新考核模板
 */
export function updateTemplate(id: string, params: TemplateForm) {
  return defHttp.put({
    url: `${TemplateApi.Update}/${id}`,
    data: params,
  });
}

/**
 * 删除考核模板
 */
export function deleteTemplate(id: string) {
  return defHttp.delete({
    url: `${TemplateApi.Delete}/${id}`,
  });
}

/**
 * 批量删除考核模板
 */
export function batchDeleteTemplate(ids: string[]) {
  return defHttp.delete({
    url: TemplateApi.BatchDelete,
    data: ids,
  });
}

/**
 * 获取某模板指标分页列表
 */
export function getQuotasDetailPageList(params: QuotasDetailQuery) {
  return defHttp.get<{ data: PageListResult<QuotasDetailItem> }>({
    url: QuotasDetailApi.GetPageList,
    params: params,
  });
}

/**
 * 获取模板内指标列表
 */
export function getQuotasDetailList(templateId: string, parentId: string) {
  return defHttp.get<{ data: QuotasDetailItem[] }>({
    url: `${QuotasDetailApi.GetList}/${templateId}/${parentId}`,
  });
}

/**
 * 获取模板指标详情
 */
export function getQuotasDetailDetail(id: string) {
  return defHttp.get<{ data: QuotasDetailItem }>({
    url: `${QuotasDetailApi.GetDetail}/${id}`,
  });
}

/**
 * 创建模板指标
 */
export function createQuotasDetail(params: QuotasDetailForm) {
  return defHttp.post({
    url: QuotasDetailApi.Create,
    data: params,
  });
}

/**
 * 更新模板指标
 */
export function updateQuotasDetail(id: string, params: QuotasDetailForm) {
  return defHttp.put({
    url: `${QuotasDetailApi.Update}/${id}`,
    data: params,
  });
}

/**
 * 删除模板指标
 */
export function deleteQuotasDetail(id: string) {
  return defHttp.delete({
    url: `${QuotasDetailApi.Delete}/${id}`,
  });
}

/**
 * 批量删除模板指标
 */
export function batchDeleteQuotasDetail(ids: string[]) {
  return defHttp.delete({
    url: QuotasDetailApi.BatchDelete,
    data: ids,
  });
}

/**
 * 根据模板获取指标列表
 */
export function getQuotasDetailListByTemplate(templateId: string) {
  return defHttp.get<{ data: QuotasDetailItem[] }>({
    url: `${QuotasDetailApi.GetListByTemplate}/${templateId}`,
  });
}

/**
 * 根据父级获取指标列表
 */
export function getQuotasDetailListByParent(parentId: string) {
  return defHttp.get<{ data: QuotasDetailItem[] }>({
    url: `${QuotasDetailApi.GetListByParent}/${parentId}`,
  });
}

/**
 * 获取模板指标树
 */
export function getQuotasDetailTreeByTemplate(templateId: string) {
  return defHttp.get<{ data: QuotasDetailItem[] }>({
    url: `${QuotasDetailApi.GetTreeByTemplate}/${templateId}`,

    // url: `${QuotasDetailApi.GetTreeByTemplate}/1996087888659386370`,
  });
}
