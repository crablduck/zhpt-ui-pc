<template>
  <BasicModal
    @register="register"
    title="反馈记录"
    :width="900"
    :height="600"
    :showOkBtn="false"
    :showCancelBtn="false"
  >
    <div class="feedback-records-container">
      <!-- 文档标题 -->
      <div class="document-title">
        {{ documentTitle }}
      </div>

      <!-- 反馈记录表格 -->
      <div class="records-table">
        <div class="table-header">
          <div class="header-cell">反馈人</div>
          <div class="header-cell">反馈科室</div>
          <div class="header-cell">反馈时间</div>
          <div class="header-cell">是否完成</div>
          <div class="header-cell">完成情况</div>
          <div class="header-cell">操作</div>
        </div>
        <div class="table-body" v-if="!loading">
          <div 
            v-for="record in feedbackRecords" 
            :key="record.id"
            class="table-row"
          >
            <div class="body-cell">{{ record.feedbackUser }}</div>
            <div class="body-cell">{{ record.department }}</div>
            <div class="body-cell">{{ record.feedbackTime }}</div>
            <div class="body-cell">{{ record.isCompleted ? '是' : '否' }}</div>
            <div class="body-cell">{{ record.completionStatus }}</div>
            <div class="body-cell">
              <a @click="handleViewAttachment(record)" class="action-link">查看附件</a>
            </div>
          </div>
        </div>
        <div v-else class="loading-container">
          <div class="loading-text">加载中...</div>
        </div>
      </div>

      <!-- 底部按钮 -->
      <div class="footer-buttons">
        <Button @click="handleCancel">取 消</Button>
        <Button type="primary" @click="handleConfirm">确 定</Button>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { Button } from 'ant-design-vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getFeedbackRecordsApi } from '/@/api/pub/document/circulation';
  import type { FeedbackRecordDetail } from './types';

  defineOptions({ name: 'FeedbackRecords' });

  const { createMessage } = useMessage();

  // 弹窗数据
  const documentTitle = ref('');
  const feedbackRecords = ref<FeedbackRecordDetail[]>([]);
  const loading = ref(false);

  // 弹窗注册
  const [register, { closeModal }] = useModalInner((data) => {
    console.log('反馈记录弹窗接收数据:', data);
    
    // 设置文档标题和反馈记录
    if (data?.documentId) {
      // 如果传入了文档标题，直接使用
      if (data.documentTitle) {
        documentTitle.value = data.documentTitle;
      }
      loadFeedbackRecords(data.documentId);
    } else {
      // 使用默认的第一个文档作为示例
      loadFeedbackRecords('circulation001');
    }
  });

  // 加载反馈记录数据
  async function loadFeedbackRecords(documentId: string) {
    try {
      loading.value = true;
      const response = await getFeedbackRecordsApi(documentId);
      
      if (response && response.code === 200 && response.data) {
        documentTitle.value = response.data.documentTitle;
        feedbackRecords.value = response.data.records;
      } else {
        createMessage.error('获取反馈记录失败');
      }
    } catch (error) {
      console.error('加载反馈记录失败:', error);
      createMessage.error('加载反馈记录失败');
    } finally {
      loading.value = false;
    }
  }

  // 查看附件
  function handleViewAttachment(record: FeedbackRecordDetail) {
    console.log('查看附件:', record);
    createMessage.info('查看附件功能开发中');
  }

  // 取消按钮
  function handleCancel() {
    closeModal();
  }

  // 确定按钮
  function handleConfirm() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  .feedback-records-container {
    padding: 20px;
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  .document-title {
    font-size: 16px;
    font-weight: 500;
    color: #333;
    margin-bottom: 30px;
    line-height: 1.5;
  }

  .records-table {
    flex: 1;
    border: 1px solid #e8e8e8;
    border-radius: 4px;
    overflow: hidden;
  }

  .table-header {
    display: flex;
    background-color: #fafafa;
    border-bottom: 1px solid #e8e8e8;
  }

  .header-cell {
    flex: 1;
    padding: 12px 16px;
    font-weight: 500;
    color: #333;
    text-align: center;
    border-right: 1px solid #e8e8e8;

    &:last-child {
      border-right: none;
    }

    &:nth-child(1) { flex: 0.8; } // 反馈人
    &:nth-child(2) { flex: 0.8; } // 反馈科室
    &:nth-child(3) { flex: 1.2; } // 反馈时间
    &:nth-child(4) { flex: 0.8; } // 是否完成
    &:nth-child(5) { flex: 1; }   // 完成情况
    &:nth-child(6) { flex: 0.8; } // 操作
  }

  .table-body {
    .table-row {
      display: flex;
      border-bottom: 1px solid #e8e8e8;

      &:last-child {
        border-bottom: none;
      }

      &:hover {
        background-color: #f5f5f5;
      }
    }

    .body-cell {
      flex: 1;
      padding: 12px 16px;
      color: #666;
      text-align: center;
      border-right: 1px solid #e8e8e8;

      &:last-child {
        border-right: none;
      }

      &:nth-child(1) { flex: 0.8; } // 反馈人
      &:nth-child(2) { flex: 0.8; } // 反馈科室
      &:nth-child(3) { flex: 1.2; } // 反馈时间
      &:nth-child(4) { flex: 0.8; } // 是否完成
      &:nth-child(5) { flex: 1; }   // 完成情况
      &:nth-child(6) { flex: 0.8; } // 操作
    }
  }

  .action-link {
    color: #1890ff;
    cursor: pointer;
    text-decoration: none;

    &:hover {
      color: #40a9ff;
      text-decoration: underline;
    }
  }

  .loading-container {
    display: flex;
    justify-content: center;
    align-items: center;
    height: 200px;
    color: #999;
  }

  .footer-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 30px;
    padding-top: 20px;
    border-top: 1px solid #e8e8e8;
  }
</style>