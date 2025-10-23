<template>
  <BasicModal
    @register="register"
    title="传阅记录"
    :width="700"
    :height="500"
    :showOkBtn="false"
    :showCancelBtn="false"
  >
    <div class="circulation-records-container">
      <!-- 文档标题 -->
      <div class="document-title">
        {{ documentTitle }}
      </div>

      <!-- 传阅记录表格 -->
      <div class="records-table">
        <div class="table-header">
          <div class="header-cell">传阅人</div>
          <div class="header-cell">阅读状态</div>
          <div class="header-cell">查阅时间</div>
        </div>
        <div class="table-body" v-if="!loading">
          <div 
            v-for="record in circulationRecords" 
            :key="record.id"
            class="table-row"
          >
            <div class="body-cell">{{ record.userName }}</div>
            <div class="body-cell">
              <span :class="['status-tag', record.status === '已读' ? 'read' : 'unread']">
                {{ record.status }}
              </span>
            </div>
            <div class="body-cell">
              {{ record.readTime || '——' }}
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
  import { ref, computed } from 'vue';
  import { Button } from 'ant-design-vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getCirculationRecordsApi } from '/@/api/pub/document/circulation';
  import type { CirculationRecordDetail } from './types';

  defineOptions({ name: 'CirculationRecords' });

  const { createMessage } = useMessage();

  // 弹窗数据
  const documentTitle = ref('');
  const circulationRecords = ref<CirculationRecordDetail[]>([]);
  const loading = ref(false);

  // 弹窗注册
  const [register, { closeModal }] = useModalInner((data) => {
    console.log('传阅记录弹窗接收数据:', data);
    
    // 设置文档标题和传阅记录
    if (data?.documentId) {
      // 如果传入了文档标题，直接使用
      if (data.documentTitle) {
        documentTitle.value = data.documentTitle;
      }
      loadCirculationRecords(data.documentId);
    } else {
      // 使用默认的第一个文档作为示例
      loadCirculationRecords('circulation001');
    }
  });

  // 加载传阅记录数据
  async function loadCirculationRecords(documentId: string) {
    try {
      loading.value = true;
      const response = await getCirculationRecordsApi(documentId);
      
      if (response && response.code === 200 && response.data) {
        documentTitle.value = response.data.documentTitle;
        circulationRecords.value = response.data.records;
      } else {
        createMessage.error('获取传阅记录失败');
      }
    } catch (error) {
      console.error('加载传阅记录失败:', error);
      createMessage.error('加载传阅记录失败');
    } finally {
      loading.value = false;
    }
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
  .circulation-records-container {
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
    }
  }

  .status-tag {
    padding: 2px 8px;
    border-radius: 4px;
    font-size: 12px;

    &.read {
      background-color: #e6f7ff;
      color: #1890ff;
    }

    &.unread {
      background-color: #fff2e8;
      color: #fa8c16;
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