<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="反馈" :width="600" @ok="handleSubmit">
    <div class="feedback-modal">
      <!-- 接收人 -->
      <div class="form-item">
        <label class="form-label">接收人:</label>
        <div class="receiver-name">{{ receiverName }}</div>
      </div>

      <!-- 反馈信息 -->
      <div class="form-item">
        <label class="form-label required">反馈信息:</label>
        <a-textarea v-model:value="feedbackContent" placeholder="请输入反馈信息" :rows="6" :maxlength="500" show-count />
      </div>

      <!-- 附件 -->
      <div class="form-item">
        <label class="form-label">附件:</label>
        <a-upload v-model:file-list="fileList" :before-upload="beforeUpload" :max-count="1" @remove="handleRemove">
          <a-button>
            <Icon icon="ant-design:upload-outlined" />
            点击上传
          </a-button>
        </a-upload>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { uploadFile } from '/@/api/extend/knowledge';
  import { defHttp } from '/@/utils/http/axios';

  const emit = defineEmits(['success', 'register']);
  const { createMessage } = useMessage();

  const receiverName = ref('');
  const feedbackContent = ref('');
  const fileList = ref<any[]>([]);
  const uploadedFileInfo = ref<any>(null);

  // 反馈数据
  const feedbackData = ref({
    relationType: 'MAIL',
    relationId: '',
    receiverId: '',
    receiverName: '',
  });

  const [registerModal, { setModalProps, closeModal }] = useModalInner(data => {
    // 重置表单
    feedbackContent.value = '';
    fileList.value = [];
    uploadedFileInfo.value = null;

    // 设置数据
    if (data) {
      receiverName.value = data.receiverName || '';
      feedbackData.value = {
        relationType: 'MAIL',
        relationId: data.mailId || '',
        receiverId: data.senderId || '',
        receiverName: data.receiverName || '',
      };
    }
  });

  const beforeUpload = async (file: File) => {
    try {
      setModalProps({ confirmLoading: true });

      // 调用上传接口
      const res = await uploadFile(file);

      if (res.data) {
        uploadedFileInfo.value = res.data;

        // 更新文件列表显示
        fileList.value = [
          {
            uid: res.data.fileId || '-1',
            name: res.data.originalName || file.name,
            status: 'done',
            url: res.data.filePath || '',
          },
        ];

        createMessage.success('文件上传成功');
      }
    } catch (error) {
      console.error('文件上传失败:', error);
      createMessage.error('文件上传失败');
      fileList.value = [];
      uploadedFileInfo.value = null;
    } finally {
      setModalProps({ confirmLoading: false });
    }

    return false; // 阻止自动上传
  };

  const handleRemove = () => {
    fileList.value = [];
    uploadedFileInfo.value = null;
  };

  const handleSubmit = async () => {
    // 验证必填项
    if (!feedbackContent.value.trim()) {
      createMessage.warning('请输入反馈信息');
      return;
    }

    try {
      setModalProps({ confirmLoading: true });

      // 构建提交参数
      const params: any = {
        relationType: feedbackData.value.relationType,
        relationId: feedbackData.value.relationId,
        receiverId: feedbackData.value.receiverId,
        receiverName: feedbackData.value.receiverName,
        feedbackContent: feedbackContent.value.trim(),
      };

      // 如果有上传附件，添加附件信息
      if (uploadedFileInfo.value) {
        params.attachment = uploadedFileInfo.value.fileId;
        params.attachmentInfo = uploadedFileInfo.value;
      }

      // 调用提交接口
      await defHttp.post({
        url: '/api/pub/common/feedback/submitFeedback',
        data: params,
      });

      createMessage.success('反馈提交成功！');
      closeModal();
      emit('success');
    } catch (error) {
      console.error('提交反馈失败:', error);
      createMessage.error('提交反馈失败，请重试');
    } finally {
      setModalProps({ confirmLoading: false });
    }
  };
</script>

<style lang="less" scoped>
  .feedback-modal {
    padding: 20px 0;

    .form-item {
      margin-bottom: 20px;

      .form-label {
        display: block;
        margin-bottom: 8px;
        font-size: 14px;
        color: #262626;
        font-weight: 500;

        &.required::before {
          content: '*';
          color: #ff4d4f;
          margin-right: 4px;
        }
      }

      .receiver-name {
        font-size: 14px;
        color: #595959;
        padding: 8px 0;
      }
    }
  }
</style>
