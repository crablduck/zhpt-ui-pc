import { defHttp } from '/@/utils/http/axios';

/**
 * 非OA收文API接口
 * 用于管理不走工作流程的收文，支持直接登记和归档
 */

export interface NonOAReceiptItem {
  id: string;
  docNumber: string;            // 收文编号
  docTitle: string;             // 公文标题
  docUrgent: string;            // 缓急程度
  docSecurity: string;          // 密级
  docFromCompany: string;       // 来文单位
  docFromCompanyContact: string; // 来文单位联系人
  docNo: string;                // 文件字号
  docType: string;              // 文种
  docReceivetime: number;       // 收文时间
  docUser: string;              // 登记人
  docDept: string;              // 登记部门
  docTime: number;              // 登记时间
  docDuetime: number;           // 办理期限
  docPeugeot: string;           // 办阅件标识
  zbDept: string;               // 主办科室
  xbDept: string;               // 协办科室
  dutyDept: string;             // 责任科室
  docClass: string;             // 公文类型
  docPrintnum: number;          // 来文份数
  docTotalnum: number;          // 页数
  mainDoc: string;              // 正文文件ID
  contentFilePath: string;      // 正文文件路径
  attachment: string;           // 附件ID列表
  attachmentPath: string;       // 附件路径列表
  remark: string;               // 摘要/备注
  // 归档相关
  isArchive?: number;           // 是否已归档 (1/2)
  bakStatus?: number;           // 存档状态
  archiveYear?: string;         // 归档年度
  docArchiveDirectory?: string; // 归档目录ID
  docKeepperiod?: string;       // 保管期限
  docCatagory?: string;         // 所属分类
  fileNo?: string;              // 件号
  // 非OA标识
  isNonOA: boolean;             // 是否为非OA收文（始终为true）
}

export interface NonOAReceiptQuery {
  docTitle?: string;
  docNumber?: string;
  docReceivetime?: string;
  docFromCompany?: string;
  docNo?: string;
  docUrgent?: string;
  isArchived?: number;
  currentPage?: number;
  pageSize?: number;
}

enum Api {
  GetNonOAReceiptList = '/api/oa/doc/receive/nonoa/list',
  GetNonOAReceiptInfo = '/api/oa/doc/receive/nonoa',
  CreateNonOAReceipt = '/api/oa/doc/receive/nonoa',
  UpdateNonOAReceipt = '/api/oa/doc/receive/nonoa',
  DeleteNonOAReceipt = '/api/oa/doc/receive/nonoa',
  ArchiveNonOAReceipt = '/api/oa/doc/receive/nonoa/archive',
}

/**
 * 获取非OA收文列表
 */
export const getNonOAReceiptListApi = (params: NonOAReceiptQuery) => {
  return defHttp.get<{ list: NonOAReceiptItem[]; pagination: { currentPage: number; pageSize: number; total: number } }>({ 
    url: Api.GetNonOAReceiptList, 
    params 
  });
};

/**
 * 获取非OA收文详情
 */
export const getNonOAReceiptInfoApi = (id: string) => {
  return defHttp.get<NonOAReceiptItem>({ 
    url: `${Api.GetNonOAReceiptInfo}/${id}` 
  });
};

/**
 * 创建非OA收文（直接保存，不启动工作流）
 */
export const createNonOAReceiptApi = (data: Partial<NonOAReceiptItem>) => {
  return defHttp.post<NonOAReceiptItem>({ 
    url: Api.CreateNonOAReceipt, 
    data: { ...data, isNonOA: true } 
  });
};

/**
 * 更新非OA收文（所有字段可编辑，无流程状态限制）
 */
export const updateNonOAReceiptApi = (id: string, data: Partial<NonOAReceiptItem>) => {
  return defHttp.put<NonOAReceiptItem>({ 
    url: `${Api.UpdateNonOAReceipt}/${id}`, 
    data: { ...data, isNonOA: true } 
  });
};

/**
 * 删除非OA收文
 */
export const deleteNonOAReceiptApi = (id: string) => {
  return defHttp.delete({ 
    url: `${Api.DeleteNonOAReceipt}/${id}` 
  });
};

/**
 * 归档非OA收文（与OA收文归档参数结构一致）
 */
export const archiveNonOAReceiptApi = (data: { 
  docId: string; 
  directoryName: string;
  archiveDocFrom: { 
    docArchiveDirectory: string; 
    docKeepperiod: string; 
    bakStatus: number 
  } 
}) => {
  return defHttp.post({ 
    url: Api.ArchiveNonOAReceipt, 
    data 
  });
};
