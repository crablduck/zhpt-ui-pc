<template>
  <a-form-item label="上传文件">
    <a-upload
      :file-list="fileList"
      :before-upload="handleUpload"
      :customRequest="customUpload">
      <a-button :loading="uploading">
        <UploadOutlined />
        选择文件
      </a-button>
    </a-upload>
    <div v-if="activeData.fileId" style="margin-top: 8px; color: #52c41a">
      <CheckCircleOutlined /> 已上传文件
    </div>
  </a-form-item>
  <a-form-item label="文件名">
    <a-input v-model:value="activeData.fileName" placeholder="用户看到的文件名" />
  </a-form-item>
  <a-form-item label="按钮文字">
    <a-input v-model:value="activeData.buttonText" placeholder="请输入" />
  </a-form-item>
  <a-form-item label="显示图标">
    <a-switch v-model:checked="activeData.showIcon" />
  </a-form-item>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { UploadOutlined, CheckCircleOutlined } from '@ant-design/icons-vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { upload } from '/@/api/common';

  defineOptions({ inheritAttrs: false });
  const props = defineProps(['activeData']);
  const { createMessage } = useMessage();

  const uploading = ref(false);
  const fileList = ref([]);

  function handleUpload(file: File) {
    // 文件大小限制 50MB
    const isLt50M = file.size / 1024 / 1024 < 50;
    if (!isLt50M) {
      createMessage.error('文件大小不能超过50MB');
      return false;
    }
    return true;
  }

  async function customUpload(options: any) {
    const { file, onSuccess, onError } = options;
    
    uploading.value = true;
    try {
      const response = await upload(file);
      if (response.code === 200) {
        const fileId = response.data.fileId;
        const originalName = response.data.originalName;
        props.activeData.fileId = fileId;
        // 如果没有设置文件名，使用服务器返回的原始文件名
        if (!props.activeData.fileName) {
          props.activeData.fileName = originalName || file.name;
        }
        createMessage.success('上传成功');
        fileList.value = [];
        onSuccess(response, file);
      } else {
        createMessage.error(response.msg || '上传失败');
        onError(new Error(response.msg || '上传失败'));
      }
    } catch (error) {
      console.error('上传失败:', error);
      createMessage.error('上传失败');
      onError(error);
    } finally {
      uploading.value = false;
    }
  }
</script>
