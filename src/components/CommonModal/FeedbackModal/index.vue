<template>
  <BasicModal 
    v-bind="$attrs" 
    @register="registerModal" 
    title="反馈" 
    :width="700" 
    :showOkBtn="false" 
    :showCancelBtn="false">
    <div class="feedback-container">
      <!-- 接收人 -->
      <div class="feedback-item">
        <span class="label">接收人：</span>
        <span class="value">{{ state.receiver }}</span>
      </div>

      <!-- 反馈材料(可选) -->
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
        <a-textarea 
          v-model:value="state.feedbackContent" 
          :rows="6" 
          placeholder="请输入反馈信息" 
          :maxlength="500"
          show-count
          style="width: 100%" />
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
            :maxSize="20"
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

  defineOptions({ name: 'CommonFeedbackModal' });

  const { createMessage } = useMessage();
  const emit = defineEmits(['register', 'confirm']);

  interface State {
    detailId: string; // 传阅明细ID等
    bizId: string; // 业务ID(公告ID、传阅ID等)
    bizTitle: string; // 业务标题
    receiver: string; // 接收人
    receiverId: string;
    receiverName: string;
    attachmentList: any[]; // 反馈材料列表
    feedbackContent: string;
    attachments: any[]; // 用户上传的附件
    feedbackId?: string; // 反馈记录ID，用于更新已有反馈
  }

  const state = reactive<State>({
    detailId: '',
    bizId: '',
    bizTitle: '',
    receiver: '',
    receiverId: '',
    receiverName: '',
    attachmentList: [],
    feedbackContent: '',
    attachments: [],
    feedbackId: undefined,
  });

  const [registerModal, { closeModal }] = useModalInner(data => {
    // 重置表单
    state.detailId = data.detailId || data.bizId || data.id || '';
    state.bizId = data.bizId || data.id || '';
    state.bizTitle = data.bizTitle || data.title || '';
    state.feedbackId = data.feedbackId;
    state.attachmentList = data.attachmentList || [];
    state.feedbackContent = data.feedbackContent || '';
    state.attachments = data.attachments || [];
    
    // 设置接收人信息
    state.receiverId = data.userId || data.receiverId || '';
    state.receiverName = data.draftUser || data.receiverName || data.initiator || '';
    state.receiver = data.draftUser || data.receiverName || data.initiator || '系统管理员';
  });

  // 提交反馈
  function handleSubmit() {
    if (!state.feedbackContent.trim()) {
      createMessage.warning('请输入反馈信息');
      return;
    }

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
    const feedbackData = {
      detailId: state.detailId,
      bizId: state.bizId,
      feedbackId: state.feedbackId,
      receiverId: state.receiverId,
      receiverName: state.receiverName,
      feedbackContent: state.feedbackContent,
      attachment: attachmentFileIds,
      attachmentInfo: attachmentNames,
      attachments: state.attachments,
    };

    emit('confirm', feedbackData);
    closeModal();
  }

  // 下载反馈材料
  function handleDownloadMaterial(material: any) {
    try {
      let downloadUrl = '';
      let fileName = '';

      if (typeof material === 'string') {
        fileName = material;
        downloadUrl = material;
      } else if (material && typeof material === 'object') {
        fileName = material.name || material.fileName || '反馈材料';
        downloadUrl = material.url || material.downloadUrl || material.path || material.name;
      }

      if (!downloadUrl) {
        createMessage.warning('材料下载链接不存在');
        return;
      }

      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = fileName;
      link.target = '_blank';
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

