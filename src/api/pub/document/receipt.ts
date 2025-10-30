import { defHttp } from '/@/utils/http/axios';
import { 
  mockReceiptList, 
  mockReceiptFlowInfoMap, 
  generateId, 
  getCurrentTime, 
  mockDelay 
} from './receiptMock';

// 是否使用Mock数据 (开发阶段使用，后续对接真实API时改为false)
const USE_MOCK = false;

// 后端接口数据模型 (与接口文档完全对应)
export interface DocReceiveListVO {
  id: string;
  docFromcompany: string;           // 来文单位
  docFromcompanyContract: string;   // 来文单位联系人
  docTitle: string;                 // 公文标题
  docSendto: string;                // 主送
  docNumber: string;                // 收文编号
  docNo: string;                    // 文字号
  docUrgent: string;                // 紧急程度
  docSecurity: string;              // 秘级
  docKeyword: string;               // 主题词
  docType: string;                  // 公文类型
  docReceivetime: string;           // 收文时间
  docUser: string;                  // 登记人
  docTime: string;                  // 登记时间
  docDept: string;                  // 登记部门
  zbDept: string;                   // 主办科室
  xbDept: string;                   // 协办科室
  flowStatus: number;               // 流程状态：0表示草稿,1表示提交,2表示审核,3表示不通过,4表示通过
  docDuetime: string;               // 办理期限
  accomplishTiming: string;         // 完成时限
  dutyDept: string;                 // 责任科室
  docPeugeot: string;               // 文件标识
  docStatusName: string;            // 文档状态显示名称
  attachment: string;               // 公文附件
  mainDoc: string;                  // 公文正文
  docStatus: number;                // 文档状态
  createTime: string;
  updateTime: string;
  docPrintnum: string;              // 打印份数
  docTotalnum: string;              // 总页数
  docClass: string;                 // 公文分类
  docKeepperiod: string;            // 保管期限
  bakStatus: number;                // 存档状态：1：表示要存档，2表示不要存档
  docCatagory: string;              // 公文分类（所属分类）
  bjStatus: number;                 // 办结状态：1：表示完结，2表示没有完结
  fondsId: string;                  // 件号
  archiveYear: string;              // 归档年度
  docArchiveDirectory: string;      // 文档存档目录
}

// 前端使用的数据模型
export interface ReceiptItem {
  id: string;
  docNo: string;              // 收文编号 -> docNumber
  title: string;              // 公文标题 -> docTitle
  urgency: string;            // 缓急程度 -> docUrgent
  securityLevel?: string;     // 密级 -> docSecurity
  senderUnit: string;         // 来文单位 -> docFromcompany
  senderUnitContact?: string; // 来文单位联系人 -> docFromcompanyContract
  docUnit?: string;           // 文件字号 -> docNo
  docType?: string;           // 文种 -> docType
  receiveDate?: string;       // 收文日期 -> docReceivetime
  registrar?: string;         // 登记人 -> docUser
  registrarDept?: string;     // 登记部门 -> docDept
  registTime?: string;        // 登记时间 -> docTime
  handleDeadline?: string;    // 办理期限 -> docDuetime
  docIdentifier?: string;     // 办阅件标识 -> docPeugeot
  mainDepartment?: string;    // 主办科室 -> zbDept
  assistDepartment?: string;  // 协办科室 -> xbDept
  dutyDept?: string;          // 责任科室 -> dutyDept
  docCategory?: string;       // 公文分类 -> docClass
  docCopies?: string;         // 来文份数 -> docPrintnum
  pageCount?: string;         // 页数 -> docTotalnum
  summary?: string;           // 摘要
  content?: string;           // 正文 -> mainDoc
  attachment?: string;        // 附件 -> attachment
  isArchived?: number;        // 是否存档 -> bakStatus
  retentionPeriod?: string;   // 保管期限 -> docKeepperiod
  archiveDegree?: string;     // 归档年度 -> archiveYear
  category?: string;          // 所属分类 -> docCatagory
  archiveNo?: string;         // 件号 -> fondsId
  archivePath?: string;       // 存档目录 -> docArchiveDirectory
  bjStatus?: number;          // 办结状态
  accomplishTiming?: string;  // 完成时限
  keyword?: string;           // 主题词 -> docKeyword
  sendto?: string;            // 主送 -> docSendto
  
  // 状态字段
  draftTime?: string;         // 起草时间（兼容旧数据）
  flowStatus: number;         // 流程状态：0表示草稿,1表示提交,2表示审核,3表示不通过,4表示通过
  docStatus?: number;         // 文档状态：0：新增(默认)、1：提交、2：部分处理、3：退回、4：作废、5：结束、6：归档
  taskStatus?: string;        // 任务状态（用于展示）
  archived: boolean;          // 是否归档（前端使用）
  createTime: string;
  updateTime: string;
  remark?: string;            // 备注
  
  // 新增字段用于支持不同tab的显示需求
  currentNode?: string;       // 当前节点
  currentHandler?: string;    // 当前办理人
  previousNode?: string;      // 上一节点
  previousHandler?: string;   // 上一办理人
  handleTime?: string;        // 办理时间
  completedTime?: string;     // 办结时间
  completedResult?: string;   // 办结结果
  draftUser?: string;         // 发起人（用于我的发起）
}

// 查询参数
export interface ReceiptQuery {
  keyword?: string;           // 关键字
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  docTitle?: string;          // 公文标题
  docFromcompany?: string;    // 来文单位
  docReceivetimeStart?: string; // 收文开始时间
  docReceivetimeEnd?: string;  // 收文结束时间
  docNo?: string;             // 文字号
  docUrgent?: string;         // 紧急程度
  docSecurity?: string;       // 秘级
  docType?: string;           // 公文类型
  docDept?: string;           // 登记部门ID
  docUser?: string;           // 登记人ID
  docStatus?: number;         // 文档状态
  flowStatus?: number;        // 流程状态
  zbDept?: string;            // 主办科室
  xbDept?: string;            // 协办科室
  dutyDept?: string;          // 责任科室
  isArchived?: number;        // 是否归档
  tenantId?: string;          // 租户ID
  currentUser?: string;       // 用于权限过滤
}

// 创建/更新表单
export interface DocReceiveCrForm {
  id?: string;
  docUrgent?: string;         // 紧急程度
  docSecurity?: string;       // 秘级
  docClass?: string;          // 公文分类
  docNumber?: string;         // 收文编号
  docReceivetime?: string;    // 收文时间
  docUser?: string;           // 登记人
  docFromCompany: string;     // 来文单位（必填）
  dutyDept?: string;          // 责任科室
  docFromCompanyContact?: string; // 来文单位联系人
  docNo?: string;             // 文字号
  docType?: string;           // 公文类型
  docPrintnum?: string;       // 打印份数
  docTitle: string;           // 公文标题（必填）
  remark?: string;            // 备注
  zbDept?: string;            // 主办科室
  xbDept?: string;            // 协办科室
  mainDoc?: string;           // 公文正文
  attachment?: string;        // 公文附件
  docTime?: string;           // 登记时间
  docDuetime?: string;        // 办理期限
  docTotalnum?: string;       // 总页数
  bakStatus?: number;         // 存档状态
  docKeepperiod?: string;     // 保管期限
  docCatagory?: string;       // 公文分类（所属分类）
  bjStatus?: number;          // 办结状态
  accomplishTiming?: string;  // 完成时限
  docDept?: string;           // 登记部门
  fondsId?: string;           // 全宗号
  archiveYear?: string;       // 归档年度
  docArchiveDirectory?: string; // 文档存档目录
}

export interface FlowStep {
  nodeName: string;
  handlerName: string;
  handleTime?: string;
  status: 'completed' | 'processing' | 'error' | 'wait';
  opinion?: string;
}

export interface FlowInfo {
  steps: FlowStep[];
  currentStepIndex: number;
  currentNode: string;
  currentHandler: string;
  startTime: string;
  handleTime?: string;
  opinion?: string;
}

// API接口地址（根据接口文档配置）
enum Api {
  GetReceiptList = '/api/oa/doc/receive/list',
  GetReceiptInfo = '/api/oa/doc/receive',
  CreateReceipt = '/api/oa/doc/receive',
  UpdateReceipt = '/api/oa/doc/receive',
  DeleteReceipt = '/api/oa/doc/receive',
  SubmitReceipt = '/api/oa/doc/receive',
  RevokeReceipt = '/api/oa/doc/receive',
  UpdateFlowStatus = '/api/oa/doc/receive/updateFlowStatus',
  GetFlowInfo = '/api/oa/doc/receive/flow',
  GetDocNum = '/api/oa/doc/receive/getDocNum',
}

// 字段转换函数：后端数据转前端数据
function transformBackendToFrontend(data: DocReceiveListVO): ReceiptItem {
  return {
    id: data.id,
    docNo: data.docNumber,                    // 收文编号
    title: data.docTitle,                     // 公文标题
    urgency: data.docUrgent,                  // 缓急程度
    securityLevel: data.docSecurity,          // 密级
    senderUnit: data.docFromcompany,          // 来文单位
    senderUnitContact: data.docFromcompanyContract, // 来文单位联系人
    docUnit: data.docNo,                      // 文件字号
    docType: data.docType,                    // 文种
    receiveDate: data.docReceivetime,         // 收文时间
    registrar: data.docUser,                  // 登记人
    registrarDept: data.docDept,              // 登记部门
    registTime: data.docTime,                 // 登记时间
    handleDeadline: data.docDuetime,          // 办理期限
    docIdentifier: data.docPeugeot,           // 办阅件标识
    mainDepartment: data.zbDept,              // 主办科室
    assistDepartment: data.xbDept,            // 协办科室
    dutyDept: data.dutyDept,                  // 责任科室
    docCategory: data.docClass,               // 公文分类
    docCopies: data.docPrintnum,              // 来文份数
    pageCount: data.docTotalnum,              // 页数
    content: data.mainDoc,                    // 正文
    attachment: data.attachment,              // 附件
    isArchived: data.bakStatus,               // 是否存档
    retentionPeriod: data.docKeepperiod,      // 保管期限
    archiveDegree: data.archiveYear,          // 归档年度
    category: data.docCatagory,               // 所属分类
    archiveNo: data.fondsId,                  // 件号
    archivePath: data.docArchiveDirectory,    // 存档目录
    bjStatus: data.bjStatus,                  // 办结状态
    accomplishTiming: data.accomplishTiming,  // 完成时限
    keyword: data.docKeyword,                 // 主题词
    sendto: data.docSendto,                   // 主送
    flowStatus: data.flowStatus,              // 流程状态
    docStatus: data.docStatus,                // 文档状态
    taskStatus: data.docStatusName,           // 任务状态（展示）
    archived: data.bakStatus === 1,           // 是否归档（前端布尔值）
    createTime: data.createTime,
    updateTime: data.updateTime,
    draftTime: data.docReceivetime || data.createTime,
  };
}

// 字段转换函数：前端数据转后端数据
function transformFrontendToBackend(data: Partial<ReceiptItem>): DocReceiveCrForm {
  return {
    id: data.id,
    docUrgent: data.urgency,                  // 紧急程度
    docSecurity: data.securityLevel,          // 密级
    docClass: data.docCategory,               // 公文分类
    docNumber: data.docNo,                    // 收文编号
    docReceivetime: data.receiveDate,         // 收文时间
    docUser: data.registrar,                  // 登记人
    docFromCompany: data.senderUnit || '',    // 来文单位（必填）
    dutyDept: data.dutyDept,                  // 责任科室
    docFromCompanyContact: data.senderUnitContact, // 来文单位联系人
    docNo: data.docUnit,                      // 文字号
    docType: data.docType,                    // 公文类型
    docPrintnum: data.docCopies,              // 打印份数
    docTitle: data.title || '',               // 公文标题（必填）
    remark: data.remark,                      // 备注
    zbDept: data.mainDepartment,              // 主办科室
    xbDept: data.assistDepartment,            // 协办科室
    mainDoc: data.content,                    // 公文正文
    attachment: data.attachment,              // 公文附件
    docTime: data.registTime,                 // 登记时间
    docDuetime: data.handleDeadline,          // 办理期限
    docTotalnum: data.pageCount,              // 总页数
    bakStatus: data.isArchived,               // 存档状态
    docKeepperiod: data.retentionPeriod,      // 保管期限
    docCatagory: data.category,               // 公文分类（所属分类）
    bjStatus: data.bjStatus,                  // 办结状态
    accomplishTiming: data.accomplishTiming,  // 完成时限
    docDept: data.registrarDept,              // 登记部门
    fondsId: data.archiveNo,                  // 全宗号
    archiveYear: data.archiveDegree,          // 归档年度
    docArchiveDirectory: data.archivePath,    // 文档存档目录
  };
}

// 导出的API函数（使用真实接口）
export const getReceiptListApi = (params: ReceiptQuery) => {
  return defHttp.get<{ list: DocReceiveListVO[]; pagination: { currentPage: number; pageSize: number; total: number } }>({ 
    url: Api.GetReceiptList, 
    params 
  }).then(res => {
    // 转换后端数据为前端数据
    if (res && res.data && res.data.list) {
      return {
        ...res,
        data: {
          list: res.data.list.map(transformBackendToFrontend),
          total: res.data.pagination.total
        }
      };
    }
    return res;
  });
};

export const getReceiptInfoApi = (id: string) => {
  return defHttp.get<DocReceiveListVO>({ url: `${Api.GetReceiptInfo}/${id}` })
    .then(res => {
      // 转换后端数据为前端数据
      if (res && res.data) {
        return {
          ...res,
          data: transformBackendToFrontend(res.data as any)
        };
      }
      return res;
    });
};

export const createReceiptApi = (data: Partial<ReceiptItem>) => {
  // 转换前端数据为后端数据
  const backendData = transformFrontendToBackend(data);
  return defHttp.post({ url: Api.CreateReceipt, data: backendData });
};

export const updateReceiptApi = (id: string, data: Partial<ReceiptItem>) => {
  // 转换前端数据为后端数据
  const backendData = transformFrontendToBackend(data);
  return defHttp.put({ url: `${Api.UpdateReceipt}/${id}`, data: backendData });
};

export const deleteReceiptApi = (id: string) => {
  return defHttp.delete({ url: `${Api.DeleteReceipt}/${id}` });
};

export const archiveReceiptApi = (ids: string[]) => {
  // TODO: 根据实际接口实现归档功能
  return defHttp.post({ url: Api.UpdateReceipt, data: { ids } });
};

// 提交审批
export const submitReceiptApi = (id: string) => {
  return defHttp.post({ url: `${Api.SubmitReceipt}/${id}/submit` });
};

// 撤回审批
export const revokeReceiptApi = (id: string) => {
  return defHttp.post({ url: `${Api.RevokeReceipt}/${id}/revoke` });
};

// 接收流程状态（流程回调）
export const updateFlowStatusApi = (data: any) => {
  return defHttp.post({ url: Api.UpdateFlowStatus, data });
};

export const getReceiptFlowInfoApi = (id: string) => {
  return defHttp.get<FlowInfo>({ url: `${Api.GetFlowInfo}/${id}` });
};

// 获取收文编号
export const getReceiptDocNumApi = () => {
  return defHttp.get<{ code: number; msg: string }>({ url: Api.GetDocNum });
};

