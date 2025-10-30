import { defHttp } from '/@/utils/http/axios';

enum Api {
  Prefix = '/api/oa/doc/header',
  ListByTempType = '/api/oa/doc/header/listByTempType',
}

/**
 * 分页查询红头模板列表
 */
export function getRedTempListApi(params) {
  return defHttp.get({
    url: Api.Prefix + '/list',
    params,
  });
}

/**
 * 根据模板类型获取模板列表
 */
export function getRedTempByTypeApi(params: { tempType: number | string }) {
  return defHttp.get({
    url: Api.ListByTempType,
    params,
  });
}

/**
 * 创建红头模板
 */
export function createRedTempApi(data) {
  return defHttp.post({
    url: Api.Prefix,
    data,
  });
}

/**
 * 更新红头模板
 */
export function updateRedTempApi(id: string, data) {
  return defHttp.put({
    url: `${Api.Prefix}/${id}`,
    data,
  });
}

/**
 * 获取红头模板详情
 */
export function getRedTempInfoApi(id: string) {
  return defHttp.get<{
    code: number;
    msg: string;
    data: {
      id: string;
      headerName: string;
      tempType: string;
      docClassType: string;
      status: string;
      attachId: string;
      attachmentObj: any;
      creatorUserId: string;
      creatorTime: number;
      lastModifyUserId: string;
      lastModifyTime: number;
    };
  }>({
    url: `${Api.Prefix}/${id}`,
  });
}

/**
 * 获取红头模板详情（别名）
 */
export const getRedTempDetailApi = getRedTempInfoApi;

/**
 * 删除红头模板
 */
export function deleteRedTempApi(id: string) {
  return defHttp.delete({
    url: `${Api.Prefix}/${id}`,
  });
}

/**
 * 切换红头模板状态
 */
export function toggleRedTempStatusApi(id: string, status: number) {
  return defHttp.put({
    url: `${Api.Prefix}/${id}/status`,
    data: { status },
  });
}
