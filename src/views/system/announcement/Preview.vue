<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="公告详情"
    :width="1000"
    :minHeight="500"
    :showOkBtn="false"
    :showCancelBtn="false"
    :canFullscreen="true"
    :closeFunc="handleBeforeClose"
  >
    <div class="announcement-preview">
      <!-- 红头标题 -->
      <h1 class="announcement-title">{{ state.title }}</h1>
      
      <!-- 元数据信息 -->
      <div class="meta-info">
        <div class="meta-item">
          <span class="meta-label">发布人：</span>
          <span class="meta-value">{{ state.publisher }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">发布处室：</span>
          <span class="meta-value">{{ state.department }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">浏览次数：</span>
          <span class="meta-value">{{ state.viewCount }} 次</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">发布时间：</span>
          <span class="meta-value">{{ state.publishTime }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">截止期限：</span>
          <span class="meta-value">{{ state.deadline || '无' }}</span>
        </div>
      </div>

      <!-- 公告内容 -->
      <div class="announcement-content" v-html="state.content"></div>

      <!-- 底部操作栏 -->
      <div class="footer-actions">
        <div class="left-actions">
          <a-button 
            v-if="state.hasPrev" 
            type="link" 
            style="color: #ff0000; padding: 0; margin-right: 20px;"
            @click="handlePrev"
          >
            上一篇：{{ state.prevTitle || '加载中...' }}
          </a-button>
          <a-button 
            v-if="state.hasNext" 
            type="link" 
            style="color: #ff0000; padding: 0;"
            @click="handleNext"
          >
            下一篇：{{ state.nextTitle || '加载中...' }}
          </a-button>
        </div>
        <div class="right-actions">
          <a-button @click="handleFeedback" type="primary" style="margin-right: 10px;">反馈</a-button>
          <a-button @click="handlePrint" style="margin-right: 10px;">打印</a-button>
          <!-- 测试按钮，用于切换反馈状态 -->
          <a-button @click="toggleFeedbackStatus" size="small" type="dashed">
            {{ state.hasFeedback ? '已反馈' : '未反馈' }}
          </a-button>
        </div>
      </div>
    </div>
    <Feedback @register="registerFeedback" @success="handleFeedbackSuccess" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive } from 'vue';
  import { BasicModal, useModalInner, useModal } from '/@/components/Modal';
  import { getAnnouncementInfoApi, recordViewLogApi } from '/@/api/system/announcement';
  import { getSelectedList } from '/@/api/permission/user';
  import { useMessage } from '/@/hooks/web/useMessage';
  import Feedback from './Feedback.vue';

  defineOptions({ name: 'AnnouncementPreview' });
  defineEmits(['register']);

  const { createMessage } = useMessage();
  const [registerFeedback, { openModal: openFeedbackModal }] = useModal();

  interface State {
    id: string;
    title: string;
    publisher: string;
    department: string;
    viewCount: number;
    publishTime: string;
    deadline: string;
    content: string;
    hasPrev: boolean;
    prevTitle: string;
    prevId: string;
    hasNext: boolean;
    nextTitle: string;
    nextId: string;
    hasFeedback: boolean; // 是否已反馈
    needFeedback: boolean; // 是否需要反馈
    type: string; // 公告类型
    scope: string; // 公告范围
    isTop: boolean; // 是否置顶
  }

  const state = reactive<State>({
    id: '',
    title: '',
    publisher: '',
    department: '',
    viewCount: 0,
    publishTime: '',
    deadline: '',
    content: '',
    hasPrev: false,
    prevTitle: '',
    prevId: '',
    hasNext: false,
    nextTitle: '',
    nextId: '',
    hasFeedback: false, // 是否已反馈
    needFeedback: false, // 是否需要反馈
    type: '', // 公告类型
    scope: '', // 公告范围
    isTop: false, // 是否置顶
  });

  const [registerModal, { setModalProps, closeModal }] = useModalInner(async (data) => {
    setModalProps({ loading: true });
    
    try {
      console.log('Preview组件接收到的数据:', data);
      
      // 如果传入了完整的预览数据，直接使用
      if (data.previewData) {
        const previewData = data.previewData;
        console.log('使用预览数据模式:', previewData);
        Object.assign(state, {
          id: previewData.id || 'preview',
          title: previewData.subject || previewData.title || '未设置标题', // 兼容subject和title
          publisher: previewData.draftUser || previewData.publisher || '未设置发布人', // 兼容draftUser和publisher
          department: previewData.draftDept || getDepartmentName(previewData.department) || '未设置处室', // 兼容draftDept和department
          viewCount: previewData.scanTotal || 0, // 接口文档中是scanTotal
          publishTime: previewData.draftTime ? formatDateTime(previewData.draftTime) : 
                      (previewData.publishTime ? formatDateTime(previewData.publishTime) : '未设置发布时间'), // 兼容draftTime和publishTime
          deadline: previewData.deadTime ? formatDateTime(previewData.deadTime) : 
                   (previewData.deadline ? formatDateTime(previewData.deadline) : '无'), // 兼容deadTime和deadline
          content: previewData.content || '<p style="color: #999;">暂无内容</p>',
          hasPrev: false, // 预览模式下不显示上下篇
          prevTitle: '',
          prevId: '',
          hasNext: false,
          nextTitle: '',
          nextId: '',
          hasFeedback: false,
          needFeedback: previewData.needFeedback === '1' || previewData.needFeedback === true,
          type: previewData.bulletinType?.toString() || previewData.type || '', // 兼容bulletinType和type
          scope: getRangeScope(previewData.range) || previewData.scope || '', // 将数字range转换为scope
          isTop: previewData.isTop === 1 || previewData.isTop === '1' || previewData.isTop === true,
        });
        setModalProps({ loading: false });
        return;
      }
      
      // 如果只传入了ID，从API获取数据
      if (data.id) {
        const res = await getAnnouncementInfoApi({ id: data.id });
        
        if (res.code === 200) {
          const resData = res.data as any;
          
          // 获取用户真实姓名
          let publisherName = resData.draftUser;
          if (resData.userId) {
            try {
              // 处理用户ID，去掉可能的--user后缀
              const realUserId = resData.userId.includes && resData.userId.includes('--user') 
                ? resData.userId.replace('--user', '') 
                : resData.userId;
              
              const userRes = await getSelectedList([realUserId]);
              if (userRes && userRes.data && userRes.data.list && userRes.data.list.length > 0) {
                publisherName = userRes.data.list[0].fullName || resData.draftUser;
              }
            } catch (error) {
              console.error('获取用户信息失败:', error);
              // 失败时使用原始值
            }
          }
          
          Object.assign(state, {
            id: resData.id,
            title: resData.subject, // 接口文档中是subject
            publisher: publisherName, // 使用获取到的用户真实姓名
            department: resData.draftDept, // 接口文档中是draftDept
            viewCount: resData.scanTotal || 0, // 接口文档中是scanTotal
            publishTime: resData.draftTime ? formatDateTime(resData.draftTime) : 
                        (resData.creatorTime ? formatDateTime(resData.creatorTime) : ''), // 优先使用draftTime，其次creatorTime
            deadline: resData.deadTime ? formatDateTime(resData.deadTime) : '无', // 接口文档中是deadTime
            content: resData.content || '<p style="color: #999;">暂无内容</p>',
            hasPrev: resData.hasPrev || false,
            prevTitle: resData.prevTitle || '',
            prevId: resData.prevId || '',
            hasNext: resData.hasNext || false,
            nextTitle: resData.nextTitle || '',
            nextId: resData.nextId || '',
            hasFeedback: resData.hasFeedback || false,
            needFeedback: resData.feedbackRequiredCount > 0, // 根据feedbackRequiredCount判断是否需要反馈
            type: resData.bulletinTypeName || '', // 公告类型名称
            scope: getRangeScope(resData.range), // 将数字range转换为scope
            isTop: resData.isTop === 1, // 是否置顶
          });
          
          // 记录用户浏览行为
          try {
            await recordViewLogApi(resData.id);
            console.log('浏览记录已记录');
          } catch (error) {
            console.error('记录浏览行为失败:', error);
            // 记录失败不影响正常显示
          }
        } else {
          // 模拟数据，用于测试
          Object.assign(state, {
            id: data.id,
            title: '测试公告标题',
            publisher: '张三',
            department: '信息中心',
            viewCount: 15,
            publishTime: '2024-01-15 10:30:00',
            deadline: '2024-01-20 18:00:00',
            content: '<p>这是公告内容...</p>',
            hasPrev: true,
            prevTitle: '上一篇公告',
            prevId: 'prev-001',
            hasNext: true,
            nextTitle: '下一篇公告',
            nextId: 'next-001',
            hasFeedback: false,
            needFeedback: true,
          });
        }
      }
    } catch (error) {
      console.error('获取公告详情失败:', error);
      createMessage.error('获取公告详情失败');
    } finally {
      setModalProps({ loading: false });
    }
  });

  // 格式化日期时间
  function formatDateTime(dateTime: any): string {
    if (!dateTime) return '';
    
    try {
      const date = new Date(dateTime);
      if (isNaN(date.getTime())) return dateTime.toString();
      
      return date.toLocaleString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch {
      return dateTime.toString();
    }
  }

  // 获取部门名称
  function getDepartmentName(department: string): string {
    const departmentMap: Record<string, string> = {
      '1': '信息部',
      '2': '人事部', 
      '3': '财务部',
      '4': '技术部',
    };
    return departmentMap[department] || department;
  }

  // 将数字range转换为scope字符串（根据接口文档）
  function getRangeScope(range: number | string): string {
    const rangeNum = typeof range === 'string' ? parseInt(range) : range;
    const rangeMap: Record<number, string> = {
      0: 'all',        // 所有人
      1: 'department', // 本科室
      2: 'specific',   // 特定人员
    };
    return rangeMap[rangeNum] || '';
  }


  // 查看上一篇
  function handlePrev() {
    if (!state.prevId) {
      createMessage.warning('没有上一篇公告了');
      return;
    }
    // 重新加载上一篇内容
    closeModal();
    // 触发父组件重新打开预览，传入上一篇ID
    // 这里需要emit一个事件让父组件处理
  }

  // 查看下一篇
  function handleNext() {
    if (!state.nextId) {
      createMessage.warning('没有下一篇公告了');
      return;
    }
    // 重新加载下一篇内容
    closeModal();
    // 触发父组件重新打开预览，传入下一篇ID
    // 这里需要emit一个事件让父组件处理
  }

  // 反馈
  function handleFeedback() {
    openFeedbackModal(true, { 
      id: state.id,
      title: state.title
    });
  }

  // 反馈成功回调
  function handleFeedbackSuccess() {
    // 更新反馈状态
    state.hasFeedback = true;
    state.needFeedback = false;
  }

  // 切换反馈状态（测试用）
  function toggleFeedbackStatus() {
    state.hasFeedback = !state.hasFeedback;
    createMessage.info(`反馈状态已切换为：${state.hasFeedback ? '已反馈' : '未反馈'}`);
  }

  // 关闭前判断是否需要反馈
  async function handleBeforeClose() {
    // 如果需要反馈且未反馈，则弹出反馈弹窗
    if (state.needFeedback && !state.hasFeedback) {
      // 使用setTimeout确保弹窗能正常显示
      setTimeout(() => {
        openFeedbackModal(true, { 
          id: state.id,
          title: state.title
        });
      }, 100);
      return false; // 阻止关闭
    }
    return true; // 允许关闭
  }

  // 打印
  function handlePrint() {
    // 创建打印窗口
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      createMessage.error('无法打开打印窗口，请检查浏览器设置');
      return;
    }

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <title>${state.title}</title>
        <style>
          body {
            font-family: "Microsoft YaHei", Arial, sans-serif;
            padding: 20px;
            line-height: 1.6;
          }
          h1 {
            text-align: center;
            color: #333;
            font-size: 24px;
            margin-bottom: 20px;
            padding-bottom: 10px;
            border-bottom: 2px solid #1890ff;
          }
          .meta-info {
            display: flex;
            align-items: center;
            gap: 20px;
            margin-bottom: 20px;
            padding: 10px 0;
            font-size: 14px;
            color: #666;
            border-bottom: 1px solid #e8e8e8;
          }
          .meta-item {
            display: inline-flex;
            white-space: nowrap;
          }
          .meta-label {
            color: #666;
          }
          .meta-value {
            color: #666;
          }
          .content {
            margin-top: 20px;
            font-size: 14px;
            color: #333;
          }
          .content img {
            max-width: 100%;
            height: auto;
          }
          .content table {
            width: 100%;
            border-collapse: collapse;
            margin: 10px 0;
          }
          .content table td,
          .content table th {
            border: 1px solid #ddd;
            padding: 8px;
          }
          .content table th {
            background-color: #f5f5f5;
            font-weight: bold;
          }
          @media print {
            body {
              padding: 0;
            }
          }
        </style>
      </head>
      <body>
        <h1>${state.title}</h1>
        <div class="meta-info">
          <div class="meta-item">
            <span class="meta-label">发布人：</span>
            <span class="meta-value">${state.publisher}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">发布处室：</span>
            <span class="meta-value">${state.department}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">浏览次数：</span>
            <span class="meta-value">${state.viewCount} 次</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">发布时间：</span>
            <span class="meta-value">${state.publishTime}</span>
          </div>
          <div class="meta-item">
            <span class="meta-label">截止期限：</span>
            <span class="meta-value">${state.deadline || '无'}</span>
          </div>
        </div>
        <div class="content">
          ${state.content}
        </div>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
    
    // 等待内容加载完成后打印
    printWindow.onload = function() {
      printWindow.print();
      // 打印完成后关闭窗口
      printWindow.onafterprint = function() {
        printWindow.close();
      };
    };
  }
</script>

<style lang="less" scoped>
  .announcement-preview {
    padding: 30px 40px;

    .announcement-title {
      text-align: center;
      color: #ff0000;
      font-size: 26px;
      font-weight: bold;
      line-height: 1.6;
      margin-bottom: 0;
      padding-bottom: 20px;
      border-bottom: 3px solid #ff0000;
    }

    .meta-info {
      display: flex;
      align-items: center;
      gap: 30px;
      padding: 15px 0 20px;
      font-size: 14px;
      color: #333;

      .meta-item {
        display: inline-flex;
        white-space: nowrap;

        .meta-label {
          color: #333;
        }

        .meta-value {
          color: #333;
        }
      }
    }

    .announcement-content {
      min-height: 300px;
      padding: 0;
      font-size: 14px;
      line-height: 1.8;
      color: #333;

      :deep(img) {
        max-width: 100%;
        height: auto;
        display: block;
        margin: 10px auto;
      }

      :deep(table) {
        width: 100%;
        border-collapse: collapse;
        margin: 10px 0;

        td,
        th {
          border: 1px solid #ddd;
          padding: 8px;
          text-align: left;
        }

        th {
          background-color: #f5f5f5;
          font-weight: bold;
        }
      }

      :deep(p) {
        margin-bottom: 12px;
      }

      :deep(h1),
      :deep(h2),
      :deep(h3),
      :deep(h4),
      :deep(h5),
      :deep(h6) {
        margin-top: 20px;
        margin-bottom: 12px;
        font-weight: 600;
        line-height: 1.4;
      }

      :deep(ul),
      :deep(ol) {
        padding-left: 30px;
        margin-bottom: 12px;
      }
    }

    .footer-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e8e8e8;

      .left-actions {
        flex: 1;
      }

      .right-actions {
        flex-shrink: 0;
      }
    }
  }
</style>

