import { MockMethod } from 'vite-plugin-mock';
import { resultPageSuccess } from '/@/utils/zhpt/mockUtil';

// 模拟流程模板列表
const flowTemplateList = [
  { id: '1', fullName: '收文流程', enCode: 'receipt' },
  { id: '2', fullName: '发文流程', enCode: 'dispatch' },
  { id: '3', fullName: '请假流程', enCode: 'leave' },
  { id: '4', fullName: '报销流程', enCode: 'reimburse' },
];

// 模拟传阅数据
const circulationList = [
  {
    id: '1',
    flowTitle: '关于2021年01月26日—2021年01月31日职工健康监测日报告漏报情况的通报',
    flowTemplateId: '1',
    flowTemplateName: '收文流程',
    flowId: '752000000000000001', // 流程ID
    taskId: '752000000000001001', // 任务ID
    taskNodeId: '752000000000002001', // 任务节点ID
    initiator: '系统管理员',
    initiatorId: '001',
    circulationOpinion: '请查阅该公文，并反馈',
    needFeedback: 1,
    needFeedbackText: '是',
    createTime: '2021-02-01 10:30:00',
    circulationCount: 5,
    feedbackCount: 3,
  },
  {
    id: '2',
    flowTitle: '关于2021年01月26日—2021年01月31日职工健康监测日报告漏报情况的通报',
    flowTemplateId: '1',
    flowTemplateName: '收文流程',
    flowId: '752000000000000001',
    taskId: '752000000000001002',
    taskNodeId: '752000000000002002',
    initiator: 'XXX、XX',
    initiatorId: '002',
    circulationOpinion: '请查阅该公文，并反馈',
    needFeedback: 1,
    needFeedbackText: '是',
    createTime: '2021-02-01 11:00:00',
    circulationCount: 8,
    feedbackCount: 8,
  },
  {
    id: '3',
    flowTitle: '关于2021年01月26日—2021年01月31日职工健康监测日报告漏报情况的通报',
    flowTemplateId: '2',
    flowTemplateName: '发文流程',
    flowId: '752000000000000002',
    taskId: '752000000000001003',
    taskNodeId: '752000000000002003',
    initiator: 'XXX',
    initiatorId: '003',
    circulationOpinion: '请查阅该公文，并反馈',
    needFeedback: 1,
    needFeedbackText: '是',
    createTime: '2021-02-01 14:20:00',
    circulationCount: 6,
    feedbackCount: 4,
  },
  {
    id: '4',
    flowTitle: '院办关于收发室取件相关事宜的通知',
    flowTemplateId: '2',
    flowTemplateName: '发文流程',
    flowId: '752000000000000002',
    taskId: '752000000000001004',
    taskNodeId: '752000000000002004',
    initiator: 'XXX',
    initiatorId: '004',
    circulationOpinion: '请查阅该公文',
    needFeedback: 0,
    needFeedbackText: '否',
    createTime: '2021-02-02 09:15:00',
    circulationCount: 10,
    feedbackCount: 0,
  },
];

// 模拟传阅记录
const circulationRecords = [
  {
    id: '1',
    userName: '张三',
    departmentName: '办公室',
    readTime: '2021-02-01 11:00:00',
    readStatus: 1,
    readStatusText: '已读',
  },
  {
    id: '2',
    userName: '李四',
    departmentName: '人事部',
    readTime: '2021-02-01 11:30:00',
    readStatus: 1,
    readStatusText: '已读',
  },
  {
    id: '3',
    userName: '王五',
    departmentName: '财务部',
    readTime: null,
    readStatus: 0,
    readStatusText: '未读',
  },
];

// 模拟反馈记录
const feedbackRecords = [
  {
    id: '1',
    userName: '张三',
    departmentName: '办公室',
    feedbackTime: '2021-02-01 11:30:00',
    feedbackOpinion: '已阅，知悉',
  },
  {
    id: '2',
    userName: '李四',
    departmentName: '人事部',
    feedbackTime: '2021-02-01 12:00:00',
    feedbackOpinion: '收到，按要求执行',
  },
];

export default [
  // 传阅管理分页
  {
    url: '/mock/api/oa/circulation/page',
    timeout: 200,
    method: 'get',
    response: ({ query }) => {
      const { currentPage = 1, pageSize = 10, flowTitle, flowTemplateId, circulationOpinion, needFeedback } = query;
      
      let list = [...circulationList];
      
      // 流程标题筛选
      if (flowTitle) {
        list = list.filter(item => item.flowTitle.includes(flowTitle));
      }
      
      // 所属流程筛选
      if (flowTemplateId) {
        list = list.filter(item => item.flowTemplateId === flowTemplateId);
      }
      
      // 传阅意见筛选
      if (circulationOpinion) {
        list = list.filter(item => item.circulationOpinion.includes(circulationOpinion));
      }
      
      // 是否需要反馈筛选
      if (needFeedback !== undefined && needFeedback !== '') {
        list = list.filter(item => item.needFeedback === Number(needFeedback));
      }
      
      const total = list.length;
      const start = (Number(currentPage) - 1) * Number(pageSize);
      const end = start + Number(pageSize);
      const pageList = list.slice(start, end);
      
      return resultPageSuccess(Number(currentPage), Number(pageSize), pageList, total);
    },
  },
  
  // 流程模板列表
  {
    url: '/mock/api/oa/circulation/flowTemplateList',
    timeout: 200,
    method: 'get',
    response: () => {
      return {
        code: 200,
        data: flowTemplateList,
        msg: 'success',
      };
    },
  },
  
  // 传阅详情
  {
    url: '/mock/api/oa/circulation/detail/:id',
    timeout: 200,
    method: 'get',
    response: ({ query }) => {
      const item = circulationList.find(x => x.id === query.id);
      return {
        code: 200,
        data: item || {},
        msg: 'success',
      };
    },
  },
  
  // 传阅记录
  {
    url: '/mock/api/oa/circulation/record/:id',
    timeout: 200,
    method: 'get',
    response: () => {
      return {
        code: 200,
        data: circulationRecords,
        msg: 'success',
      };
    },
  },
  
  // 反馈记录
  {
    url: '/mock/api/oa/circulation/feedback/:id',
    timeout: 200,
    method: 'get',
    response: () => {
      return {
        code: 200,
        data: feedbackRecords,
        msg: 'success',
      };
    },
  },
] as MockMethod[];

