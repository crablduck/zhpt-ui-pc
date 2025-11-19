<template>
  <div class="download-file-container" :class="$attrs.class">
    <!-- 单文件模式 -->
    <template v-if="!multiple">
      <a-button :disabled="disabled || !fileId" :loading="loading" @click="handleDownload">
        <DownloadOutlined v-if="showIcon" />
        {{ buttonText }}
      </a-button>
      <span v-if="fileName" class="file-name">{{ fileName }}</span>
    </template>

    <!-- 多文件模式 -->
    <template v-else>
      <a-button v-if="showDownloadAll && fileList.length > 0" :loading="downloadingAll" @click="handleDownloadAll">
        <DownloadOutlined v-if="showIcon" />
        {{ buttonText }}
      </a-button>
      
      <div v-if="showList && fileList.length > 0" class="file-list">
        <div v-for="(file, index) in fileList" :key="file.fileId || index" class="file-item">
          <span class="file-item-name" :title="file.fileName">{{ file.fileName || `文件${index + 1}` }}</span>
          <a-button type="link" size="small" :loading="downloadingIndex === index" @click="handleDownloadSingle(file, index)">
            <DownloadOutlined /> 下载
          </a-button>
        </div>
      </div>
      
      <div v-if="fileList.length === 0" class="empty-tip">暂无文件</div>
    </template>
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { Button as AButton } from 'ant-design-vue';
  import { DownloadOutlined } from '@ant-design/icons-vue';
  import { downloadFileProps } from './props';
  import { download } from '/@/api/common';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { downloadByData } from '/@/utils/file/download';
  import JSZip from 'jszip';

  defineOptions({ name: 'ZhptDownloadFile', inheritAttrs: false });
  const props = defineProps(downloadFileProps);
  const { createMessage } = useMessage();

  const loading = ref(false);
  const downloadingAll = ref(false);
  const downloadingIndex = ref<number>(-1);

  // 文件列表：优先使用 files，如果为空则用单文件 fileId
  const fileList = computed(() => {
    if (props.files && props.files.length > 0) {
      return props.files;
    }
    if (props.fileId) {
      return [{ fileId: props.fileId, fileName: props.fileName }];
    }
    return [];
  });

  // 单文件下载（兼容旧版）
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

  // 下载单个文件
  async function handleDownloadSingle(file: { fileId: string; fileName?: string }, index: number) {
    if (!file.fileId) {
      createMessage.warning('文件ID不存在');
      return;
    }

    downloadingIndex.value = index;
    try {
      const blob = await download(file.fileId);
      const filename = file.fileName || file.fileId;
      downloadByData(blob, filename);
      createMessage.success('下载成功');
    } catch (error) {
      console.error('下载失败:', error);
      createMessage.error('下载失败');
    } finally {
      downloadingIndex.value = -1;
    }
  }

  // 批量下载（打包成zip）
  async function handleDownloadAll() {
    if (fileList.value.length === 0) {
      createMessage.warning('暂无文件可下载');
      return;
    }

    downloadingAll.value = true;
    const hideLoading = createMessage.loading('正在打包下载，请稍候...', 0);

    try {
      const zip = new JSZip();

      // 依次下载每个文件并添加到压缩包
      for (let i = 0; i < fileList.value.length; i++) {
        const file = fileList.value[i];
        try {
          const blob = await download(file.fileId);
          const fileName = file.fileName || `文件${i + 1}`;
          zip.file(fileName, blob);
        } catch (error) {
          console.error(`下载文件 ${file.fileName} 失败:`, error);
          createMessage.error(`下载文件 ${file.fileName} 失败`);
        }
      }

      // 生成zip文件并下载
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      const zipName = `附件打包_${new Date().getTime()}.zip`;
      downloadByData(zipBlob, zipName);

      createMessage.success(`成功打包下载 ${fileList.value.length} 个文件！`);
    } catch (error) {
      console.error('打包下载失败:', error);
      createMessage.error('打包下载失败，请重试');
    } finally {
      hideLoading();
      downloadingAll.value = false;
    }
  }
</script>

<style lang="less" scoped>
  .download-file-container {
    display: inline-block;
    width: 100%;

    .file-name {
      color: #666;
      font-size: 14px;
      margin-left: 8px;
      max-width: 200px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .file-list {
      margin-top: 8px;
      border: 1px solid #d9d9d9;
      border-radius: 4px;
      max-height: 300px;
      overflow-y: auto;

      .file-item {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 8px 12px;
        border-bottom: 1px solid #f0f0f0;
        transition: background-color 0.3s;

        &:last-child {
          border-bottom: none;
        }

        &:hover {
          background-color: #f5f5f5;
        }

        .file-item-name {
          flex: 1;
          color: #333;
          font-size: 14px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          margin-right: 12px;
        }
      }
    }

    .empty-tip {
      color: #999;
      font-size: 14px;
      text-align: center;
      padding: 20px;
    }
  }
</style>
