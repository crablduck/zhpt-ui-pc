import { MockMethod } from 'vite-plugin-mock';
import { resultPageSuccess } from '/@/utils/zhpt/mockUtil';

// 模拟流程模板列表
const flowTemplateList = [
  { id: '1', fullName: '收文流程', enCode: 'receipt' },
  { id: '2', fullName: '发文流程', enCode: 'dispatch' },
  { id: '3', fullName: '请假流程', enCode: 'leave' },
  { id: '4', fullName: '报销流程', enCode: 'reimburse' },
];

// 模拟传阅列表数据
const circulationList = [
  {
    id: '1',
    flowTitle: '关于2021年01月26日—2021年01月31日职工健康监测日报告漏报情况的通报',
    flowTemplateId: '1',
    flowTemplateName: '收文流程',
    flowId: '752000000000000001',
    taskId: '752000000000001001',
    taskNodeId: '752000000000002001',
    initiator: '系统管理员',
    initiatorId: '001',
    circulationTime: '2025-08-10 12:00:00',
    circulationOpinion: '请查阅该公文，并反馈',
    needFeedback: 1,
    needFeedbackText: '是',
    readStatus: 0, // 0-未读, 1-已读
    feedbackStatus: 0, // 0-未反馈, 1-已反馈
    feedbackStatusText: '未反馈',
    readTime: null,
    feedbackOpinion: null,
    feedbackTime: null,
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
    circulationTime: '2025-08-10 12:00:00',
    circulationOpinion: '请查阅该公文，并反馈',
    needFeedback: 1,
    needFeedbackText: '是',
    readStatus: 0,
    feedbackStatus: 0,
    feedbackStatusText: '未反馈',
    readTime: null,
    feedbackOpinion: null,
    feedbackTime: null,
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
    circulationTime: '2025-08-10 12:00:00',
    circulationOpinion: '请查阅该公文，并反馈',
    needFeedback: 1,
    needFeedbackText: '是',
    readStatus: 0,
    feedbackStatus: 0,
    feedbackStatusText: '未反馈',
    readTime: null,
    feedbackOpinion: null,
    feedbackTime: null,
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
    circulationTime: '2025-08-10 12:00:00',
    circulationOpinion: '请查阅该公文',
    needFeedback: 0,
    needFeedbackText: '否',
    readStatus: 1,
    feedbackStatus: 0,
    feedbackStatusText: '----',
    readTime: '2025-08-10 14:30:00',
    feedbackOpinion: null,
    feedbackTime: null,
  },
];

export default [
  // 传阅列表(待阅/已阅)
  {
    url: '/mock/api/oa/circulation/list',
    timeout: 200,
    method: 'get',
    response: ({ query }) => {
      const { 
        currentPage = 1, 
        pageSize = 10, 
        flowTitle, 
        flowTemplateId, 
        circulationOpinion, 
        needFeedback,
        feedbackStatus,
        readStatus,
        initiator,
      } = query;
      
      let list = [...circulationList];
      
      // 阅读状态筛选
      if (readStatus !== undefined && readStatus !== '') {
        list = list.filter(item => item.readStatus === Number(readStatus));
      }
      
      // 流程标题筛选
      if (flowTitle) {
        list = list.filter(item => item.flowTitle.includes(flowTitle));
      }
      
      // 所属流程筛选
      if (flowTemplateId) {
        list = list.filter(item => item.flowTemplateId === flowTemplateId);
      }
      
      // 发起传阅人筛选
      if (initiator) {
        list = list.filter(item => item.initiator.includes(initiator));
      }
      
      // 传阅意见筛选
      if (circulationOpinion) {
        list = list.filter(item => item.circulationOpinion.includes(circulationOpinion));
      }
      
      // 是否需要反馈筛选
      if (needFeedback !== undefined && needFeedback !== '') {
        list = list.filter(item => item.needFeedback === Number(needFeedback));
      }
      
      // 反馈状态筛选
      if (feedbackStatus !== undefined && feedbackStatus !== '') {
        list = list.filter(item => item.feedbackStatus === Number(feedbackStatus));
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
  
  // 提交反馈
  {
    url: '/mock/api/oa/circulation/feedback/submit',
    timeout: 200,
    method: 'post',
    response: ({ body }) => {
      const { circulationId, feedbackOpinion } = body;
      
      // 更新对应的传阅记录
      const item = circulationList.find(x => x.id === circulationId);
      if (item) {
        item.feedbackStatus = 1;
        item.feedbackStatusText = '已反馈';
        item.feedbackOpinion = feedbackOpinion;
        item.feedbackTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
      }
      
      return {
        code: 200,
        data: null,
        msg: '反馈成功',
      };
    },
  },
] as MockMethod[];

