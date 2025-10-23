import { defHttp } from '/@/utils/http/axios';
import type { FileNumberRecord, FileNumberFormData, SearchFormData } from '/@/views/pub/document/fileNumber/types';

// 是否使用Mock数据 (开发阶段使用，后续对接真实API时改为false)
const USE_MOCK = true;

// 模拟数据
const mockFileNumberList: FileNumberRecord[] = [
  {
    id: '1',
    scope: '行政发文',
    name: '康复医学科',
    department: '信息部',
    serialFormat: '国发 (2025) 01号',
    formatCode: '国发 (2025) 01号',
    updater: 'XXX',
    updateTime: '2025-08-10 12:00:00',
    status: '启用',
    createTime: '2025-08-01 10:00:00',
    creator: 'XXX',
    formatConfig: {
      useYear: true,
      yearDigits: '4',
      serialDigits: '3',
      prefix: '国发',
      middle: '',
      suffix: '号',
    },
  },
  {
    id: '2',
    scope: '党委发文',
    name: '院长办公会议纪要',
    department: '行政部',
    serialFormat: '康复医 (2025) 01号',
    formatCode: '康复医 (2025) 01号',
    updater: 'XXX',
    updateTime: '2025-08-10 12:00:00',
    status: '启用',
    createTime: '2025-08-01 10:00:00',
    creator: 'XXX',
    formatConfig: {
      useYear: true,
      yearDigits: '4',
      serialDigits: '3',
      prefix: '康复医',
      middle: '',
      suffix: '号',
    },
  },
  {
    id: '3',
    scope: '行政办公',
    name: '康复医党',
    department: '财务部',
    serialFormat: '康复医党 (2025) 01号',
    formatCode: '康复医党 (2025) 01号',
    updater: 'XXX',
    updateTime: '2025-08-10 12:00:00',
    status: '禁用',
    createTime: '2025-08-01 10:00:00',
    creator: 'XXX',
    formatConfig: {
      useYear: true,
      yearDigits: '4',
      serialDigits: '3',
      prefix: '康复医党',
      middle: '',
      suffix: '号',
    },
  },
];

// 模拟延迟
const mockDelay = () => new Promise(resolve => setTimeout(resolve, 300));

// 获取当前时间
const getCurrentTime = () => new Date().toISOString().replace('T', ' ').substring(0, 19);

enum Api {
  FileNumberList = '/api/pub/document/fileNumber/list',
  FileNumberCreate = '/api/pub/document/fileNumber/create',
  FileNumberUpdate = '/api/pub/document/fileNumber/update',
  FileNumberDelete = '/api/pub/document/fileNumber/delete',
  FileNumberToggleStatus = '/api/pub/document/fileNumber/toggle-status',
}

// Mock实现的API函数
const mockApiImplementations = {
  async getFileNumberList(params: any) {
    await mockDelay();
    
    let filteredList = [...mockFileNumberList];
    
    // 过滤条件
    if (params.scope) {
      filteredList = filteredList.filter(item => item.scope === params.scope);
    }
    if (params.name) {
      filteredList = filteredList.filter(item => item.name.includes(params.name));
    }
    if (params.updater) {
      filteredList = filteredList.filter(item => item.updater.includes(params.updater));
    }
    if (params.status) {
      filteredList = filteredList.filter(item => item.status === params.status);
    }
    
    // 处理时间范围筛选
    if (params.updateTime && Array.isArray(params.updateTime) && params.updateTime.length === 2) {
      const [startTime, endTime] = params.updateTime;
      filteredList = filteredList.filter(item => {
        const itemTime = new Date(item.updateTime).getTime();
        const start = new Date(startTime).getTime();
        const end = new Date(endTime).getTime();
        return itemTime >= start && itemTime <= end;
      });
    }
    
    // 分页
    const pageSize = params.pageSize || params.size || 10;
    const currentPage = params.currentPage || params.current || params.page || 1;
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

  async createFileNumber(data: FileNumberFormData) {
    await mockDelay();
    
    const newFileNumber: FileNumberRecord = {
      id: String(Date.now()),
      scope: data.scope,
      name: data.name,
      department: data.department,
      serialFormat: data.serialFormat,
      formatCode: data.formatCode,
      status: data.status,
      formatConfig: data.formatConfig,
      updater: 'XXX',
      updateTime: getCurrentTime(),
      createTime: getCurrentTime(),
      creator: 'XXX',
    };
    
    mockFileNumberList.unshift(newFileNumber);
    
    return {
      code: 200,
      msg: '创建成功',
      data: newFileNumber
    };
  },

  async updateFileNumber(id: string, data: FileNumberFormData) {
    await mockDelay();
    
    const index = mockFileNumberList.findIndex(item => item.id === id);
    if (index === -1) {
      return {
        code: 404,
        msg: '文件字设置不存在',
        data: null
      };
    }
    
    mockFileNumberList[index] = {
      ...mockFileNumberList[index],
      scope: data.scope,
      name: data.name,
      department: data.department,
      serialFormat: data.serialFormat,
      formatCode: data.formatCode,
      status: data.status,
      formatConfig: data.formatConfig,
      updater: 'XXX',
      updateTime: getCurrentTime(),
    };
    
    return {
      code: 200,
      msg: '更新成功',
      data: mockFileNumberList[index]
    };
  },

  async deleteFileNumber(id: string) {
    await mockDelay();
    
    const index = mockFileNumberList.findIndex(item => item.id === id);
    if (index === -1) {
      return {
        code: 404,
        msg: '文件字设置不存在',
        data: null
      };
    }
    
    mockFileNumberList.splice(index, 1);
    
    return {
      code: 200,
      msg: '删除成功',
      data: null
    };
  },

  async toggleFileNumberStatus(id: string, status: '启用' | '禁用') {
    await mockDelay();
    
    const index = mockFileNumberList.findIndex(item => item.id === id);
    if (index === -1) {
      return {
        code: 404,
        msg: '文件字设置不存在',
        data: null
      };
    }
    
    mockFileNumberList[index].status = status;
    mockFileNumberList[index].updater = 'XXX';
    mockFileNumberList[index].updateTime = getCurrentTime();
    
    return {
      code: 200,
      msg: `${status}成功`,
      data: mockFileNumberList[index]
    };
  }
};

// 导出的API函数，根据USE_MOCK开关选择实现
export const getFileNumberListApi = (params: SearchFormData & { page?: number; pageSize?: number }) => {
  if (USE_MOCK) {
    return mockApiImplementations.getFileNumberList(params);
  }
  return defHttp.get<{
    list: FileNumberRecord[];
    total: number;
  }>({
    url: Api.FileNumberList,
    params,
  });
};

export const createFileNumberApi = (data: FileNumberFormData) => {
  if (USE_MOCK) {
    return mockApiImplementations.createFileNumber(data);
  }
  return defHttp.post<FileNumberRecord>({
    url: Api.FileNumberCreate,
    data,
  });
};

export const updateFileNumberApi = (id: string, data: FileNumberFormData) => {
  if (USE_MOCK) {
    return mockApiImplementations.updateFileNumber(id, data);
  }
  return defHttp.put<FileNumberRecord>({
    url: `${Api.FileNumberUpdate}/${id}`,
    data,
  });
};

export const deleteFileNumberApi = (id: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.deleteFileNumber(id);
  }
  return defHttp.delete({
    url: `${Api.FileNumberDelete}/${id}`,
  });
};

export const toggleFileNumberStatusApi = (id: string, status: '启用' | '禁用') => {
  if (USE_MOCK) {
    return mockApiImplementations.toggleFileNumberStatus(id, status);
  }
  return defHttp.patch({
    url: `${Api.FileNumberToggleStatus}/${id}`,
    data: { status },
  });
};