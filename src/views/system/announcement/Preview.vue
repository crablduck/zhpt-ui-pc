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
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { useModal } from '/@/components/Modal';
  import { getAnnouncementInfoApi } from '/@/api/system/announcement';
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
  });

  const [registerModal, { setModalProps, closeModal }] = useModalInner(async (data) => {
    setModalProps({ loading: true });
    
    try {
      // 获取公告详情
      const res = await getAnnouncementInfoApi({ id: data.id });
      
      if (res.code === 200) {
        const resData = res.data as any;
        Object.assign(state, {
          id: resData.id,
          title: resData.title,
          publisher: resData.publisherName,
          department: resData.departmentName,
          viewCount: resData.viewCount || 0,
          publishTime: resData.publishTime,
          deadline: resData.deadline,
          content: resData.content,
          hasPrev: resData.hasPrev || false,
          prevTitle: resData.prevTitle || '',
          prevId: resData.prevId || '',
          hasNext: resData.hasNext || false,
          nextTitle: resData.nextTitle || '',
          nextId: resData.nextId || '',
          hasFeedback: resData.hasFeedback || false, // 是否已反馈
          needFeedback: resData.needFeedback || true, // 是否需要反馈
        });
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
          hasFeedback: false, // 模拟未反馈状态
          needFeedback: true, // 模拟需要反馈
        });
      }
    } catch (error) {
      console.error('获取公告详情失败:', error);
      createMessage.error('获取公告详情失败');
    } finally {
      setModalProps({ loading: false });
    }
  });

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

