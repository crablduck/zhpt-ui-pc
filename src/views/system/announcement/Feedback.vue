<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="反馈"
    :width="600"
    :showOkBtn="false"
    :showCancelBtn="false"
  >
    <div class="feedback-container">
      <!-- 接收人 -->
      <div class="feedback-item">
        <span class="label">接收人：</span>
        <span class="value">{{ state.receiver }}</span>
      </div>

      <!-- 反馈材料 -->
      <div class="feedback-item">
        <span class="label">反馈材料：</span>
        <div class="material-content">
          <a-button type="link" class="material-link">
            <Icon icon="icon-zhpt:icon-zhpt-file" />
            {{ state.materialName }}
          </a-button>
          <a-button type="primary" ghost size="small" @click="handleFillMaterial">填写</a-button>
        </div>
      </div>

      <!-- 反馈信息 -->
      <div class="feedback-item">
        <span class="label required">反馈信息：</span>
        <a-textarea 
          v-model:value="state.feedbackContent"
          :rows="6"
          placeholder="请输入反馈信息"
          style="width: 100%;"
        />
      </div>

      <!-- 附件 -->
      <div class="feedback-item">
        <span class="label">附件：</span>
        <ZhptUploadFile 
          v-model:value="state.attachments"
          :maxCount="5"
          :maxSize="20"
          accept=".doc,.docx,.pdf,.xlsx,.xls,.jpg,.png"
        />
      </div>

      <!-- 附件信息 -->
      <div class="feedback-item" v-if="state.attachments && state.attachments.length > 0">
        <span class="label">附件信息：</span>
        <div class="attachment-list">
          <div v-for="(file, index) in state.attachments" :key="index" class="attachment-item">
            <Icon icon="icon-zhpt:icon-zhpt-file" />
            <span>{{ file.name }}</span>
          </div>
        </div>
      </div>

      <!-- 底部按钮 -->
      <div class="footer-btns">
        <a-button type="primary" @click="handleSubmit">
          <Icon icon="icon-zhpt:icon-zhpt-check" />
          发送
        </a-button>
        <a-button @click="handleCancel">
          <Icon icon="icon-zhpt:icon-zhpt-close" />
          取消
        </a-button>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { ZhptUploadFile } from '/@/components/Zhpt';
  import { useMessage } from '/@/hooks/web/useMessage';

  defineOptions({ name: 'AnnouncementFeedback' });
  
  const { createMessage } = useMessage();
  const emit = defineEmits(['register', 'success']);

  interface State {
    announcementId: string;
    announcementTitle: string;
    receiver: string;
    materialName: string;
    feedbackContent: string;
    attachments: any[];
  }

  const state = reactive<State>({
    announcementId: '',
    announcementTitle: '',
    receiver: '系统管理员',
    materialName: '亿同API相关文档.docx',
    feedbackContent: '',
    attachments: [],
  });

  const [registerModal, { closeModal }] = useModalInner((data) => {
    // 重置表单
    state.announcementId = data.id || '';
    state.announcementTitle = data.title || '';
    state.feedbackContent = '';
    state.attachments = [];
  });

  // 填写材料
  function handleFillMaterial() {
    createMessage.info('填写材料功能待实现');
  }

  // 提交反馈
  function handleSubmit() {
    if (!state.feedbackContent.trim()) {
      createMessage.warning('请输入反馈信息');
      return;
    }

    // 这里调用反馈API
    createMessage.success('反馈提交成功');
    emit('success'); // 触发成功事件
    closeModal();
  }

  // 取消
  function handleCancel() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  .feedback-container {
    padding: 20px;

    .feedback-item {
      display: flex;
      margin-bottom: 20px;

      .label {
        min-width: 90px;
        color: #333;
        font-size: 14px;
        line-height: 32px;

        &.required::before {
          content: '*';
          color: #ff0000;
          margin-right: 4px;
        }
      }

      .value {
        flex: 1;
        color: #333;
        font-size: 14px;
        line-height: 32px;
      }

      .material-content {
        flex: 1;
        display: flex;
        align-items: center;
        gap: 10px;

        .material-link {
          padding: 0;
          color: #1890ff;
          
          :deep(.anticon) {
            margin-right: 5px;
          }
        }
      }

      .attachment-list {
        flex: 1;

        .attachment-item {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 5px 0;
          color: #666;
          font-size: 14px;

          :deep(.anticon) {
            color: #1890ff;
          }
        }
      }
    }

    .footer-btns {
      display: flex;
      justify-content: center;
      gap: 10px;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #e8e8e8;

      :deep(.anticon) {
        margin-right: 5px;
      }
    }
  }
</style>

