import { defHttp } from '/@/utils/http/axios';
import type { RedTempRecord, RedTempFormData, SearchFormData } from '/@/views/pub/document/redTemp/types';

// 是否使用Mock数据 (开发阶段使用，后续对接真实API时改为false)
const USE_MOCK = true;

// 模拟数据
const mockRedTempList: RedTempRecord[] = [
  {
    id: '1',
    scope: '行政公文',
    name: '教科头文件',
    content: '<h2>教育科技局文件</h2><p>这是一个教科头文件模板...</p>',
    updater: 'XXX',
    updateTime: '2025-08-10 12:00:00',
    status: '启用',
    createTime: '2025-08-01 10:00:00',
    creator: 'XXX',
    description: '教育科技局专用红头文件模板',
  },
  {
    id: '2',
    scope: '党委公文',
    name: '医院红头文件',
    content: '<h2>医院党委文件</h2><p>这是一个医院红头文件模板...</p>',
    updater: 'XXX',
    updateTime: '2025-08-10 12:00:00',
    status: '启用',
    createTime: '2025-08-01 10:00:00',
    creator: 'XXX',
    description: '医院党委专用红头文件模板',
  },
  {
    id: '3',
    scope: '行政办公',
    name: '行政办公文件',
    content: '<h2>行政办公文件</h2><p>这是一个行政办公文件模板...</p>',
    updater: 'XXX',
    updateTime: '2025-08-10 12:00:00',
    status: '禁用',
    createTime: '2025-08-01 10:00:00',
    creator: 'XXX',
    description: '行政办公专用文件模板',
  },
];

// 模拟延迟
const mockDelay = () => new Promise(resolve => setTimeout(resolve, 300));

// 获取当前时间
const getCurrentTime = () => new Date().toISOString().replace('T', ' ').substring(0, 19);

enum Api {
  RedTempList = '/api/pub/document/redTemp/list',
  RedTempCreate = '/api/pub/document/redTemp/create',
  RedTempUpdate = '/api/pub/document/redTemp/update',
  RedTempDelete = '/api/pub/document/redTemp/delete',
  RedTempToggleStatus = '/api/pub/document/redTemp/toggle-status',
}

// Mock实现的API函数
const mockApiImplementations = {
  async getRedTempList(params: any) {
    await mockDelay();
    
    let filteredList = [...mockRedTempList];
    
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

  async createRedTemp(data: RedTempFormData) {
    await mockDelay();
    
    const newRedTemp: RedTempRecord = {
      id: String(Date.now()),
      ...data,
      updater: 'XXX',
      updateTime: getCurrentTime(),
      createTime: getCurrentTime(),
      creator: 'XXX',
    };
    
    mockRedTempList.unshift(newRedTemp);
    
    return {
      code: 200,
      msg: '创建成功',
      data: newRedTemp
    };
  },

  async updateRedTemp(id: string, data: RedTempFormData) {
    await mockDelay();
    
    const index = mockRedTempList.findIndex(item => item.id === id);
    if (index === -1) {
      return {
        code: 404,
        msg: '红头模板不存在',
        data: null
      };
    }
    
    mockRedTempList[index] = {
      ...mockRedTempList[index],
      ...data,
      updater: 'XXX',
      updateTime: getCurrentTime(),
    };
    
    return {
      code: 200,
      msg: '更新成功',
      data: mockRedTempList[index]
    };
  },

  async deleteRedTemp(id: string) {
    await mockDelay();
    
    const index = mockRedTempList.findIndex(item => item.id === id);
    if (index === -1) {
      return {
        code: 404,
        msg: '红头模板不存在',
        data: null
      };
    }
    
    mockRedTempList.splice(index, 1);
    
    return {
      code: 200,
      msg: '删除成功',
      data: null
    };
  },

  async toggleRedTempStatus(id: string, status: '启用' | '禁用') {
    await mockDelay();
    
    const index = mockRedTempList.findIndex(item => item.id === id);
    if (index === -1) {
      return {
        code: 404,
        msg: '红头模板不存在',
        data: null
      };
    }
    
    mockRedTempList[index].status = status;
    mockRedTempList[index].updater = 'XXX';
    mockRedTempList[index].updateTime = getCurrentTime();
    
    return {
      code: 200,
      msg: `${status}成功`,
      data: mockRedTempList[index]
    };
  }
};

// 导出的API函数，根据USE_MOCK开关选择实现
export const getRedTempListApi = (params: SearchFormData & { page?: number; pageSize?: number }) => {
  if (USE_MOCK) {
    return mockApiImplementations.getRedTempList(params);
  }
  return defHttp.get<{
    list: RedTempRecord[];
    total: number;
  }>({
    url: Api.RedTempList,
    params,
  });
};

export const createRedTempApi = (data: RedTempFormData) => {
  if (USE_MOCK) {
    return mockApiImplementations.createRedTemp(data);
  }
  return defHttp.post<RedTempRecord>({
    url: Api.RedTempCreate,
    data,
  });
};

export const updateRedTempApi = (id: string, data: RedTempFormData) => {
  if (USE_MOCK) {
    return mockApiImplementations.updateRedTemp(id, data);
  }
  return defHttp.put<RedTempRecord>({
    url: `${Api.RedTempUpdate}/${id}`,
    data,
  });
};

export const deleteRedTempApi = (id: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.deleteRedTemp(id);
  }
  return defHttp.delete({
    url: `${Api.RedTempDelete}/${id}`,
  });
};

export const toggleRedTempStatusApi = (id: string, status: '启用' | '禁用') => {
  if (USE_MOCK) {
    return mockApiImplementations.toggleRedTempStatus(id, status);
  }
  return defHttp.patch({
    url: `${Api.RedTempToggleStatus}/${id}`,
    data: { status },
  });
};