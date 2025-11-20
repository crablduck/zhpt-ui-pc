<template>
  <a-form-item label="模式">
    <a-radio-group v-model:value="activeData.multiple">
      <a-radio :value="false">单文件</a-radio>
      <a-radio :value="true">多文件</a-radio>
    </a-radio-group>
  </a-form-item>

  <!-- 单文件模式 -->
  <template v-if="!activeData.multiple">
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
  </template>

  <!-- 多文件模式 -->
  <template v-else>
    <a-form-item label="上传文件">
      <a-upload
        :file-list="multiFileList"
        :before-upload="handleUpload"
        :customRequest="customUploadMulti"
        :multiple="true"
        @remove="handleRemove">
        <a-button :loading="uploading">
          <UploadOutlined />
          选择文件（可多选）
        </a-button>
      </a-upload>
    </a-form-item>
    <a-form-item label="显示文件列表">
      <a-switch v-model:checked="activeData.showList" />
    </a-form-item>
    <a-form-item label="显示打包下载">
      <a-switch v-model:checked="activeData.showDownloadAll" />
    </a-form-item>
  </template>

  <a-form-item label="按钮文字">
    <a-input v-model:value="activeData.buttonText" placeholder="请输入" />
  </a-form-item>
  <a-form-item label="显示图标">
    <a-switch v-model:checked="activeData.showIcon" />
  </a-form-item>
</template>

<script lang="ts" setup>
  import { ref, computed, watch } from 'vue';
  import { UploadOutlined, CheckCircleOutlined } from '@ant-design/icons-vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { upload } from '/@/api/common';

  defineOptions({ inheritAttrs: false });
  const props = defineProps(['activeData']);
  const { createMessage } = useMessage();

  const uploading = ref(false);
  const fileList = ref([]);

  // 多文件列表
  const multiFileList = computed(() => {
    if (!props.activeData.files || !Array.isArray(props.activeData.files)) {
      return [];
    }
    return props.activeData.files.map((file, index) => ({
      uid: file.fileId || index,
      name: file.fileName || `文件${index + 1}`,
      status: 'done',
      url: '#',
    }));
  });

  // 监听模式切换，初始化数据
  watch(() => props.activeData.multiple, (isMultiple) => {
    if (isMultiple) {
      if (!props.activeData.files) {
        props.activeData.files = [];
      }
    }
  });

  function handleUpload(file: File) {
    // 文件大小限制 50MB
    const isLt50M = file.size / 1024 / 1024 < 50;
    if (!isLt50M) {
      createMessage.error('文件大小不能超过50MB');
      return false;
    }
    return true;
  }

  // 单文件上传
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

  // 多文件上传
  async function customUploadMulti(options: any) {
    const { file, onSuccess, onError } = options;
    
    uploading.value = true;
    try {
      const response = await upload(file);
      if (response.code === 200) {
        const fileId = response.data.fileId;
        const originalName = response.data.originalName || file.name;
        
        // 添加到文件列表
        if (!props.activeData.files) {
          props.activeData.files = [];
        }
        props.activeData.files.push({
          fileId: fileId,
          fileName: originalName,
        });
        
        createMessage.success('上传成功');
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

  // 移除文件
  function handleRemove(file: any) {
    if (props.activeData.files && Array.isArray(props.activeData.files)) {
      const index = props.activeData.files.findIndex(f => f.fileId === file.uid);
      if (index > -1) {
        props.activeData.files.splice(index, 1);
      }
    }
  }
</script>
