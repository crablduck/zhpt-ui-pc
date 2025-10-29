<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="反馈" :width="700" :showOkBtn="false" :showCancelBtn="false">
    <div class="feedback-container">
      <!-- 接收人 -->
      <div class="feedback-item">
        <span class="label">接收人：</span>
        <span class="value">{{ state.receiver }}</span>
      </div>

      <!-- 反馈材料 -->
      <div class="feedback-item" v-if="state.attachmentList && state.attachmentList.length > 0">
        <span class="label">反馈材料：</span>
        <div class="material-content">
          <div v-for="(material, index) in state.attachmentList" :key="index" class="material-item">
            <a-button type="link" class="material-link" @click="handleDownloadMaterial(material)">
              <Icon icon="icon-zhpt:icon-zhpt-file" />
              {{ material.name || material.fileName || material }}
            </a-button>
          </div>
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
        <div style="width: 100%; flex: 1">
          <FileManager
            style="width: 100%"
            v-model:value="state.attachments"
            type="annex"
            :limit="5"
            :maxSize="10"
            accept=".doc,.docx,.pdf,.xlsx,.xls,.jpg,.png"
            buttonText="上传附件"
            tipText="支持 Word、PDF、Excel、图片格式，单个文件不超过20MB，最多上传5个"
            :showPreview="true"
            :showDownload="true"
            :showDelete="true"
            :enableOfficePreview="true" />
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
  import { FileManager } from '/@/components/FileManager';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useUserStore } from '/@/store/modules/user';
  import { submitFeedbackApi, type BulletinFeedbackForm } from '../../../api/pub/announcement/announcement';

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
    attachmentList: any[]; // 反馈材料列表
    feedbackContent: string;
    attachments: any[]; // 用户上传的附件
    feedbackMaterials: string;
    feedbackId?: string; // 反馈记录ID，用于更新已有反馈
  }

  const state = reactive<State>({
    announcementId: '',
    announcementTitle: '',
    receiver: '系统管理员',
    receiverId: '',
    receiverName: '系统管理员',
    attachmentList: [], // 反馈材料列表
    feedbackContent: '',
    attachments: [], // 用户上传的附件
    feedbackMaterials: '',
    feedbackId: undefined,
  });

  const [registerModal, { closeModal }] = useModalInner(data => {
    // 重置表单
    state.announcementId = data.id || '';
    state.announcementTitle = data.title || '';
    state.feedbackId = data.feedbackId; // 如果有，表示编辑已有反馈
    state.attachmentList = []; // 清空反馈材料
    state.feedbackContent = data.feedbackContent || ''; // 回填反馈内容
    state.attachments = data.attachmentList || []; // 回填附件列表

    // 设置接收人信息（公告发布人）
    state.receiverId = data.userId || '';
    state.receiverName = data.draftUser || '';
    state.receiver = data.draftUser || '系统管理员';
  });

  // 提交反馈
  async function handleSubmit() {
    if (!state.feedbackContent.trim()) {
      createMessage.warning('请输入反馈信息');
      return;
    }

    try {
      const userInfo = userStore.getUserInfo;

      // 从 FileManager 组件获取附件的 fileId 列表
      const attachmentFileIds =
        state.attachments && Array.isArray(state.attachments)
          ? state.attachments
              .map(file => file.fileId)
              .filter(Boolean)
              .join(',')
          : '';

      // 获取附件名称列表
      const attachmentNames =
        state.attachments && Array.isArray(state.attachments)
          ? state.attachments
              .map(file => file.name || file.fileName)
              .filter(Boolean)
              .join(',')
          : '';

      // 构造反馈数据
      const feedbackData: BulletinFeedbackForm = {
        bulletinId: state.announcementId,
        receiverId: state.receiverId, // 接收人ID（公告发布人的userId）
        receiverName: state.receiverName, // 接收人姓名（公告发布人的draftUser）
        feedbackUserId: userInfo.userId || '', // 反馈人ID（当前用户的userId）
        feedbackUserName: userInfo.userName || '', // 反馈人姓名（当前用户的userName）
        feedbackContent: state.feedbackContent,
        feedbackMaterials:
          state.feedbackMaterials ||
          JSON.stringify({
            materials: state.attachmentList.map(item => item.name || item.fileName || item).join(','),
          }),
        feedbackSource: 'manual', // 手动反馈
        attachment: attachmentFileIds,
        attachmentInfo: attachmentNames,
      };

      // 如果有反馈ID，表示是更新已有反馈
      if (state.feedbackId) {
        feedbackData.id = state.feedbackId;
      }

      await submitFeedbackApi(feedbackData);
      createMessage.success('反馈提交成功');
      emit('success'); // 触发成功事件
      closeModal();
    } catch (error) {
      createMessage.error('反馈提交失败');
    }
  }

  // 下载反馈材料
  function handleDownloadMaterial(material: any) {
    try {
      let downloadUrl = '';
      let fileName = '';

      if (typeof material === 'string') {
        // 如果是字符串，直接作为文件名和下载链接
        fileName = material;
        downloadUrl = material;
      } else if (material && typeof material === 'object') {
        // 如果是对象，提取 name 和 url
        fileName = material.name || material.fileName || '反馈材料';
        downloadUrl = material.url || material.downloadUrl || material.path || material.name;
      }

      if (!downloadUrl) {
        createMessage.warning('材料下载链接不存在');
        return;
      }

      // 创建下载链接
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      link.target = '_blank';

      // 触发下载
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      createMessage.success(`开始下载：${fileName}`);
    } catch (error) {
      createMessage.error('下载失败，请稍后重试');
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

        .material-item {
          margin-bottom: 8px;

          &:last-child {
            margin-bottom: 0;
          }

          .material-link {
            padding: 4px 8px;
            color: #3772ff;
            border: 1px solid #d9d9d9;
            border-radius: 4px;
            background-color: #fafafa;
            transition: all 0.2s ease;

            &:hover {
              background-color: #e6f7ff;
              border-color: #3772ff;
            }

            :deep(.anticon) {
              margin-right: 5px;
            }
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
            color: #3772ff;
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
