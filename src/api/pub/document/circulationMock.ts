import { CirculationItem } from './circulation';

// 传阅管理模拟数据
export const mockCirculationList: CirculationItem[] = [
  // 传阅记录数据
  {
    id: 'circulation001',
    title: '关于2021年01月25日—2021年01月31日职工健康监测日报告漏报情况的通报',
    circulator: '张三',
    circulationTime: '2025-01-15 09:30:00',
    circulationStatus: '待阅',
    needFeedback: true,
    feedbackStatus: '未反馈',
    content: '<p>根据医院相关规定，现将2021年01月25日—2021年01月31日职工健康监测日报告漏报情况通报如下：</p><p>一、总体情况</p><p>本周共收到健康监测日报告XXX份，其中漏报情况较为严重...</p><p>二、具体问题</p><p>1. 部分部门未按时提交报告</p><p>2. 报告内容不完整</p><p>3. 数据统计存在误差</p><p>三、整改要求</p><p>请各部门高度重视，严格按照要求执行...</p>',
    createTime: '2025-01-15 09:30:00',
    updateTime: '2025-01-15 09:30:00'
  },
  {
    id: 'circulation002',
    title: '关于加强办公用品管理的通知',
    circulator: '李四',
    circulationTime: '2025-01-14 14:20:00',
    circulationStatus: '待阅',
    needFeedback: true,
    feedbackStatus: '未反馈',
    content: '<p>各部门：</p><p>为规范办公用品管理，提高使用效率，现通知如下：</p><p>一、申请流程</p><p>1. 填写申请表</p><p>2. 部门负责人审批</p><p>3. 统一采购</p>',
    createTime: '2025-01-14 14:20:00',
    updateTime: '2025-01-14 14:20:00'
  },
  {
    id: 'circulation003',
    title: '关于召开年度工作总结会议的通知',
    circulator: '王五',
    circulationTime: '2025-01-13 16:45:00',
    circulationStatus: '已阅',
    needFeedback: true,
    feedbackStatus: '未反馈',
    content: '<p>各部门：</p><p>定于2025年1月20日召开年度工作总结会议，请各部门做好准备工作。</p><p>会议时间：2025年1月20日上午9:00</p><p>会议地点：大会议室</p>',
    createTime: '2025-01-13 16:45:00',
    updateTime: '2025-01-13 16:45:00'
  },
  {
    id: 'circulation004',
    title: '院办关于收发室取件相关事宜的通知',
    circulator: '赵六',
    circulationTime: '2025-01-12 11:15:00',
    circulationStatus: '已阅',
    needFeedback: false,
    content: '<p>各部门：</p><p>为做好收发室取件相关事宜的管理工作，现通知如下：</p><p>一、取件时间</p><p>工作日：上午8:00-12:00，下午14:00-18:00</p><p>二、取件流程</p><p>1. 携带有效证件</p><p>2. 填写取件登记表</p><p>3. 核对邮件信息</p><p>4. 签字确认</p><p>三、注意事项</p><p>请各部门严格按照流程执行，确保邮件安全...</p>',
    createTime: '2025-01-12 11:15:00',
    updateTime: '2025-01-12 11:15:00'
  },
  {
    id: 'circulation005',
    title: '关于节假日值班安排的通知',
    circulator: '张三',
    circulationTime: '2025-01-11 10:30:00',
    circulationStatus: '已阅',
    needFeedback: true,
    feedbackStatus: '已反馈',
    feedbackTime: '2025-01-11 15:30:00',
    feedbackContent: '已收到通知，我部门将严格按照值班安排执行，确保节假日期间各项工作正常运行。',
    content: '<p>各部门：</p><p>现将春节期间值班安排通知如下：</p><p>一、值班时间</p><p>2025年2月9日至2月17日</p><p>二、值班要求</p><p>1. 按时到岗</p><p>2. 做好记录</p><p>3. 及时处理突发事件</p>',
    createTime: '2025-01-11 10:30:00',
    updateTime: '2025-01-11 15:30:00'
  },
  {
    id: 'circulation006',
    title: '关于开展安全检查的通知',
    circulator: '李四',
    circulationTime: '2025-01-10 08:45:00',
    circulationStatus: '已阅',
    needFeedback: true,
    feedbackStatus: '已反馈',
    feedbackTime: '2025-01-10 17:20:00',
    feedbackContent: '通知内容已认真阅读，我部门将积极配合安全检查工作，确保各项安全措施落实到位。',
    content: '<p>各部门：</p><p>为确保工作场所安全，定于本月开展全面安全检查。</p><p>检查内容：</p><p>1. 消防设施</p><p>2. 用电安全</p><p>3. 应急预案</p>',
    createTime: '2025-01-10 08:45:00',
    updateTime: '2025-01-10 17:20:00'
  },
  {
    id: 'circulation007',
    title: '关于规范公文格式的通知',
    circulator: '王五',
    circulationTime: '2025-01-09 13:20:00',
    circulationStatus: '已阅',
    needFeedback: false,
    content: '<p>各部门：</p><p>为规范公文格式，提高公文质量，现通知如下：</p><p>一、格式要求</p><p>1. 标题居中</p><p>2. 正文宋体小四号</p><p>3. 页边距标准设置</p><p>二、审核流程</p><p>请各部门严格按照要求执行。</p>',
    createTime: '2025-01-09 13:20:00',
    updateTime: '2025-01-09 13:20:00'
  },
  {
    id: 'circulation008',
    title: '关于加强考勤管理的通知',
    circulator: '赵六',
    circulationTime: '2025-01-08 15:10:00',
    circulationStatus: '待阅',
    needFeedback: true,
    feedbackStatus: '未反馈',
    content: '<p>各部门：</p><p>为加强考勤管理，规范工作秩序，现通知如下：</p><p>一、考勤要求</p><p>1. 按时上下班</p><p>2. 请假需提前申请</p><p>3. 外出需登记</p><p>二、考核标准</p><p>请各部门严格执行考勤制度。</p>',
    createTime: '2025-01-08 15:10:00',
    updateTime: '2025-01-08 15:10:00'
  }
];

// 生成随机ID
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

// 生成当前时间字符串
export function getCurrentTime(): string {
  return new Date().toLocaleString('zh-CN');
}

// 模拟API延迟
export function mockDelay(ms: number = 500): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}
