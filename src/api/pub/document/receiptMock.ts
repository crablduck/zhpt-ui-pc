import { ReceiptItem, FlowInfo, FlowStep } from './receipt';

// 收文管理模拟数据
export const mockReceiptList: ReceiptItem[] = [
  // 收文管理数据 - 已发布的收文
  {
    id: 'receipt001',
    docNo: '0005',
    title: '关于2021年01月25日—2021年01月31日职工健康监测日报告通报情况的通报',
    draftTime: '2025-08-10 12:00:00',
    senderUnit: '厦门市人民政府济光分公室',
    docUnit: '',
    urgency: 'urgent',
    flowStatus: 'completed',
    taskStatus: '已办结',
    archived: true,
    createTime: '2025-08-10 12:00:00',
    updateTime: '2025-08-10 12:00:00',
    content: '<p>根据相关规定，现将职工健康监测日报告通报情况通报如下：</p><p>一、总体情况</p><p>本周共收到健康监测日报告XXX份...</p>',
    attachment: '',
    remark: '请认真落实',
    currentNode: '已完成',
    currentHandler: '系统',
    completedTime: '2025-10-14 18:24:40',
    completedResult: '已归档'
  },
  {
    id: 'receipt002',
    docNo: '0004',
    title: '关于2021年01月25日—2021年01月31日职工健康监测日报告通报情况的通报',
    draftTime: '2025-08-10 12:00:00',
    senderUnit: '厦门市卫生和计划生育委员会',
    docUnit: '闽电[2018]107号',
    urgency: 'important',
    flowStatus: 'processing',
    taskStatus: '在办',
    archived: false,
    createTime: '2025-08-10 12:00:00',
    updateTime: '2025-08-10 12:00:00',
    content: '<p>关于职工健康监测的相关通报内容...</p>',
    attachment: '',
    remark: '',
    currentNode: '阅批办理',
    currentHandler: '李主任',
    previousNode: '登记',
    previousHandler: '张三'
  },
  {
    id: 'receipt003',
    docNo: '0003',
    title: '关于2021年01月25日—2021年01月31日职工健康监测日报告通报情况的通报',
    draftTime: '2025-08-10 12:00:00',
    senderUnit: '福建省人民政府济研部部',
    docUnit: '闽电[2018]107号',
    urgency: 'normal',
    flowStatus: 'completed',
    taskStatus: '已退回',
    archived: false,
    createTime: '2025-08-10 12:00:00',
    updateTime: '2025-08-10 12:00:00',
    content: '<p>决定内容...</p>',
    attachment: '',
    remark: '',
    currentNode: '已退回',
    currentHandler: '张三',
    taskStatus: '已退回',
    handleTime: '2025-10-14 18:24:40'
  },
  {
    id: 'receipt004',
    docNo: '0002',
    title: '院办关于收集整理件相关事宜的通知',
    draftTime: '2025-08-10 12:00:00',
    senderUnit: '厦门市人民政府济光分公室',
    docUnit: '厦府电[2018]44号',
    urgency: 'general',
    flowStatus: 'pending',
    taskStatus: '待办',
    archived: false,
    createTime: '2025-08-10 12:00:00',
    updateTime: '2025-08-10 12:00:00',
    content: '<p>各部门：</p><p>为做好相关事宜的整理工作，现通知如下：</p><p>一、收集范围...</p>',
    attachment: '',
    remark: '',
    currentNode: '登记',
    currentHandler: '王五',
    previousNode: '',
    previousHandler: ''
  },
  {
    id: 'receipt005',
    docNo: '0001',
    title: '院办关于收集整理件相关事宜的通知',
    draftTime: '2025-08-10 12:00:00',
    senderUnit: '厦门市人民政府济光分公室',
    docUnit: '',
    urgency: 'general',
    flowStatus: 'completed',
    taskStatus: '已办结',
    archived: true,
    createTime: '2025-08-10 12:00:00',
    updateTime: '2025-08-10 12:00:00',
    content: '<p>已办结的通知内容...</p>',
    attachment: '',
    remark: '',
    currentNode: '已完成',
    currentHandler: '系统',
    taskStatus: '已办结',
    handleTime: '2025-10-14 18:24:40',
    completedTime: '2025-10-14 18:24:40',
    completedResult: '已归档'
  },

  // 待办列表数据
  {
    id: 'receipt_pending001',
    docNo: '0010',
    title: '关于加强医疗质量管理的通知',
    draftTime: '2025-08-11 09:00:00',
    senderUnit: '省卫健委',
    docUnit: '闽卫[2025]10号',
    urgency: 'urgent',
    flowStatus: 'pending',
    taskStatus: '待办',
    archived: false,
    createTime: '2025-08-11 09:00:00',
    updateTime: '2025-08-11 09:00:00',
    content: '<p>各医疗机构：</p><p>为进一步加强医疗质量管理...</p>',
    attachment: '',
    remark: '',
    currentNode: '登记',
    currentHandler: '张三',
    previousNode: '',
    previousHandler: ''
  },
  {
    id: 'receipt_pending002',
    docNo: '0011',
    title: '关于开展医院感染防控检查的通知',
    draftTime: '2025-08-11 10:00:00',
    senderUnit: '市卫健局',
    docUnit: '厦卫[2025]15号',
    urgency: 'important',
    flowStatus: 'processing',
    taskStatus: '在办',
    archived: false,
    createTime: '2025-08-11 10:00:00',
    updateTime: '2025-08-11 10:00:00',
    content: '<p>关于开展医院感染防控检查...</p>',
    attachment: '',
    remark: '',
    currentNode: '阅批办理',
    currentHandler: '李主任',
    previousNode: '登记',
    previousHandler: '张三'
  },

  // 已办列表数据
  {
    id: 'receipt_completed001',
    docNo: '0020',
    title: '关于规范处方管理的通知',
    draftTime: '2025-08-09 14:00:00',
    senderUnit: '省卫健委',
    docUnit: '闽卫[2025]8号',
    urgency: 'normal',
    flowStatus: 'completed',
    taskStatus: '已办结',
    archived: true,
    createTime: '2025-08-09 14:00:00',
    updateTime: '2025-08-09 15:30:00',
    content: '<p>关于规范处方管理的具体要求...</p>',
    attachment: '',
    remark: '',
    currentNode: '已完成',
    currentHandler: '系统',
    taskStatus: '已办结',
    handleTime: '2025-08-09 15:30:00',
    completedTime: '2025-08-09 15:30:00',
    completedResult: '已办结归档'
  },
  {
    id: 'receipt_completed002',
    docNo: '0021',
    title: '关于医保政策调整的通知',
    draftTime: '2025-08-09 15:00:00',
    senderUnit: '市医保局',
    docUnit: '厦医保[2025]5号',
    urgency: 'important',
    flowStatus: 'completed',
    taskStatus: '已办结',
    archived: false,
    createTime: '2025-08-09 15:00:00',
    updateTime: '2025-08-09 16:00:00',
    content: '<p>关于医保政策调整的相关内容...</p>',
    attachment: '',
    remark: '',
    currentNode: '已完成',
    currentHandler: '系统',
    taskStatus: '已办结',
    handleTime: '2025-08-09 16:00:00',
    completedTime: '2025-08-09 16:00:00',
    completedResult: '已办结'
  },

  // 我的发起数据
  {
    id: 'receipt_mydraft001',
    docNo: '0030',
    title: '关于药品采购流程优化的建议',
    draftTime: '2025-08-10 11:00:00',
    senderUnit: '本院药剂科',
    docUnit: '',
    urgency: 'normal',
    flowStatus: 'pending',
    taskStatus: '待办',
    archived: false,
    createTime: '2025-08-10 11:00:00',
    updateTime: '2025-08-10 11:00:00',
    content: '<p>关于药品采购流程优化的建议内容...</p>',
    attachment: '',
    remark: '',
    currentNode: '登记',
    currentHandler: '李主任',
    draftUser: 'currentUser'
  },
  {
    id: 'receipt_mydraft002',
    docNo: '0031',
    title: '关于设备维护保养的报告',
    draftTime: '2025-08-10 12:00:00',
    senderUnit: '本院设备科',
    docUnit: '',
    urgency: 'general',
    flowStatus: 'processing',
    taskStatus: '在办',
    archived: false,
    createTime: '2025-08-10 12:00:00',
    updateTime: '2025-08-10 12:30:00',
    content: '<p>关于设备维护保养的报告内容...</p>',
    attachment: '',
    remark: '',
    currentNode: '阅批办理',
    currentHandler: '王主任',
    previousNode: '登记',
    previousHandler: '张三',
    draftUser: 'currentUser'
  }
];

// 流程信息模拟数据
export const mockReceiptFlowInfoMap: Record<string, FlowInfo> = {
  'receipt001': {
    steps: [
      {
        nodeName: '登记',
        handlerName: '张三',
        handleTime: '2025-08-10 10:00:00',
        status: 'completed',
        opinion: '登记完成'
      },
      {
        nodeName: '阅批办理',
        handlerName: '李主任',
        handleTime: '2025-08-10 11:00:00',
        status: 'completed',
        opinion: '同意，请继续流转'
      },
      {
        nodeName: '部门办理',
        handlerName: '王科长',
        handleTime: '2025-08-10 12:00:00',
        status: 'completed',
        opinion: '已办理完毕'
      },
      {
        nodeName: '归档',
        handlerName: '赵档案员',
        handleTime: '2025-08-10 14:00:00',
        status: 'completed',
        opinion: '已归档'
      }
    ],
    currentStepIndex: 3,
    currentNode: '已完成',
    currentHandler: '系统',
    startTime: '2025-08-10 10:00:00',
    handleTime: '2025-08-10 14:00:00',
    opinion: '流程已完成'
  },
  'receipt002': {
    steps: [
      {
        nodeName: '登记',
        handlerName: '张三',
        handleTime: '2025-08-10 10:00:00',
        status: 'completed',
        opinion: '登记完成'
      },
      {
        nodeName: '阅批办理',
        handlerName: '李主任',
        status: 'processing',
        opinion: ''
      },
      {
        nodeName: '部门办理',
        handlerName: '王科长',
        status: 'wait',
        opinion: ''
      },
      {
        nodeName: '归档',
        handlerName: '赵档案员',
        status: 'wait',
        opinion: ''
      }
    ],
    currentStepIndex: 1,
    currentNode: '阅批办理',
    currentHandler: '李主任',
    startTime: '2025-08-10 10:00:00',
    opinion: '待处理'
  },
  'receipt003': {
    steps: [
      {
        nodeName: '登记',
        handlerName: '张三',
        handleTime: '2025-08-10 10:00:00',
        status: 'completed',
        opinion: '登记完成'
      },
      {
        nodeName: '阅批办理',
        handlerName: '李主任',
        handleTime: '2025-08-10 11:00:00',
        status: 'error',
        opinion: '内容需要补充，请退回'
      }
    ],
    currentStepIndex: 1,
    currentNode: '已退回',
    currentHandler: '张三',
    startTime: '2025-08-10 10:00:00',
    handleTime: '2025-08-10 11:00:00',
    opinion: '请补充相关材料后重新提交'
  }
};

// 生成随机ID
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// 生成当前时间字符串
export function getCurrentTime(): string {
  return new Date().toLocaleString('zh-CN');
}

// 模拟API延迟
export function mockDelay(ms: number = 500): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

