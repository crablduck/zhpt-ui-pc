/**
 * 模板配置管理 API（红头模板 + 正文模板）
 * 基于接口文档：/api/oa/doc/header/*
 */

import { defHttp } from '/@/utils/http/axios';

// ==================== 接口地址 ====================
enum Api {
  List = '/api/oa/doc/header/list',
  Create = '/api/oa/doc/header',
  Detail = '/api/oa/doc/header',
  Update = '/api/oa/doc/header',
  Delete = '/api/oa/doc/header',
}

// ==================== 请求类型 ====================

/**
 * 列表查询参数
 */
export interface DocHeaderListParams {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  id?: string;
  headerName?: string; // 模板名称
  templateType?: string; // 模板类型：1-红头模板, 2-正文模板
  docClassType?: string; // 应用范围：行政,党委,行政办公室
  status?: number; // 状态：0-禁用, 1-启用
  footerType?: string; // 底纹类型
  creatorUserId?: string;
  creatorUserName?: string;
  lastModifyUserId?: string;
  lastModifyUserName?: string;
  startTime?: string;
  endTime?: string;
}

/**
 * 创建模板表单
 */
export interface DocHeaderCrForm {
  headerName: string; // 模板名称
  templateType: string; // 模板类型：1-红头模板, 2-正文模板
  docClassType: string; // 应用范围
  status: number | string; // 状态：0-禁用, 1-启用
  footerType?: string; // 底纹类型
  attachId?: string; // 附件ID
}

/**
 * 更新模板表单
 */
export interface DocHeaderUpForm {
  headerName: string;
  templateType: string; // 模板类型：1-红头模板, 2-正文模板
  docClassType: string;
  status: number | string;
  footerType?: string;
  attachId?: string; // 附件ID
}

// ==================== 响应类型 ====================

/**
 * 列表项 VO
 */
export interface DocHeaderListVO {
  id: string;
  headerName: string; // 模板名称
  templateType: string; // 模板类型：1-红头模板, 2-正文模板
  docClassType: string; // 应用范围
  status: number; // 状态
  footerType: string; // 底纹类型
  creatorUserId: string;
  creatorTime: string;
  lastModifyUserId: string;
  lastModifyTime: string;
}

/**
 * 详情 VO
 */
export interface DocHeaderInfoVO {
  id: string;
  headerName: string;
  templateType: string; // 模板类型：1-红头模板, 2-正文模板
  docClassType: string;
  status: number | string;
  footerType: string;
  attachId?: string; // 附件ID
  attachmentObj?: {
    id: string;
    fileName: string;
    originalFilename: string;
    path: string;
    ext: string;
    size: number;
    displayFileSize: string;
    contentType: string;
    documentFile: boolean;
    imageFile: boolean;
    videoFile: boolean;
  };
  creatorUserId: string;
  creatorTime: string;
  lastModifyUserId: string;
  lastModifyTime: string;
}

// ==================== API 函数 ====================

/**
 * 1. 分页查询模板列表
 */
export function getRedTempListApi(params: DocHeaderListParams) {
  return defHttp.get<{
    list: DocHeaderListVO[];
    pagination: {
      currentPage: number;
      pageSize: number;
    total: number;
    };
  }>({
    url: Api.List,
    params,
  });
}

/**
 * 2. 创建模板
 */
export function createRedTempApi(data: DocHeaderCrForm) {
  return defHttp.post({
    url: Api.Create,
    data,
  });
}

/**
 * 3. 获取模板详情
 */
export function getRedTempDetailApi(id: string) {
  return defHttp.get<{ data: DocHeaderInfoVO }>({
    url: `${Api.Detail}/${id}`,
  });
}

/**
 * 4. 更新模板
 */
export function updateRedTempApi(id: string, data: DocHeaderUpForm) {
  return defHttp.put({
    url: `${Api.Update}/${id}`,
    data,
  });
  }

/**
 * 5. 删除模板
 */
export function deleteRedTempApi(id: string) {
  return defHttp.delete({
    url: `${Api.Delete}/${id}`,
  });
}

/**
 * 切换状态（自定义方法，基于更新接口）
 */
export function toggleRedTempStatusApi(id: string, status: number) {
  return defHttp.put({
    url: `${Api.Update}/${id}`,
    data: { status },
  });
}
