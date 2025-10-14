import { defHttp } from '/@/utils/http/axios';

enum Api {
  Prefix = '/api/system/Announcement',
}

// 获取公告管理列表
export function getAnnouncementList(data) {
  return defHttp.post({ url: Api.Prefix + '/List', data });
}

// 新建公告
export function createAnnouncement(data) {
  return defHttp.post({ url: Api.Prefix, data });
}

// 修改公告
export function updateAnnouncement(data) {
  return defHttp.put({ url: Api.Prefix + '/' + data.id, data });
}

// 获取公告详情
export function getAnnouncementInfo(id) {
  return defHttp.get({ url: Api.Prefix + '/' + id });
}

// 删除公告
export function delAnnouncement(id) {
  return defHttp.delete({ url: Api.Prefix + '/' + id });
}

// 置顶/取消置顶公告
export function setAnnouncementTop(id, isTop) {
  return defHttp.put({ url: Api.Prefix + `/${id}/Actions/SetTop`, data: { isTop } });
}

// 设为漂浮公告
export function setFloatingAnnouncement(ids) {
  return defHttp.put({ url: Api.Prefix + '/Actions/SetFloating', data: { ids } });
}

// 跟踪反馈
export function trackFeedback(ids) {
  return defHttp.post({ url: Api.Prefix + '/Actions/TrackFeedback', data: { ids } });
}

// 获取浏览记录
export function getViewRecords(id) {
  return defHttp.get({ url: Api.Prefix + `/${id}/ViewRecords` });
}

// Mock 数据 - 获取公告列表
export function mockGetAnnouncementList(_data) {
  // 模拟数据
  const mockData = {
    code: 200,
    data: {
      list: [
        {
          id: '1',
          type: '1',
          typeName: '一般公告',
          title: '关于2024年01月25日—2024年01月31日职工健康监测日报告漏报情况的通报',
          department: '院办公室',
          publisher: '系统管理员',
          publishTime: '2025-08-10 12:00:00',
          isTop: true,
          needFeedback: false,
          status: 1,
          statusName: '已发布',
          viewCount: 11
        },
        {
          id: '2',
          type: '2',
          typeName: '一般公告',
          title: '关于2024年01月25日—2024年01月31日职工健康监测日报告漏报情况的通报',
          department: '科研处',
          publisher: '科研处主任',
          publishTime: '2025-08-10 12:00:00',
          isTop: true,
          needFeedback: false,
          status: 1,
          statusName: '已发布',
          viewCount: 6
        },
        {
          id: '3',
          type: '3',
          typeName: '一般公告',
          title: '关于2024年01月25日—2024年01月31日职工健康监测日报告漏报情况的通报',
          department: '科研处',
          publisher: '科研处主任',
          publishTime: '2025-08-10 12:00:00',
          isTop: true,
          needFeedback: false,
          status: 1,
          statusName: '已发布',
          viewCount: 6
        },
        {
          id: '4',
          type: '1',
          typeName: '一般公告',
          title: '院办关于收发室取件相关事宜的通知',
          department: '院办公室',
          publisher: 'XXX',
          publishTime: '2025-06-10 12:00:00',
          isTop: false,
          needFeedback: true,
          status: 1,
          statusName: '已发布',
          viewCount: 5
        }
      ],
      pagination: {
        current: 1,
        size: 10,
        total: 4
      }
    },
    msg: '获取成功'
  };
  
  return Promise.resolve(mockData);
}

// Mock 数据 - 获取公告详情
export function mockGetAnnouncementInfo(id) {
  const mockData = {
    code: 200,
    data: {
      id: id,
      type: '1',
      title: id === '1' 
        ? '亿同科技"全信创AI+数智医管综合信息平台解决方案"亮相第八届数字中国建设峰会！' 
        : '关于2024年01月25日—2024年01月31日职工健康监测日报告漏报情况的通报',
      department: '院办公室',
      departmentName: '院办公室',
      publisher: '系统管理员',
      publisherName: '系统管理员',
      publishTime: '2025-09-03 15:08:13',
      deadline: '2125-09-03 15:08:13',
      isTop: true,
      needFeedback: false,
      status: 1,
      viewCount: 11,
      content: id === '1' 
        ? `<p>4月28日，第八届数字中国建设峰会在福州开幕，本届峰会以"二十五载谱连路，数字中国谱新篇——数智引领高质量发展"为主题，由国家发展改革委、国家数据局、国家网信办、工业和信息化部、福建省人民政府共同主办。</p>
           <p><img src="https://via.placeholder.com/800x450" alt="峰会现场" /></p>
           <p>更多内容...</p>` 
        : '<p>这是公告的详细内容...</p>',
      attachments: [],
      // 上一篇信息
      hasPrev: id === '2' || id === '3' || id === '4',
      prevId: id === '2' ? '1' : id === '3' ? '2' : id === '4' ? '3' : '',
      prevTitle: id === '2' ? '亿同科技"全信创AI+数智医管综合信息平台解决方案"亮相第八届数字中国建设峰会！' : id === '3' ? '医疗行业首款全栈国产AI信创一体机发布' : id === '4' ? '关于2024年01月25日—2024年01月31日职工健康监测日报告漏报情况的通报' : '',
      // 下一篇信息
      hasNext: id === '1' || id === '2' || id === '3',
      nextId: id === '1' ? '2' : id === '2' ? '3' : id === '3' ? '4' : '',
      nextTitle: id === '1' ? '医疗行业首款全栈国产AI信创一体机发布' : id === '2' ? '关于2024年01月25日—2024年01月31日职工健康监测日报告漏报情况的通报' : id === '3' ? '院办关于收发室取件相关事宜的通知' : ''
    },
    msg: '获取成功'
  };
  
  return Promise.resolve(mockData);
}

// Mock 数据 - 获取浏览记录
export function mockGetViewRecords(_id) {
  const mockData = {
    code: 200,
    data: {
      list: [
        {
          id: '1',
          userId: 'user1',
          userName: '张三',
          department: '技术部',
          viewTime: '2025-08-10 14:30:00',
          viewDuration: '5分钟'
        },
        {
          id: '2',
          userId: 'user2',
          userName: '李四',
          department: '人事部',
          viewTime: '2025-08-10 15:20:00',
          viewDuration: '3分钟'
        }
      ],
      total: 2
    },
    msg: '获取成功'
  };
  
  return Promise.resolve(mockData);
}

// Mock 数据 - 获取反馈列表
export function mockGetFeedbackList(_data) {
  // 模拟数据
  const mockData = {
    code: 200,
    data: {
      list: [
        {
          id: '1',
          userId: 'user1',
          userName: '张三',
          department: '技术部',
          feedbackContent: '已收到，会按照公告要求执行。',
          feedbackTime: '2025-08-10 15:30:00',
          isConfirmed: false
        },
        {
          id: '2',
          userId: 'user3',
          userName: '王五',
          department: '财务部',
          feedbackContent: '收到通知，已安排相关工作。',
          feedbackTime: '2025-08-10 16:45:00',
          isConfirmed: true
        }
      ],
      total: 2
    },
    msg: '获取成功'
  };
  
  return Promise.resolve(mockData);
}

// Mock 数据 - 获取未反馈人员列表
export function mockGetUnfeedbackList(_data) {
  // 模拟数据
  const mockData = {
    code: 200,
    data: {
      list: [
        {
          id: '1',
          userId: 'user4',
          userName: '赵六',
          employeeId: 'emp001',
          contact: '13800138001'
        },
        {
          id: '2',
          userId: 'user5',
          userName: '孙七',
          employeeId: 'emp002',
          contact: '13900139002'
        },
        {
          id: '3',
          userId: 'user6',
          userName: '周八',
          employeeId: 'emp003',
          contact: '13700137003'
        }
      ],
      total: 3
    },
    msg: '获取成功'
  };
  
  return Promise.resolve(mockData);
}

// Mock 数据 - 确认反馈
export function mockConfirmFeedback(_id) {
  const mockData = {
    code: 200,
    data: null,
    msg: '确认成功'
  };
  
  return Promise.resolve(mockData);
}

// Mock 数据 - 新建公告
export function mockCreateAnnouncement(data) {
  const mockData = {
    code: 200,
    data: {
      id: Date.now().toString()
    },
    msg: '新增成功'
  };
  
  return Promise.resolve(mockData);
}

// Mock 数据 - 修改公告
export function mockUpdateAnnouncement(data) {
  const mockData = {
    code: 200,
    data: null,
    msg: '修改成功'
  };
  
  return Promise.resolve(mockData);
}

// Mock 数据 - 删除公告
export function mockDeleteAnnouncement(id) {
  const mockData = {
    code: 200,
    data: null,
    msg: '删除成功'
  };
  
  return Promise.resolve(mockData);
}

// Mock 数据 - 置顶/取消置顶公告
export function mockSetAnnouncementTop(id, isTop) {
  const mockData = {
    code: 200,
    data: null,
    msg: isTop ? '置顶成功' : '取消置顶成功'
  };
  
  return Promise.resolve(mockData);
}

// Mock 数据 - 设为漂浮公告
export function mockSetFloatingAnnouncement(data) {
  const mockData = {
    code: 200,
    data: null,
    msg: '设为漂浮公告成功'
  };
  
  return Promise.resolve(mockData);
}

// Mock 数据 - 跟踪反馈
export function mockTrackFeedback(data) {
  const mockData = {
    code: 200,
    data: null,
    msg: '跟踪反馈设置成功'
  };
  
  return Promise.resolve(mockData);
}

// 临时使用Mock数据
export const getAnnouncementListApi = mockGetAnnouncementList;
export const getAnnouncementInfoApi = mockGetAnnouncementInfo;
export const getViewRecordsApi = mockGetViewRecords;
export const getFeedbackListApi = mockGetFeedbackList;
export const getUnfeedbackListApi = mockGetUnfeedbackList;
export const confirmFeedbackApi = mockConfirmFeedback;
export const createAnnouncementApi = mockCreateAnnouncement;
export const updateAnnouncementApi = mockUpdateAnnouncement;
export const deleteAnnouncementApi = mockDeleteAnnouncement;
export const setAnnouncementTopApi = mockSetAnnouncementTop;
export const setFloatingAnnouncementApi = mockSetFloatingAnnouncement;
export const trackFeedbackApi = mockTrackFeedback;
