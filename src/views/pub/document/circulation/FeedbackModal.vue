<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="反馈详情"
    :width="600"
    @ok="handleOk"
    @cancel="handleCancel"
  >
    <div class="feedback-modal">
      <div class="document-info">
        <h4>{{ record?.title }}</h4>
        <div class="info-row">
          <span class="label">传阅人：</span>
          <span class="value">{{ record?.circulator }}</span>
        </div>
        <div class="info-row">
          <span class="label">传阅时间：</span>
          <span class="value">{{ record?.circulationTime }}</span>
        </div>
      </div>

      <div class="feedback-detail">
        <h4>反馈详情</h4>
        <div class="feedback-info">
          <div class="info-row">
            <span class="label">反馈状态：</span>
            <a-tag :color="record?.feedbackStatus === '已反馈' ? 'success' : 'warning'">
              {{ record?.feedbackStatus }}
            </a-tag>
          </div>
          <div v-if="record?.feedbackTime" class="info-row">
            <span class="label">反馈时间：</span>
            <span class="value">{{ record?.feedbackTime }}</span>
          </div>
          <div v-if="record?.feedbackContent" class="info-row">
            <span class="label">反馈内容：</span>
            <div class="feedback-content">{{ record?.feedbackContent }}</div>
          </div>
        </div>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';

  defineOptions({ name: 'FeedbackModal' });

  const [registerModal, { closeModal }] = useModal();

  const record = ref<any>(null);

  function handleOk() {
    closeModal();
  }

  function handleCancel() {
    closeModal();
  }

  // 暴露给父组件的方法
  defineExpose({
    openModal: (show: boolean, data: any) => {
      record.value = data.record;
    }
  });
</script>

<style lang="less" scoped>
  .feedback-modal {
    .document-info {
      margin-bottom: 24px;
      padding: 16px;
      background: #f5f5f5;
      border-radius: 6px;

      h4 {
        margin: 0 0 16px 0;
        font-size: 16px;
        font-weight: 600;
        color: #333;
      }

      .info-row {
        display: flex;
        align-items: center;
        margin-bottom: 8px;

        .label {
          width: 100px;
          color: #666;
          font-weight: 500;
        }

        .value {
          color: #333;
        }
      }
    }

    .feedback-detail {
      h4 {
        margin: 0 0 12px 0;
        font-size: 14px;
        font-weight: 600;
        color: #333;
      }

      .feedback-info {
        padding: 16px;
        background: #f9f9f9;
        border-radius: 6px;

        .info-row {
          display: flex;
          align-items: flex-start;
          margin-bottom: 8px;

          .label {
            width: 100px;
            color: #666;
            font-weight: 500;
          }

          .value {
            color: #333;
          }

          .feedback-content {
            flex: 1;
            color: #333;
            line-height: 1.6;
            white-space: pre-wrap;
          }
        }
      }
    }
  }
</style>
