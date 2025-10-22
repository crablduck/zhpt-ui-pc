import { defHttp } from '/@/utils/http/axios';

enum Api {
  GetDispatchList = '/api/dispatch/list',
  GetDispatchInfo = '/api/dispatch/info',
  CreateDispatch = '/api/dispatch',
  UpdateDispatch = '/api/dispatch',
  DeleteDispatch = '/api/dispatch',
  ArchiveDispatch = '/api/dispatch/archive',
}

export const getDispatchListApi = (params) => defHttp.get({ url: Api.GetDispatchList, params });

export const getDispatchInfoApi = (id) => defHttp.get({ url: `${Api.GetDispatchInfo}/${id}` });

export const createDispatchApi = (data) => defHttp.post({ url: Api.CreateDispatch, data });

export const updateDispatchApi = (id, data) => defHttp.put({ url: `${Api.UpdateDispatch}/${id}`, data });

export const deleteDispatchApi = (id) => defHttp.delete({ url: `${Api.DeleteDispatch}/${id}` });

export const archiveDispatchApi = (ids) => defHttp.post({ url: Api.ArchiveDispatch, data: { ids } });