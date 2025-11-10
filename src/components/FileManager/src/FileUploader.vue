<template>
  <BasicModal
    @register="registerModal"
    title="上传文件"
    :width="600"
    @ok="handleOk">
    <a-upload-dragger
      v-model:file-list="uploadFileList"
      :before-upload="beforeUpload"
      :custom-request="customRequest"
      :accept="accept"
      :multiple="true"
      @change="handleChange">
      <p class="ant-upload-drag-icon">
        <InboxOutlined />
      </p>
      <p class="ant-upload-text">点击或拖拽文件到此区域上传</p>
      <p class="ant-upload-hint" v-if="accept">
        支持的文件类型：{{ accept }}
      </p>
      <p class="ant-upload-hint" v-if="maxSize">
        单个文件大小不超过 {{ maxSize }}MB
      </p>
    </a-upload-dragger>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, onBeforeUnmount } from 'vue';
  import { InboxOutlined } from '@ant-design/icons-vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { upload } from '/@/api/common';
  import type { FileItem } from './types';

  interface FileUploaderProps {
    type?: string;
    accept?: string;
    maxSize?: number; // MB
    autoClose?: boolean; // 上传成功后自动关闭
  }

  const props = withDefaults(defineProps<FileUploaderProps>(), {
    type: 'annex',
    maxSize: 10,
    autoClose: false,
  });

  const emit = defineEmits(['success', 'error']);

  const { createMessage } = useMessage();
  const uploadFileList = ref<any[]>([]);
  const uploadedFiles = ref<FileItem[]>([]);
  const autoCloseTimer = ref<NodeJS.Timeout | null>(null);

  const [registerModal, { setModalProps, closeModal }] = useModalInner(() => {
    // 重置状态
    resetUploader();
  });

  // 重置上传器状态
  function resetUploader() {
    uploadFileList.value = [];
    uploadedFiles.value = [];
    // 清除自动关闭定时器
    if (autoCloseTimer.value) {
      clearTimeout(autoCloseTimer.value);
      autoCloseTimer.value = null;
    }
  }

  function open() {
    // 打开前先重置状态
    resetUploader();
    setModalProps({ visible: true });
  }

  function close() {
    closeModal();
    // 关闭后也重置状态，确保下次打开时是全新的
    resetUploader();
  }

  function beforeUpload(file: File) {
    // 检查文件大小
    if (props.maxSize && file.size > props.maxSize * 1024 * 1024) {
      createMessage.error(`文件 ${file.name} 大小超过 ${props.maxSize}MB`);
      return false;
    }

    // 检查文件类型
    if (props.accept) {
      const acceptTypes = props.accept.split(',').map(type => type.trim());
      const fileExt = '.' + file.name.split('.').pop()?.toLowerCase();
      const fileMimeType = file.type;

      const isAccepted = acceptTypes.some(type => {
        if (type.startsWith('.')) {
          return fileExt === type.toLowerCase();
        }
        if (type.includes('*')) {
          const prefix = type.split('/')[0];
          return fileMimeType.startsWith(prefix);
        }
        return fileMimeType === type;
      });

      if (!isAccepted) {
        createMessage.error(`文件 ${file.name} 类型不支持`);
        return false;
      }
    }

    return true;
  }

  async function customRequest(options: any) {
    const { file, onSuccess, onError, onProgress } = options;

    try {
      // 模拟进度
      onProgress({ percent: 10 });

      // 调用上传 API
      const res = await upload(file);

      onProgress({ percent: 100 });

      if (res.data) {
        // 构建文件对象
        const fileItem: FileItem = {
          fileId: res.data.fileId || res.data.id || '',
          name: file.name,
          fileName: file.name,
          fileExtension: file.name.split('.').pop() || '',
          fileSize: file.size,
          url: res.data.url || '',
          filePath: res.data.filePath ? `${res.data.filePath}${res.data.fileName}` : '',
          uploadTime: new Date().toISOString(),
        };

        uploadedFiles.value.push(fileItem);
        onSuccess(res.data, file);
      } else {
        throw new Error('上传失败：服务器返回数据异常');
      }
    } catch (error: any) {
      console.error('文件上传失败:', error);
      onError(error);
      createMessage.error(`文件 ${file.name} 上传失败：${error.message || '未知错误'}`);
    }
  }

  // 检查所有文件是否都已完成上传（成功或失败）
  function checkAllFilesCompleted() {
    if (!props.autoClose) return false;
    
    // 如果没有文件，不自动关闭
    if (uploadFileList.value.length === 0) return false;
    
    // 检查所有文件是否都已完成（done 或 error）
    const allCompleted = uploadFileList.value.every(
      (file: any) => file.status === 'done' || file.status === 'error'
    );
    
    return allCompleted;
  }

  function handleChange(info: any) {
    const { file } = info;
    
    if (file.status === 'done') {
      createMessage.success(`文件 ${file.name} 上传成功`);
    } else if (file.status === 'error') {
      createMessage.error(`文件 ${file.name} 上传失败`);
    }
    
    // 如果开启自动关闭，检查所有文件是否都已完成
    if (props.autoClose) {
      // 清除之前的定时器
      if (autoCloseTimer.value) {
        clearTimeout(autoCloseTimer.value);
        autoCloseTimer.value = null;
      }
      
      // 延迟检查，确保状态已更新
      autoCloseTimer.value = setTimeout(() => {
        if (checkAllFilesCompleted()) {
          // 所有文件都已完成，自动关闭
          handleOk();
        }
      }, 500); // 延迟500ms让用户看到成功消息
    }
  }

  function handleOk() {
    // 返回上传成功的文件
    uploadedFiles.value.forEach(file => {
      emit('success', file);
    });
    close();
  }

  // 组件卸载时清理定时器
  onBeforeUnmount(() => {
    if (autoCloseTimer.value) {
      clearTimeout(autoCloseTimer.value);
      autoCloseTimer.value = null;
    }
  });

  defineExpose({
    open,
    close,
    resetUploader, // 暴露重置方法，允许外部主动重置
  });
</script>

<style lang="less" scoped>
  :deep(.ant-upload-drag) {
    background: @background-color-light;
  }

  :deep(.ant-upload-hint) {
    color: @text-color-secondary;
    font-size: 12px;
  }
</style>

