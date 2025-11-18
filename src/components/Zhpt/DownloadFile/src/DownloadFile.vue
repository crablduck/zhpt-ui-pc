<template>
  <div class="download-file-container" :class="$attrs.class">
    <a-button :disabled="disabled || !fileId" :loading="loading" @click="handleDownload">
      <DownloadOutlined v-if="showIcon" />
      {{ buttonText }}
    </a-button>
    <span v-if="fileName" class="file-name">{{ fileName }}</span>
  </div>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { Button as AButton } from 'ant-design-vue';
  import { DownloadOutlined } from '@ant-design/icons-vue';
  import { downloadFileProps } from './props';
  import { download } from '/@/api/common';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { downloadByData } from '/@/utils/file/download';

  defineOptions({ name: 'ZhptDownloadFile', inheritAttrs: false });
  const props = defineProps(downloadFileProps);
  const { createMessage } = useMessage();

  const loading = ref(false);

  async function handleDownload() {
    if (!props.fileId) {
      createMessage.warning('暂无文件可下载');
      return;
    }
    
    loading.value = true;
    try {
      const blob = await download(props.fileId);
      const filename = props.fileName || props.fileId;
      downloadByData(blob, filename);
      createMessage.success('下载成功');
    } catch (error) {
      console.error('下载失败:', error);
      createMessage.error('下载失败');
    } finally {
      loading.value = false;
    }
  }
</script>

<style lang="less" scoped>
  .download-file-container {
    display: inline-flex;
    align-items: center;
    gap: 8px;

    .file-name {
      color: #666;
      font-size: 14px;
      max-width: 200px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  }
</style>
