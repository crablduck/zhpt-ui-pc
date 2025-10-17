<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="反馈" :width="600" :showOkBtn="false" :showCancelBtn="false">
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
            {{ state.materialName }}
          </a-button>
        </div>
      </div>

      <!-- 反馈信息 -->
      <div class="feedback-item">
        <span class="label required">反馈信息：</span>
        <a-textarea v-model:value="state.feedbackContent" :rows="6" placeholder="请输入反馈信息" style="width: 100%" />
      </div>

      <!-- 附件 -->
      <div class="feedback-item">
        <span class="label">附件：</span>
        <ZhptUploadFile v-model:value="state.attachments" :maxCount="5" :maxSize="20" accept=".doc,.docx,.pdf,.xlsx,.xls,.jpg,.png" />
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
        <a-button type="primary" preIcon="icon-zhpt icon-zhpt-success" @click="handleSubmit"> 发送 </a-button>
        <a-button preIcon="icon-zhpt icon-zhpt-fail" @click="handleCancel"> 取消 </a-button>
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
  import { useUserStore } from '/@/store/modules/user';
  import { submitFeedbackApi, type BulletinFeedbackForm } from '/@/api/system/announcement';

  defineOptions({ name: 'AnnouncementFeedback' });

  const { createMessage } = useMessage();
  const userStore = useUserStore();
  const emit = defineEmits(['register', 'success']);

  interface State {
    announcementId: string;
    announcementTitle: string;
    receiver: string;
    receiverId: string;
    receiverName: string;
    materialName: string;
    feedbackContent: string;
    attachments: any[];
    feedbackMaterials: string;
  }

  const state = reactive<State>({
    announcementId: '',
    announcementTitle: '',
    receiver: '系统管理员',
    receiverId: '',
    receiverName: '系统管理员',
    materialName: '亿同API相关文档.docx',
    feedbackContent: '',
    attachments: [],
    feedbackMaterials: '',
  });

  const [registerModal, { closeModal }] = useModalInner(data => {
    // 重置表单
    state.announcementId = data.id || '';
    state.announcementTitle = data.title || '';
    state.feedbackContent = '';
    state.attachments = [];
  });

  // 提交反馈
  async function handleSubmit() {
    if (!state.feedbackContent.trim()) {
      createMessage.warning('请输入反馈信息');
      return;
    }

    try {
      const userInfo = userStore.getUserInfo;
      
      // 构造反馈数据，根据接口文档
      const feedbackData: BulletinFeedbackForm = {
        bulletinId: state.announcementId,
        receiverId: state.receiverId || userInfo.userId || '',
        receiverName: state.receiverName || userInfo.userName || '系统管理员',
        feedbackContent: state.feedbackContent,
        feedbackMaterials: state.feedbackMaterials || JSON.stringify({ materials: state.materialName }),
        feedbackSource: 'manual', // 手动反馈
        attachment: state.attachments ? JSON.stringify(state.attachments) : '',
        attachmentInfo: state.attachments ? state.attachments.map(f => f.name).join(',') : '',
      };

      const res = await submitFeedbackApi(feedbackData);
      createMessage.success('反馈提交成功');
      emit('success'); // 触发成功事件
      closeModal();
    } catch (error) {
      createMessage.error('反馈提交失败');
    }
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
