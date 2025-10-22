import { defHttp } from '/@/utils/http/axios';
import { 
  mockDispatchList, 
  mockFlowInfoMap, 
  generateId, 
  getCurrentTime, 
  mockDelay 
} from './dispatchMock';

// 是否使用Mock数据 (开发阶段使用，后续对接真实API时改为false)
const USE_MOCK = true;

export interface DispatchItem {
  id: string;
  title: string;
  urgency: 'urgent' | 'important' | 'normal' | 'general';
  draftDept: string;
  draftUser: string;
  docNo?: string;
  docType: 'notice' | 'bulletin' | 'decision' | 'announcement' | 'circular' | 'opinion' | 'letter' | 'minutes';
  content: string;
  attachment?: string;
  remark?: string;
  status: 'draft' | 'published' | 'reviewing' | 'rejected';
  flowStatus: 'pending' | 'processing' | 'completed' | 'returned';
  flowNode?: string;
  archived: boolean;
  draftTime: string;
  createTime: string;
  updateTime: string;
}

export interface DispatchQuery {
  title?: string;
  draftTime?: [string, string];
  docNo?: string;
  draftDept?: string;
  draftUser?: string;
  urgency?: string;
  status?: string;
  flowStatus?: string;
  archived?: boolean;
  currentPage?: number;
  pageSize?: number;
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
  GetDispatchList = '/api/dispatch/list',
  GetDispatchInfo = '/api/dispatch/info',
  CreateDispatch = '/api/dispatch',
  UpdateDispatch = '/api/dispatch',
  DeleteDispatch = '/api/dispatch',
  ArchiveDispatch = '/api/dispatch/archive',
  GetFlowInfo = '/api/dispatch/flow',
}

// Mock实现的API函数
const mockApiImplementations = {
  async getDispatchList(params: DispatchQuery) {
    await mockDelay();
    
    let filteredList = [...mockDispatchList];
    
    // 模拟筛选逻辑
    if (params.title) {
      filteredList = filteredList.filter(item => 
        item.title.toLowerCase().includes(params.title!.toLowerCase())
      );
    }
    if (params.urgency) {
      filteredList = filteredList.filter(item => item.urgency === params.urgency);
    }
    if (params.status) {
      filteredList = filteredList.filter(item => item.status === params.status);
    }
    if (params.flowStatus) {
      filteredList = filteredList.filter(item => item.flowStatus === params.flowStatus);
    }
    if (params.archived !== undefined) {
      filteredList = filteredList.filter(item => item.archived === params.archived);
    }
    if (params.draftDept) {
      filteredList = filteredList.filter(item => 
        item.draftDept.includes(params.draftDept!)
      );
    }
    if (params.draftUser) {
      filteredList = filteredList.filter(item => 
        item.draftUser.includes(params.draftUser!)
      );
    }
    if (params.docNo) {
      filteredList = filteredList.filter(item => 
        item.docNo?.includes(params.docNo!) || false
      );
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

  async getDispatchInfo(id: string) {
    await mockDelay();
    const item = mockDispatchList.find(item => item.id === id);
    if (!item) {
      return {
        code: 404,
        msg: '公文不存在',
        data: null
      };
    }
    return {
      code: 200,
      msg: 'Success',
      data: item
    };
  },

  async createDispatch(data: Partial<DispatchItem>) {
    await mockDelay();
    const newItem: DispatchItem = {
      id: generateId(),
      title: data.title || '',
      urgency: data.urgency || 'general',
      draftDept: data.draftDept || '',
      draftUser: data.draftUser || '',
      docNo: data.docNo || '',
      docType: data.docType || 'notice',
      content: data.content || '',
      attachment: data.attachment || '',
      remark: data.remark || '',
      status: 'draft',
      flowStatus: 'pending',
      flowNode: '起草',
      archived: false,
      draftTime: getCurrentTime(),
      createTime: getCurrentTime(),
      updateTime: getCurrentTime()
    };
    
    // 添加到mock数据中
    mockDispatchList.unshift(newItem);
    
    return {
      code: 200,
      msg: '创建成功',
      data: newItem
    };
  },

  async updateDispatch(id: string, data: Partial<DispatchItem>) {
    await mockDelay();
    const index = mockDispatchList.findIndex(item => item.id === id);
    if (index === -1) {
      return {
        code: 404,
        msg: '公文不存在',
        data: null
      };
    }
    
    const updatedItem = {
      ...mockDispatchList[index],
      ...data,
      updateTime: getCurrentTime()
    };
    
    mockDispatchList[index] = updatedItem;
    
    return {
      code: 200,
      msg: '更新成功',
      data: updatedItem
    };
  },

  async deleteDispatch(id: string) {
    await mockDelay();
    const index = mockDispatchList.findIndex(item => item.id === id);
    if (index === -1) {
      return {
        code: 404,
        msg: '公文不存在',
        data: null
      };
    }
    
    mockDispatchList.splice(index, 1);
    
    return {
      code: 200,
      msg: '删除成功',
      data: null
    };
  },

  async archiveDispatch(ids: string[]) {
    await mockDelay();
    let archivedCount = 0;
    
    ids.forEach(id => {
      const index = mockDispatchList.findIndex(item => item.id === id);
      if (index !== -1) {
        mockDispatchList[index].archived = true;
        mockDispatchList[index].updateTime = getCurrentTime();
        archivedCount++;
      }
    });
    
    return {
      code: 200,
      msg: `成功归档${archivedCount}条记录`,
      data: null
    };
  },

  async getDispatchFlowInfo(id: string) {
    await mockDelay();
    const flowInfo = mockFlowInfoMap[id];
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
export const getDispatchListApi = (params: DispatchQuery) => {
  if (USE_MOCK) {
    return mockApiImplementations.getDispatchList(params);
  }
  return defHttp.get<{ list: DispatchItem[]; total: number }>({ url: Api.GetDispatchList, params });
};

export const getDispatchInfoApi = (id: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.getDispatchInfo(id);
  }
  return defHttp.get<DispatchItem>({ url: `${Api.GetDispatchInfo}/${id}` });
};

export const createDispatchApi = (data: Partial<DispatchItem>) => {
  if (USE_MOCK) {
    return mockApiImplementations.createDispatch(data);
  }
  return defHttp.post<DispatchItem>({ url: Api.CreateDispatch, data });
};

export const updateDispatchApi = (id: string, data: Partial<DispatchItem>) => {
  if (USE_MOCK) {
    return mockApiImplementations.updateDispatch(id, data);
  }
  return defHttp.put<DispatchItem>({ url: `${Api.UpdateDispatch}/${id}`, data });
};

export const deleteDispatchApi = (id: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.deleteDispatch(id);
  }
  return defHttp.delete({ url: `${Api.DeleteDispatch}/${id}` });
};

export const archiveDispatchApi = (ids: string[]) => {
  if (USE_MOCK) {
    return mockApiImplementations.archiveDispatch(ids);
  }
  return defHttp.post({ url: Api.ArchiveDispatch, data: { ids } });
};

export const getDispatchFlowInfoApi = (id: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.getDispatchFlowInfo(id);
  }
  return defHttp.get<FlowInfo>({ url: `${Api.GetFlowInfo}/${id}` });
};