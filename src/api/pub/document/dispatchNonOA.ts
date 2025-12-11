import { defHttp } from '/@/utils/http/axios';

/**
 * 非OA发文API接口
 * 用于管理不走工作流程的发文，支持直接登记和归档
 */

export interface NonOADispatchItem {
  id: string;
  docNo: string;              // 文号
  docTitle: string;           // 公文标题
  docUrgent: string;          // 缓急程度
  docSecurity: string;        // 密级
  openProperty: string;       // 公开属性
  outDoc: string;             // 发往
  docType: string;            // 文种
  docClass: string;           // 公文类型
  docDept: string;            // 拟稿部门ID
  docDeptName: string;        // 拟稿部门名称
  docUserName: string;        // 拟稿人
  docTime: number;            // 拟稿日期
  docDuetime: number;         // 办理期限
  docSendto: string;          // 主送
  docCopyto: string;          // 抄送
  approveDocUrl: string;      // 正文文件路径
  redheadDocUrl: string;      // 套红后正文路径
  attachment: string;         // 附件ID列表
  seeMaterials: string;       // 参阅文件ID列表
  linkPhone: string;          // 联系电话
  docPrintnum: number;        // 打印份数
  docTotalnum: number;        // 总页数
  remark: string;             // 备注
  // 归档相关
  hasArchived?: number;       // 是否已归档 (0/1)
  archiveYear?: string;       // 归档年度
  docArchiveDirectory?: string; // 归档目录ID
  categoryName?: string;      // 归档目录名称
  fileNumber?: string;        // 件号
  // 非OA标识
  isNonOA: boolean;           // 是否为非OA发文（始终为true）
}

export interface NonOADispatchQuery {
  docTitle?: string;
  docTime?: [string, string];
  docNo?: string;
  docDeptName?: string;
  docUserName?: string;
  docUrgent?: string;
  hasArchived?: number;
  currentPage?: number;
  pageSize?: number;
}

enum Api {
  GetNonOADispatchList = '/api/oa/doc/dispath/nonoa/list',
  GetNonOADispatchInfo = '/api/oa/doc/dispath/nonoa',
  CreateNonOADispatch = '/api/oa/doc/dispath/nonoa',
  UpdateNonOADispatch = '/api/oa/doc/dispath/nonoa',
  DeleteNonOADispatch = '/api/oa/doc/dispath/nonoa',
  ArchiveNonOADispatch = '/api/oa/doc/dispath/nonoa/archive',
}

/**
 * 获取非OA发文列表
 */
export const getNonOADispatchListApi = (params: NonOADispatchQuery) => {
  return defHttp.get<{ list: NonOADispatchItem[]; total: number }>({ 
    url: Api.GetNonOADispatchList, 
    params 
  });
};

/**
 * 获取非OA发文详情
 */
export const getNonOADispatchInfoApi = (id: string) => {
  return defHttp.get<NonOADispatchItem>({ 
    url: `${Api.GetNonOADispatchInfo}/${id}` 
  });
};

/**
 * 创建非OA发文（直接保存，不启动工作流）
 */
export const createNonOADispatchApi = (data: Partial<NonOADispatchItem>) => {
  return defHttp.post<NonOADispatchItem>({ 
    url: Api.CreateNonOADispatch, 
    data: { ...data, isNonOA: true } 
  });
};

/**
 * 更新非OA发文（所有字段可编辑，无流程状态限制）
 */
export const updateNonOADispatchApi = (id: string, data: Partial<NonOADispatchItem>) => {
  return defHttp.put<NonOADispatchItem>({ 
    url: `${Api.UpdateNonOADispatch}/${id}`, 
    data: { ...data, isNonOA: true } 
  });
};

/**
 * 删除非OA发文
 */
export const deleteNonOADispatchApi = (id: string) => {
  return defHttp.delete({ 
    url: `${Api.DeleteNonOADispatch}/${id}` 
  });
};

/**
 * 归档非OA发文（与OA发文归档参数结构一致）
 */
export const archiveNonOADispatchApi = (data: { 
  docId: string; 
  directoryName: string;
  archiveDocFrom: { 
    docArchiveDirectory: string; 
    docKeepperiod: string; 
    bakStatus: number 
  } 
}) => {
  return defHttp.post({ 
    url: Api.ArchiveNonOADispatch, 
    data 
  });
};
