<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    :title="modalTitle"
    :width="800"
    :height="600"
    @ok="handleOk"
    @cancel="handleCancel"
    :showOkBtn="showOkBtn"
    :okText="okText"
  >
    <div class="circulation-view">
      <div class="document-info">
        <h3>{{ record?.title }}</h3>
        <div class="info-row">
          <span class="label">传阅人：</span>
          <span class="value">{{ record?.circulator }}</span>
        </div>
        <div class="info-row">
          <span class="label">传阅时间：</span>
          <span class="value">{{ record?.circulationTime }}</span>
        </div>
        <div class="info-row">
          <span class="label">传阅状态：</span>
          <a-tag :color="record?.circulationStatus === '已阅' ? 'success' : 'warning'">
            {{ record?.circulationStatus }}
          </a-tag>
        </div>
        <div class="info-row">
          <span class="label">是否需要反馈：</span>
          <a-tag :color="record?.needFeedback ? 'blue' : 'default'">
            {{ record?.needFeedback ? '是' : '否' }}
          </a-tag>
        </div>
      </div>

      <div class="document-content">
        <h4>公文内容</h4>
        <div class="content-body" v-html="record?.content"></div>
      </div>

      <div v-if="record?.needFeedback" class="feedback-section">
        <h4>反馈信息</h4>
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
  import { ref, computed } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';

  defineOptions({ name: 'ViewCirculation' });

  const emit = defineEmits(['refresh']);

  const { createMessage } = useMessage();

  const [registerModal, { closeModal }] = useModal();

  const record = ref<any>(null);
  const mode = ref<'view' | 'circulation'>('view');

  const modalTitle = computed(() => {
    switch (mode.value) {
      case 'circulation':
        return '传阅公文';
      default:
        return '查看传阅';
    }
  });

  const showOkBtn = computed(() => {
    return mode.value === 'circulation';
  });

  const okText = computed(() => {
    switch (mode.value) {
      case 'circulation':
        return '确认传阅';
      default:
        return '确定';
    }
  });

  async function handleOk() {
    if (mode.value === 'circulation') {
      // 传阅操作：将状态从待阅改为已阅
      try {
        // 这里调用传阅API
        console.log('传阅公文:', record.value?.id);
        record.value.circulationStatus = '已阅';
        createMessage.success('传阅成功');
        closeModal();
        // 触发父组件刷新数据
        emit('refresh');
      } catch (error) {
        createMessage.error('传阅失败');
      }
    } else {
      // 查看模式，直接关闭
      closeModal();
    }
  }

  function handleCancel() {
    closeModal();
  }

  // 暴露给父组件的方法
  defineExpose({
    openModal: (_show: boolean, data: any) => {
      record.value = data.record;
      mode.value = data.mode || 'view';
    }
  });
</script>

<style lang="less" scoped>
  .circulation-view {
    padding: 16px;
    height: 100%;
    overflow-y: auto;

    .document-info {
      margin-bottom: 24px;
      padding: 16px;
      background: #f5f5f5;
      border-radius: 6px;

      h3 {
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

    .document-content {
      margin-bottom: 24px;

      h4 {
        margin: 0 0 12px 0;
        font-size: 14px;
        font-weight: 600;
        color: #333;
      }

      .content-body {
        padding: 16px;
        background: #fff;
        border: 1px solid #e8e8e8;
        border-radius: 6px;
        min-height: 200px;
        line-height: 1.6;
      }
    }

    .feedback-section {
      margin-bottom: 24px;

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
