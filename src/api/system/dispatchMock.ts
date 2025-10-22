import { DispatchItem, FlowInfo, FlowStep } from './dispatch';

// 发文管理模拟数据
export const mockDispatchList: DispatchItem[] = [
  {
    id: '99020bbceed043da850202a441056698',
    title: '关于2024年01月25日—2024年01月31日职工健康监测日报告通报情况的通报',
    urgency: 'urgent',
    draftDept: '院办公室',
    draftUser: 'XXX',
    docNo: '(2025) 3号',
    docType: 'notice',
    content: '<p>根据医院相关规定，现将2024年01月25日—2024年01月31日职工健康监测日报告通报情况通报如下：</p><p>一、总体情况</p><p>本周共收到健康监测日报告XXX份，其中...</p>',
    attachment: '[{"name":"健康监测报告.pdf","url":"/api/file/download/xxx"}]',
    remark: '请各部门认真落实',
    status: 'published',
    flowStatus: 'completed',
    flowNode: '——',
    archived: false,
    draftTime: '2025-08-10 12:00:00',
    createTime: '2025-08-10 12:00:00',
    updateTime: '2025-08-10 12:00:00'
  },
  {
    id: '88020bbceed043da850202a441056699',
    title: '关于2024年01月25日—2024年01月31日职工健康监测日报告通报情况的通报',
    urgency: 'important',
    draftDept: '科研处',
    draftUser: 'XXX',
    docNo: '厦康医 (2025) 16号',
    docType: 'bulletin',
    content: '<p>关于职工健康监测的相关通报内容...</p>',
    attachment: '',
    remark: '',
    status: 'published',
    flowStatus: 'processing',
    flowNode: '院办主任审核',
    archived: false,
    draftTime: '2025-08-10 12:00:00',
    createTime: '2025-08-10 12:00:00',
    updateTime: '2025-08-10 12:00:00'
  },
  {
    id: '77020bbceed043da850202a441056700',
    title: '关于2024年01月25日—2024年01月31日职工健康监测日报告通报情况的通报',
    urgency: 'normal',
    draftDept: '科研处',
    draftUser: 'XXX',
    docNo: '(2025) 2号',
    docType: 'decision',
    content: '<p>决定内容...</p>',
    attachment: '',
    remark: '',
    status: 'published',
    flowStatus: 'returned',
    flowNode: '——',
    archived: false,
    draftTime: '2025-08-10 12:00:00',
    createTime: '2025-08-10 12:00:00',
    updateTime: '2025-08-10 12:00:00'
  },
  {
    id: '66020bbceed043da850202a441056701',
    title: '院办关于收集整理件相关事宜的通知',
    urgency: 'general',
    draftDept: '院办公室',
    draftUser: 'XXX',
    docNo: '(2025) 14号',
    docType: 'notice',
    content: '<p>各部门：</p><p>为做好相关事宜的整理工作，现通知如下：</p><p>一、收集范围...</p>',
    attachment: '',
    remark: '',
    status: 'published',
    flowStatus: 'completed',
    flowNode: '——',
    archived: true,
    draftTime: '2025-08-10 12:00:00',
    createTime: '2025-08-10 12:00:00',
    updateTime: '2025-08-10 12:00:00'
  },
  {
    id: '55020bbceed043da850202a441056702',
    title: '院办关于收集整理件相关事宜的通知',
    urgency: 'general',
    draftDept: '院办公室',
    draftUser: 'XXX',
    docNo: '(2025) 14号',
    docType: 'notice',
    content: '<p>通知内容草稿...</p>',
    attachment: '',
    remark: '',
    status: 'draft',
    flowStatus: 'pending',
    flowNode: '——',
    archived: false,
    draftTime: '2025-08-10 12:00:00',
    createTime: '2025-08-10 12:00:00',
    updateTime: '2025-08-10 12:00:00'
  }
];

// 流程信息模拟数据
export const mockFlowInfoMap: Record<string, FlowInfo> = {
  '99020bbceed043da850202a441056698': {
    steps: [
      {
        nodeName: '起草',
        handlerName: '张三',
        handleTime: '2025-08-10 10:00:00',
        status: 'completed',
        opinion: '起草完成'
      },
      {
        nodeName: '科室主任审核',
        handlerName: '李四',
        handleTime: '2025-08-10 11:00:00',
        status: 'completed',
        opinion: '同意，请继续流转'
      },
      {
        nodeName: '院办主任审核',
        handlerName: '王五',
        handleTime: '2025-08-10 12:00:00',
        status: 'completed',
        opinion: '审核通过，可以发布'
      },
      {
        nodeName: '院长审批',
        handlerName: '赵六',
        handleTime: '2025-08-10 14:00:00',
        status: 'completed',
        opinion: '批准发布'
      }
    ],
    currentStepIndex: 3,
    currentNode: '已完成',
    currentHandler: '系统',
    startTime: '2025-08-10 10:00:00',
    handleTime: '2025-08-10 14:00:00',
    opinion: '流程已完成'
  },
  '88020bbceed043da850202a441056699': {
    steps: [
      {
        nodeName: '起草',
        handlerName: '张三',
        handleTime: '2025-08-10 10:00:00',
        status: 'completed',
        opinion: '起草完成'
      },
      {
        nodeName: '科室主任审核',
        handlerName: '李四',
        handleTime: '2025-08-10 11:00:00',
        status: 'completed',
        opinion: '同意，请继续流转'
      },
      {
        nodeName: '院办主任审核',
        handlerName: '王五',
        status: 'processing',
        opinion: ''
      },
      {
        nodeName: '院长审批',
        handlerName: '赵六',
        status: 'wait',
        opinion: ''
      }
    ],
    currentStepIndex: 2,
    currentNode: '院办主任审核',
    currentHandler: '王五',
    startTime: '2025-08-10 10:00:00',
    opinion: '待审核'
  },
  '77020bbceed043da850202a441056700': {
    steps: [
      {
        nodeName: '起草',
        handlerName: '张三',
        handleTime: '2025-08-10 10:00:00',
        status: 'completed',
        opinion: '起草完成'
      },
      {
        nodeName: '科室主任审核',
        handlerName: '李四',
        handleTime: '2025-08-10 11:00:00',
        status: 'completed',
        opinion: '内容需要修改，请重新起草'
      }
    ],
    currentStepIndex: 1,
    currentNode: '已退回',
    currentHandler: '张三',
    startTime: '2025-08-10 10:00:00',
    handleTime: '2025-08-10 11:00:00',
    opinion: '请根据意见修改后重新提交'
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
