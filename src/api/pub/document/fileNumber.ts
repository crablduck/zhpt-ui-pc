import { defHttp } from '/@/utils/http/axios';
import type { FileNumberRecord, FileNumberFormData, SearchFormData } from '/@/views/pub/document/fileNumber/types';

// 是否使用Mock数据 (开发阶段使用，后续对接真实API时改为false)
const USE_MOCK = false;

// 模拟数据
const mockFileNumberList: FileNumberRecord[] = [
  {
    id: '1',
    keyName: '康复医学科',
    docClassType: '1', // 行政
    status: 1, // 启用
    userYear: '1', // 使用年度
    flowSeq: '1', // 流水号起始值
    flowSeqDigit: '3', // 流水号位数
    flowFormat: '{keyName}{year}{seq}号', // 流水号格式
    maxYear: '2025', // 当前最高年度
    maxSeq: '001', // 当前最大流水号
    deptId: 'info_dept', // 科室ID
    deptName: '信息部', // 科室名称
    agencyUnit: '康复医院', // 机关单位
    keySort: '1', // 排序序号
    meetingSummary: '0', // 是否会议纪要
    creatorUserId: 'user001', // 创建人ID
    creatorTime: '2025-08-01 10:00:00', // 创建时间
    lastModifyUserId: 'user001', // 最后修改人ID
    lastModifyTime: '2025-08-10 12:00:00', // 最后修改时间
  },
  {
    id: '2',
    keyName: '院长办公会议纪要',
    docClassType: '2', // 党委
    status: 1, // 启用
    userYear: '1', // 使用年度
    flowSeq: '1', // 流水号起始值
    flowSeqDigit: '3', // 流水号位数
    flowFormat: '{keyName}{year}{seq}号', // 流水号格式
    maxYear: '2025', // 当前最高年度
    maxSeq: '001', // 当前最大流水号
    deptId: 'admin_dept', // 科室ID
    deptName: '行政部', // 科室名称
    agencyUnit: '康复医院', // 机关单位
    keySort: '2', // 排序序号
    meetingSummary: '1', // 是否会议纪要
    creatorUserId: 'user002', // 创建人ID
    creatorTime: '2025-08-01 10:00:00', // 创建时间
    lastModifyUserId: 'user002', // 最后修改人ID
    lastModifyTime: '2025-08-10 12:00:00', // 最后修改时间
  },
  {
    id: '3',
    keyName: '康复医党',
    docClassType: '3', // 纪委
    status: 0, // 禁用
    userYear: '1', // 使用年度
    flowSeq: '1', // 流水号起始值
    flowSeqDigit: '3', // 流水号位数
    flowFormat: '{keyName}{year}{seq}号', // 流水号格式
    maxYear: '2025', // 当前最高年度
    maxSeq: '001', // 当前最大流水号
    deptId: 'finance_dept', // 科室ID
    deptName: '财务部', // 科室名称
    agencyUnit: '康复医院', // 机关单位
    keySort: '3', // 排序序号
    meetingSummary: '0', // 是否会议纪要
    creatorUserId: 'user003', // 创建人ID
    creatorTime: '2025-08-01 10:00:00', // 创建时间
    lastModifyUserId: 'user003', // 最后修改人ID
    lastModifyTime: '2025-08-10 12:00:00', // 最后修改时间
  },
];

// 模拟延迟
const mockDelay = () => new Promise(resolve => setTimeout(resolve, 300));

// 获取当前时间
const getCurrentTime = () => new Date().toISOString().replace('T', ' ').substring(0, 19);

enum Api {
  FileNumberList = '/api/oa/doc/key/list',
  FileNumberListAll = '/api/oa/doc/key/docKeyList',
  FileNumberCreate = '/api/oa/doc/key',
  FileNumberDetail = '/api/oa/doc/key',
  FileNumberUpdate = '/api/oa/doc/key',
  FileNumberDelete = '/api/oa/doc/key',
}

// Mock实现的API函数
const mockApiImplementations = {
  async getFileNumberList(params: any) {
    await mockDelay();
    
    let filteredList = [...mockFileNumberList];
    
    // 过滤条件
    if (params.keyword) {
      filteredList = filteredList.filter(item => 
        item.keyName.includes(params.keyword) || 
        item.deptName.includes(params.keyword)
      );
    }
    if (params.docClassType) {
      filteredList = filteredList.filter(item => item.docClassType === params.docClassType);
    }
    if (params.keyName) {
      filteredList = filteredList.filter(item => item.keyName.includes(params.keyName));
    }
    if (params.status !== undefined && params.status !== null) {
      filteredList = filteredList.filter(item => item.status === params.status);
    }
    
    // 处理时间范围筛选
    if (params.startTime && params.endTime) {
      filteredList = filteredList.filter(item => {
        const itemTime = new Date(item.creatorTime).getTime();
        const start = new Date(params.startTime).getTime();
        const end = new Date(params.endTime).getTime();
        return itemTime >= start && itemTime <= end;
      });
    }
    
    // 分页
    const pageSize = params.pageSize || 10;
    const currentPage = params.currentPage || 1;
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedList = filteredList.slice(startIndex, endIndex);
    
    return {
      code: 200,
      msg: 'Success',
      data: {
        list: paginatedList,
        pagination: {
          currentPage,
          pageSize,
          total: filteredList.length
        }
      }
    };
  },

  async createFileNumber(data: FileNumberFormData) {
    await mockDelay();
    
    const newFileNumber: FileNumberRecord = {
      id: String(Date.now()),
      keyName: data.keyName,
      docClassType: data.docClassType,
      status: data.status,
      userYear: data.userYear,
      flowSeq: data.flowSeq,
      flowSeqDigit: data.flowSeqDigit,
      flowFormat: data.flowFormat,
      maxYear: data.maxYear || '',
      maxSeq: data.maxSeq || '',
      deptId: data.deptId,
      deptName: data.deptName || '',
      agencyUnit: data.agencyUnit || '',
      keySort: data.keySort || '',
      meetingSummary: data.meetingSummary || '0',
      creatorUserId: 'current_user',
      creatorTime: getCurrentTime(),
      lastModifyUserId: 'current_user',
      lastModifyTime: getCurrentTime(),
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
      keyName: data.keyName,
      docClassType: data.docClassType,
      status: data.status,
      userYear: data.userYear,
      flowSeq: data.flowSeq,
      flowSeqDigit: data.flowSeqDigit,
      flowFormat: data.flowFormat,
      maxYear: data.maxYear || mockFileNumberList[index].maxYear,
      maxSeq: data.maxSeq || mockFileNumberList[index].maxSeq,
      deptId: data.deptId,
      deptName: data.deptName || mockFileNumberList[index].deptName,
      agencyUnit: data.agencyUnit || mockFileNumberList[index].agencyUnit,
      keySort: data.keySort || mockFileNumberList[index].keySort,
      meetingSummary: data.meetingSummary || mockFileNumberList[index].meetingSummary,
      lastModifyUserId: 'current_user',
      lastModifyTime: getCurrentTime(),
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

  async getFileNumberDetail(id: string) {
    await mockDelay();
    
    const item = mockFileNumberList.find(item => item.id === id);
    if (!item) {
      return {
        code: 404,
        msg: '文件字设置不存在',
        data: null
      };
    }
    
    return {
      code: 200,
      msg: 'Success',
      data: item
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
    
    mockFileNumberList[index].status = status === '启用' ? 1 : 0;
    mockFileNumberList[index].lastModifyUserId = 'current_user';
    mockFileNumberList[index].lastModifyTime = getCurrentTime();
    
    return {
      code: 200,
      msg: `${status}成功`,
      data: mockFileNumberList[index]
    };
  }
};

// 导出的API函数，根据USE_MOCK开关选择实现
export const getFileNumberListApi = (params: SearchFormData & { 
  currentPage?: number; 
  pageSize?: number;
  keyword?: string;
  sort?: string;
  sidx?: string;
}) => {
  if (USE_MOCK) {
    return mockApiImplementations.getFileNumberList(params);
  }
  return defHttp.get<{
    list: FileNumberRecord[];
    pagination: {
      currentPage: number;
      pageSize: number;
      total: number;
    };
  }>({
    url: Api.FileNumberList,
    params,
  });
};

export const getFileNumberListAllApi = () => {
  if (USE_MOCK) {
    return mockApiImplementations.getFileNumberList({});
  }
  return defHttp.get<FileNumberRecord[]>({
    url: Api.FileNumberListAll,
  });
};

export const getFileNumberDetailApi = (id: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.getFileNumberDetail(id);
  }
  return defHttp.get<FileNumberRecord>({
    url: `${Api.FileNumberDetail}/${id}`,
  });
};

export const createFileNumberApi = (data: FileNumberFormData) => {
  if (USE_MOCK) {
    return mockApiImplementations.createFileNumber(data);
  }
  return defHttp.post({
    url: Api.FileNumberCreate,
    data,
  });
};

export const updateFileNumberApi = (id: string, data: FileNumberFormData) => {
  if (USE_MOCK) {
    return mockApiImplementations.updateFileNumber(id, data);
  }
  return defHttp.put({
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

export const toggleFileNumberStatusApi = (id: string, status: number) => {
  if (USE_MOCK) {
    return mockApiImplementations.toggleFileNumberStatus(id, status === 1 ? '启用' : '禁用');
  }
  return defHttp.put({
    url: `${Api.FileNumberUpdate}/${id}`,
    data: { status },
  });
};