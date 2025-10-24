import { defHttp } from '/@/utils/http/axios';
import { 
  mockReceiptList, 
  mockReceiptFlowInfoMap, 
  generateId, 
  getCurrentTime, 
  mockDelay 
} from './receiptMock';

// 是否使用Mock数据 (开发阶段使用，后续对接真实API时改为false)
const USE_MOCK = true;

export interface ReceiptItem {
  id: string;
  docNo: string;              // 收文编号
  title: string;              // 公文标题（来文标题）
  urgency: 'urgent' | 'important' | 'normal' | 'general'; // 缓急程度
  securityLevel?: string;     // 密级
  senderUnit: string;         // 来文单位（院内/院外）
  docUnit?: string;           // 文件字号
  docType?: string;           // 文种
  receiveDate?: string;       // 收文日期
  registrar?: string;         // 登记人
  handleDeadline?: string;    // 办理期限
  docIdentifier?: string;     // 办阅件标识（办件/阅件）
  mainDepartment?: string;    // 主办科室
  assistDepartment?: string[]; // 协办科室
  docCategory?: string;       // 公文类型
  docCopies?: number;         // 来文份数
  pageCount?: number;         // 页数
  summary?: string;           // 摘要
  content?: string;           // 正文（文件上传）
  attachment?: string;        // 附件
  isArchived?: boolean;       // 是否存档
  retentionPeriod?: string;   // 保管期限
  archiveDegree?: string;     // 归档年度
  category?: string;          // 所属分类
  archiveNo?: string;         // 件号
  archivePath?: string;       // 存档目录
  
  // 原有字段
  draftTime?: string;         // 起草时间（兼容旧数据）
  flowStatus: 'pending' | 'processing' | 'completed' | 'returned'; // 流程状态
  taskStatus?: string;        // 任务状态
  archived: boolean;          // 是否归档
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

export interface ReceiptQuery {
  docNo?: string;
  title?: string;
  draftTime?: [string, string];
  senderUnit?: string;
  docUnit?: string;
  urgency?: string;
  flowStatus?: string | string[];
  taskStatus?: string;
  archived?: boolean;
  currentPage?: number;
  pageSize?: number;
  draftUser?: string;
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

enum Api {
  GetReceiptList = '/api/receipt/list',
  GetReceiptInfo = '/api/receipt/info',
  CreateReceipt = '/api/receipt',
  UpdateReceipt = '/api/receipt',
  DeleteReceipt = '/api/receipt',
  ArchiveReceipt = '/api/receipt/archive',
  GetFlowInfo = '/api/receipt/flow',
}

// Mock实现的API函数
const mockApiImplementations = {
  async getReceiptList(params: ReceiptQuery) {
    await mockDelay();
    
    let filteredList = [...mockReceiptList];
    
    // 模拟筛选逻辑
    if (params.title) {
      filteredList = filteredList.filter(item => 
        item.title.toLowerCase().includes(params.title!.toLowerCase())
      );
    }
    if (params.docNo) {
      filteredList = filteredList.filter(item => 
        item.docNo.includes(params.docNo!)
      );
    }
    if (params.senderUnit) {
      filteredList = filteredList.filter(item => 
        item.senderUnit.includes(params.senderUnit!)
      );
    }
    if (params.docUnit) {
      filteredList = filteredList.filter(item => 
        item.docUnit?.includes(params.docUnit!) || false
      );
    }
    if (params.urgency) {
      filteredList = filteredList.filter(item => item.urgency === params.urgency);
    }
    if (params.flowStatus) {
      if (Array.isArray(params.flowStatus)) {
        filteredList = filteredList.filter(item => params.flowStatus!.includes(item.flowStatus));
      } else {
        filteredList = filteredList.filter(item => item.flowStatus === params.flowStatus);
      }
    }
    if (params.taskStatus) {
      filteredList = filteredList.filter(item => item.taskStatus === params.taskStatus);
    }
    if (params.archived !== undefined) {
      filteredList = filteredList.filter(item => item.archived === params.archived);
    }
    
    // 根据tab类型进行特殊筛选
    const searchInfo = (params as any).searchInfo;
    if (searchInfo) {
      // 收文管理：默认显示所有
      if (searchInfo.tabType === 'published') {
        // 可以根据需要添加特殊筛选
      }
      
      // 待办列表：显示待处理的收文
      if (Array.isArray(searchInfo.flowStatus) && 
          searchInfo.flowStatus.includes('pending') && 
          searchInfo.flowStatus.includes('processing')) {
        filteredList = filteredList.filter(item => 
          item.flowStatus === 'pending' || item.flowStatus === 'processing'
        );
      }
      
      // 已办列表：显示已处理完成的收文
      if (searchInfo.tabType === 'completed') {
        filteredList = filteredList.filter(item => 
          item.flowStatus === 'completed' || item.flowStatus === 'returned'
        );
      }
      
      // 我的发起：显示当前用户发起的收文
      if (searchInfo.draftUser) {
        filteredList = filteredList.filter(item => 
          item.draftUser === 'currentUser' // 模拟当前用户
        );
      }
    }
    
    // 模拟分页
    const pageSize = params.pageSize || 20;
    const currentPage = params.currentPage || 1;
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedList = filteredList.slice(startIndex, endIndex);
    
    return {
      code: 200,
      msg: 'Success',
      data: {
        list: paginatedList,
        total: filteredList.length
      }
    };
  },

  async getReceiptInfo(id: string) {
    await mockDelay();
    const item = mockReceiptList.find(item => item.id === id);
    if (!item) {
      return {
        code: 404,
        msg: '收文不存在',
        data: null
      };
    }
    return {
      code: 200,
      msg: 'Success',
      data: item
    };
  },

  async createReceipt(data: Partial<ReceiptItem>) {
    await mockDelay();
    const newItem: ReceiptItem = {
      id: generateId(),
      docNo: data.docNo || '',
      title: data.title || '',
      draftTime: data.draftTime || getCurrentTime(),
      senderUnit: data.senderUnit || '',
      docUnit: data.docUnit || '',
      urgency: data.urgency || 'general',
      flowStatus: 'pending',
      taskStatus: '待办',
      archived: false,
      content: data.content || '',
      attachment: data.attachment || '',
      remark: data.remark || '',
      currentNode: '登记',
      currentHandler: '',
      createTime: getCurrentTime(),
      updateTime: getCurrentTime()
    };
    
    // 添加到mock数据中
    mockReceiptList.unshift(newItem);
    
    return {
      code: 200,
      msg: '创建成功',
      data: newItem
    };
  },

  async updateReceipt(id: string, data: Partial<ReceiptItem>) {
    await mockDelay();
    const index = mockReceiptList.findIndex(item => item.id === id);
    if (index === -1) {
      return {
        code: 404,
        msg: '收文不存在',
        data: null
      };
    }
    
    const updatedItem = {
      ...mockReceiptList[index],
      ...data,
      updateTime: getCurrentTime()
    };
    
    mockReceiptList[index] = updatedItem;
    
    return {
      code: 200,
      msg: '更新成功',
      data: updatedItem
    };
  },

  async deleteReceipt(id: string) {
    await mockDelay();
    const index = mockReceiptList.findIndex(item => item.id === id);
    if (index === -1) {
      return {
        code: 404,
        msg: '收文不存在',
        data: null
      };
    }
    
    mockReceiptList.splice(index, 1);
    
    return {
      code: 200,
      msg: '删除成功',
      data: null
    };
  },

  async archiveReceipt(ids: string[]) {
    await mockDelay();
    let archivedCount = 0;
    
    ids.forEach(id => {
      const index = mockReceiptList.findIndex(item => item.id === id);
      if (index !== -1) {
        mockReceiptList[index].archived = true;
        mockReceiptList[index].updateTime = getCurrentTime();
        archivedCount++;
      }
    });
    
    return {
      code: 200,
      msg: `成功归档${archivedCount}条记录`,
      data: null
    };
  },

  async getReceiptFlowInfo(id: string) {
    await mockDelay();
    const flowInfo = mockReceiptFlowInfoMap[id];
    if (!flowInfo) {
      return {
        code: 404,
        msg: '流程信息不存在',
        data: null
      };
    }
    
    return {
      code: 200,
      msg: 'Success',
      data: flowInfo
    };
  }
};

// 导出的API函数，根据USE_MOCK开关选择实现
export const getReceiptListApi = (params: ReceiptQuery) => {
  if (USE_MOCK) {
    return mockApiImplementations.getReceiptList(params);
  }
  return defHttp.get<{ list: ReceiptItem[]; total: number }>({ url: Api.GetReceiptList, params });
};

export const getReceiptInfoApi = (id: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.getReceiptInfo(id);
  }
  return defHttp.get<ReceiptItem>({ url: `${Api.GetReceiptInfo}/${id}` });
};

export const createReceiptApi = (data: Partial<ReceiptItem>) => {
  if (USE_MOCK) {
    return mockApiImplementations.createReceipt(data);
  }
  return defHttp.post<ReceiptItem>({ url: Api.CreateReceipt, data });
};

export const updateReceiptApi = (id: string, data: Partial<ReceiptItem>) => {
  if (USE_MOCK) {
    return mockApiImplementations.updateReceipt(id, data);
  }
  return defHttp.put<ReceiptItem>({ url: `${Api.UpdateReceipt}/${id}`, data });
};

export const deleteReceiptApi = (id: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.deleteReceipt(id);
  }
  return defHttp.delete({ url: `${Api.DeleteReceipt}/${id}` });
};

export const archiveReceiptApi = (ids: string[]) => {
  if (USE_MOCK) {
    return mockApiImplementations.archiveReceipt(ids);
  }
  return defHttp.post({ url: Api.ArchiveReceipt, data: { ids } });
};

export const getReceiptFlowInfoApi = (id: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.getReceiptFlowInfo(id);
  }
  return defHttp.get<FlowInfo>({ url: `${Api.GetFlowInfo}/${id}` });
};

