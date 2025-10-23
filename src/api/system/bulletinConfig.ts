import { defHttp } from '/@/utils/http/axios';

enum Api {
  Prefix = '/api/pub/bulletin-config',
}

// ==================== 公告模板配置相关接口 ====================

// 分页查询公告模板列表
export function getBulletinConfigListApi(params: BulletinConfigListParams) {
  return defHttp.get({ 
    url: Api.Prefix + '/list', 
    params 
  });
}

// 创建公告模板
export function createBulletinConfigApi(data: BulletinConfigCrForm) {
  return defHttp.post({ 
    url: Api.Prefix, 
    data 
  });
}

// 更新公告模板
export function updateBulletinConfigApi(id: string, data: BulletinConfigUpForm) {
  return defHttp.put({ 
    url: Api.Prefix + '/' + id, 
    data 
  });
}

// 获取公告模板详情
export function getBulletinConfigInfoApi(id: string) {
  return defHttp.get({ 
    url: Api.Prefix + '/' + id 
  });
}

// 删除公告模板
export function deleteBulletinConfigApi(id: string) {
  return defHttp.delete({ 
    url: Api.Prefix + '/' + id 
  });
}

// 根据编码获取配置
export function getBulletinConfigByCodeApi(modCode: string) {
  return defHttp.get({ 
    url: Api.Prefix + '/code/' + modCode 
  });
}

// ==================== 类型定义 ====================

// 公告模板列表查询参数
export interface BulletinConfigListParams {
  modCode?: string;
  modName?: string;
  keyword?: string;
  pageSize?: number;
  currentPage?: number;
  sort?: string;
  sidx?: string;
  pagination?: string;
}

// 创建公告模板对象
export interface BulletinConfigCrForm {
  modCode?: string;
  modName: string;
  isLimit?: number;
  isSms?: number;
  isEditTimer?: number;
  enableFlow?: number;
  flowTemplateId?: string;
  enabledMark?: number;
  sortCode?: number;
  description?: string;
}

// 修改公告模板对象
export interface BulletinConfigUpForm {
  modCode?: string;
  modName: string;
  isLimit?: number;
  isSms?: number;
  isEditTimer?: number;
  enableFlow?: number;
  flowTemplateId?: string;
  enabledMark?: number;
  sortCode?: number;
  description?: string;
}

// 公告模板详情对象
export interface BulletinConfigInfoVO {
  id: string;
  modCode?: string;
  modName: string;
  isLimit?: number;
  isSms?: number;
  isEditTimer?: number;
  enableFlow?: number;
  flowTemplateId?: string;
  flowTemplateName?: string;
  enabledMark?: number;
  sortCode?: number;
  description?: string;
}

// 公告模板列表视图VO
export interface BulletinConfigListVO {
  id: string;
  modCode?: string;
  modName: string;
  isLimit?: number;
  isSms?: number;
  isEditTimer?: number;
  enableFlow?: number;
  flowTemplateId?: string;
  enabledMark?: number;
  sortCode?: number;
  description?: string;
  creatorTime?: string;
  lastModifyTime?: string;
}

// 分页返回数据
export interface BulletinConfigPageResult {
  list: BulletinConfigListVO[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

// 通用返回结果
export interface ActionResult<T = any> {
  code: number;
  msg: string;
  data: T;
}