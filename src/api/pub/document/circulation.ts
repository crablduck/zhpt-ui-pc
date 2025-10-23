import { defHttp } from '/@/utils/http/axios';
import { 
  mockCirculationList, 
  generateId, 
  getCurrentTime, 
  mockDelay 
} from './circulationMock';

// 是否使用Mock数据 (开发阶段使用，后续对接真实API时改为false)
const USE_MOCK = true;

export interface CirculationItem {
  id: string;
  title: string;
  circulator: string;
  circulationTime: string;
  circulationStatus: '待阅' | '已阅';
  needFeedback: boolean;
  feedbackStatus?: '未反馈' | '已反馈';
  feedbackTime?: string;
  feedbackContent?: string;
  content: string;
  createTime: string;
  updateTime: string;
}

export interface CirculationQuery {
  title?: string;
  circulator?: string;
  circulationTime?: [string, string];
  circulationStatus?: string;
  feedbackStatus?: string;
  needFeedback?: boolean;
  currentPage?: number;
  pageSize?: number;
}

enum Api {
  GetCirculationList = '/api/circulation/list',
  GetCirculationInfo = '/api/circulation/info',
  SubmitFeedback = '/api/circulation/feedback',
  GetCirculationRecords = '/api/circulation/records',
  GetFeedbackRecords = '/api/circulation/feedback-records',
}

// Mock实现的API函数
const mockApiImplementations = {
  async getCirculationList(params: any) {
    await mockDelay();
    
    console.log('API调用参数:', params);
    
    let filteredList = [...mockCirculationList];
    
    // 模拟筛选逻辑
    if (params.title) {
      filteredList = filteredList.filter(item => 
        item.title.toLowerCase().includes(params.title.toLowerCase())
      );
    }
    if (params.circulator) {
      filteredList = filteredList.filter(item => 
        item.circulator.includes(params.circulator)
      );
    }
    if (params.circulationStatus) {
      filteredList = filteredList.filter(item => item.circulationStatus === params.circulationStatus);
    }
    if (params.feedbackStatus) {
      filteredList = filteredList.filter(item => item.feedbackStatus === params.feedbackStatus);
    }
    if (params.needFeedback !== undefined) {
      filteredList = filteredList.filter(item => item.needFeedback === params.needFeedback);
    }
    
    // 处理时间范围筛选
    if (params.circulationTime && Array.isArray(params.circulationTime) && params.circulationTime.length === 2) {
      const [startTime, endTime] = params.circulationTime;
      filteredList = filteredList.filter(item => {
        const itemTime = new Date(item.circulationTime).getTime();
        const start = new Date(startTime).getTime();
        const end = new Date(endTime).getTime();
        return itemTime >= start && itemTime <= end;
      });
    }
    
    // 模拟分页
    const pageSize = params.pageSize || params.size || 10;
    const currentPage = params.currentPage || params.current || params.page || 1;
    const startIndex = (currentPage - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    const paginatedList = filteredList.slice(startIndex, endIndex);
    
    console.log('返回数据:', {
      items: paginatedList,
      total: filteredList.length,
      current: currentPage,
      size: pageSize
    });
    
    // 返回标准格式，与发文管理完全一致
    const response = {
      code: 200,
      msg: 'Success',
      data: {
        list: paginatedList,
        total: filteredList.length
      }
    };
    
    console.log('API最终返回:', response);
    return response;
  },

  async getCirculationInfo(id: string) {
    await mockDelay();
    const item = mockCirculationList.find(item => item.id === id);
    if (!item) {
      return {
        code: 404,
        msg: 'Not Found',
        data: null
      };
    }
    return {
      code: 200,
      msg: 'Success',
      data: item
    };
  },

  async submitFeedback(id: string, content: string) {
    await mockDelay();
    const item = mockCirculationList.find(item => item.id === id);
    if (!item) {
      return {
        code: 404,
        msg: 'Not Found',
        data: null
      };
    }
    
    // 更新反馈信息
    item.feedbackStatus = '已反馈';
    item.feedbackTime = getCurrentTime();
    item.feedbackContent = content;
    item.updateTime = getCurrentTime();
    
    return {
      code: 200,
      msg: '反馈提交成功',
      data: item
    };
  },

  async getCirculationRecords(documentId: string) {
    await mockDelay();
    
    // 根据文档ID查找对应的文档
    const document = mockCirculationList.find(item => item.id === documentId);
    if (!document) {
      return {
        code: 404,
        msg: 'Document Not Found',
        data: null
      };
    }

    // 根据不同文档生成不同的传阅记录数据
    const generateRecordsForDocument = (docId: string) => {
      const baseRecords = [
        { userName: '张三', userId: 'user1' },
        { userName: '李四', userId: 'user2' },
        { userName: '王五', userId: 'user3' },
        { userName: '赵六', userId: 'user4' },
      ];

      return baseRecords.map((user, index) => {
        // 根据文档ID和用户索引决定阅读状态
        const isRead = (docId.charCodeAt(docId.length - 1) + index) % 3 !== 0;
        return {
          id: `${docId}_${user.userId}`,
          userName: user.userName,
          status: isRead ? '已读' as const : '未读' as const,
          readTime: isRead ? `2025/01/${10 + index} ${12 + index}:${30 + index * 10}:${12 + index}` : null,
          userId: user.userId
        };
      });
    };

    const records = generateRecordsForDocument(documentId);

    return {
      code: 200,
      msg: 'Success',
      data: {
        documentId: documentId,
        documentTitle: document.title,
        records: records
      }
    };
  },

  async getFeedbackRecords(documentId: string) {
    await mockDelay();
    
    // 根据文档ID查找对应的文档
    const document = mockCirculationList.find(item => item.id === documentId);
    if (!document) {
      return {
        code: 404,
        msg: 'Document Not Found',
        data: null
      };
    }

    // 根据不同文档生成不同的反馈记录数据
    const generateFeedbackRecordsForDocument = (docId: string) => {
      const baseFeedbacks = [
        { feedbackUser: 'XXX', department: 'XXX', userId: 'user1' },
        { feedbackUser: 'YYY', department: 'YYY', userId: 'user2' },
        { feedbackUser: 'ZZZ', department: 'ZZZ', userId: 'user3' },
      ];

      return baseFeedbacks.map((feedback, index) => {
        // 根据文档ID和用户索引决定完成状态
        const isCompleted = (docId.charCodeAt(docId.length - 1) + index) % 2 === 0;
        return {
          id: `${docId}_feedback_${feedback.userId}`,
          feedbackUser: feedback.feedbackUser,
          department: feedback.department,
          feedbackTime: `2025/10/10 12:00:12`,
          isCompleted: isCompleted,
          completionStatus: isCompleted ? '已经完成' : '基本完成',
          attachments: ['attachment1.pdf', 'attachment2.doc'],
          userId: feedback.userId
        };
      });
    };

    const records = generateFeedbackRecordsForDocument(documentId);

    return {
      code: 200,
      msg: 'Success',
      data: {
        documentId: documentId,
        documentTitle: document.title,
        records: records
      }
    };
  }
};

// 导出的API函数，根据USE_MOCK开关选择实现
export const getCirculationListApi = (params: any) => {
  if (USE_MOCK) {
    return mockApiImplementations.getCirculationList(params);
  }
  return defHttp.get<{ list: CirculationItem[]; total: number }>({ url: Api.GetCirculationList, params });
};

export const getCirculationInfoApi = (id: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.getCirculationInfo(id);
  }
  return defHttp.get<CirculationItem>({ url: Api.GetCirculationInfo, params: { id } });
};

export const submitFeedbackApi = (id: string, content: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.submitFeedback(id, content);
  }
  return defHttp.post({ url: Api.SubmitFeedback, data: { id, content } });
};

export const getCirculationRecordsApi = (documentId: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.getCirculationRecords(documentId);
  }
  return defHttp.get({ url: Api.GetCirculationRecords, params: { documentId } });
};

export const getFeedbackRecordsApi = (documentId: string) => {
  if (USE_MOCK) {
    return mockApiImplementations.getFeedbackRecords(documentId);
  }
  return defHttp.get({ url: Api.GetFeedbackRecords, params: { documentId } });
};
