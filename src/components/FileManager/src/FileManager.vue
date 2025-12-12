<template>
  <div class="file-manager" :class="{ 'file-manager--simple': simple }">
    <!-- 上传按钮 -->
    <div class="file-manager__header" v-if="showUploadButton">
      <a-button
        :disabled="disabled || isLimitReached"
        @click="handleUploadClick"
        preIcon="icon-zhpt icon-zhpt-btn-upload">
        {{ buttonText }}
      </a-button>
      <a-button
        v-if="fileList.length > 1 && showDownload"
        type="link"
        @click="handleDownloadAll">
        <DownloadOutlined />
        全部下载
      </a-button>
    </div>

    <!-- 提示文本 -->
    <div class="file-manager__tip" v-if="tipText">
      {{ tipText }}
    </div>

    <!-- 文件列表 -->
    <div class="file-manager__list" v-if="showFileList && fileList.length > 0">
      <div
        class="file-manager__item"
        v-for="(file, index) in fileList"
        :key="file.fileId || index">
        <!-- 文件图标 -->
        <span class="file-manager__icon">
          <Icon :icon="getFileIcon(file.fileExtension || '')" />
        </span>

        <!-- 文件名 -->
        <a
          class="file-manager__name"
          :title="getFileDisplayName(file)"
          @click="handleFileClick(file)">
          {{ getFileDisplayName(file) }}
        </a>

        <!-- 操作按钮 -->
        <span class="file-manager__actions">
          <a-tooltip title="预览" v-if="showPreview && canPreviewFile(file)">
            <EyeOutlined @click="handlePreview(file)" />
          </a-tooltip>
          <a-tooltip title="下载" v-if="showDownload">
            <DownloadOutlined @click="handleDownload(file)" />
          </a-tooltip>
          <a-tooltip title="删除" v-if="showDelete && !disabled">
            <DeleteOutlined @click="handleDelete(index)" />
          </a-tooltip>
        </span>
      </div>
    </div>

    <!-- 文件上传器 -->
    <FileUploader
      ref="uploaderRef"
      :type="type"
      :accept="accept"
      :maxSize="maxSize"
      :autoClose="true"
      @success="handleUploadSuccess"
      @error="handleUploadError" />

    <!-- Foxit 文档预览器 -->
    <FoxitDocEditor
      ref="foxitEditorRef"
      @save="handleFoxitSave"
      @close="handleFoxitClose" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, unref, watch } from 'vue';
  import { Form } from 'ant-design-vue';
  import { EyeOutlined, DownloadOutlined, DeleteOutlined } from '@ant-design/icons-vue';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useGlobSetting } from '/@/hooks/setting';
  import { createImgPreview } from '/@/components/Preview/index';
  import { download as downloadFile } from '/@/api/common';
  import FileUploader from './FileUploader.vue';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import type { FileItem, FileManagerProps } from './types';
  import {
    getFileType,
    canPreview,
    isOfficeDocument,
    isImage,
    isPDF,
    formatFileSize,
    getFileIcon as getFileIconUtil,
  } from './utils/fileTypeDetector';
  import { isSideEditorAvailable, openSideEditor } from '/@/utils/sideEditorBus';

  defineOptions({ name: 'FileManager', inheritAttrs: false });

  // Props
  const props = withDefaults(defineProps<FileManagerProps>(), {
    type: 'annex',
    limit: 0,
    maxSize: 10,
    buttonText: '上传文件',
    showUploadButton: true,
    showFileList: true,
    showPreview: true,
    showDownload: true,
    showDelete: true,
    showFileSize: true,
    previewMode: 'modal',
    enableOfficePreview: true,
    disabled: false,
    simple: false,
  });

  // Emits
  const emit = defineEmits(['update:value', 'update:modelValue', 'change', 'preview', 'download', 'delete']);

  // Refs
  const uploaderRef = ref();
  const foxitEditorRef = ref();
  const fileList = ref<FileItem[]>([]);

  // Hooks
  const { createMessage } = useMessage();
  const globSetting = useGlobSetting();
  const formItemContext = Form.useInjectFormItemContext();

  // Computed
  const isLimitReached = computed(() => {
    return props.limit > 0 && fileList.value.length >= props.limit;
  });

  const apiUrl = computed(() => globSetting.apiUrl);

  // Watch
  watch(
    [() => props.value, () => props.modelValue],
    ([value, modelValue]) => {
      const val = value || modelValue;
      fileList.value = val && Array.isArray(val) ? val : [];
    },
    {
      deep: true,
      immediate: true,
    },
  );

  // Methods
  function getFileIcon(extension: string): string {
    return getFileIconUtil(extension);
  }

  function getFileDisplayName(file: FileItem): string {
    const name = file.name || file.fileName || '未知文件';
    if (props.showFileSize && file.fileSize) {
      return `${name} (${formatFileSize(file.fileSize)})`;
    }
    return name;
  }

  function canPreviewFile(file: FileItem): boolean {
    if (!file.fileExtension) return false;
    const fileType = getFileType(file.fileExtension);
    return canPreview(fileType);
  }

  function handleUploadClick() {
    if (isLimitReached.value) {
      createMessage.warning(`最多只能上传 ${props.limit} 个文件`);
      return;
    }
    uploaderRef.value?.open();
  }

  function handleUploadSuccess(file: FileItem) {
    if (isLimitReached.value) {
      createMessage.warning(`最多只能上传 ${props.limit} 个文件`);
      return;
    }
    fileList.value.push(file);
    updateValue();
  }

  function handleUploadError(error: Error) {
    createMessage.error(`上传失败：${error.message}`);
  }

  function handleFileClick(file: FileItem) {
    if (props.simple && canPreviewFile(file)) {
      handlePreview(file);
    }
  }

  async function handlePreview(file: FileItem) {
    emit('preview', file);

    if (!file.fileExtension) {
      createMessage.warning('无法识别文件类型');
      return;
    }

    // 图片预览
    if (isImage(file.fileExtension)) {
      // 优先使用 url，如果没有则使用 filePath
      let imageUrl = '';
      if (file.url) {
        imageUrl = `${apiUrl.value}${file.url}`;
      } else if (file.filePath) {
        // filePath 格式: WebAnnexFile/349057407209541/2025/xxx.jpg
        imageUrl = `${apiUrl.value}/api/file/Image/${file.filePath}`;
      }
      
      if (imageUrl) {
        createImgPreview({ imageList: [imageUrl] });
      } else {
        createMessage.warning('图片路径不存在，无法预览');
      }
      return;
    }

    // Office 文档预览
    if (props.enableOfficePreview && isOfficeDocument(file.fileExtension)) {
      if (!file.url && !file.filePath) {
        createMessage.warning('文件路径不存在，无法预览');
        return;
      }

      const filePath = file.filePath || file.url || '';
      
      // 如果右侧编辑器可用，优先使用右侧编辑器（一屏双审模式）
      if (isSideEditorAvailable()) {
        openSideEditor(filePath, { mode: 'view', title: file.name || file.fileName || '文档' });
        return;
      }
      
      // 否则使用弹窗模式
      foxitEditorRef.value?.open({
        mode: 'view',
        filePath: filePath,
        name: file.name || file.fileName || '文档',
      });
      return;
    }

    // PDF 预览 - 可以使用浏览器原生预览或 Foxit
    if (isPDF(file.fileExtension)) {
      if (!file.url && !file.filePath) {
        createMessage.warning('文件路径不存在，无法预览');
        return;
      }

      if (props.enableOfficePreview) {
        const filePath = file.filePath || file.url || '';
        
        // 如果右侧编辑器可用，优先使用右侧编辑器（一屏双审模式）
        if (isSideEditorAvailable()) {
          openSideEditor(filePath, { mode: 'view', title: file.name || file.fileName || 'PDF文档' });
          return;
        }
        
        // 使用 Foxit 预览
        foxitEditorRef.value?.open({
          mode: 'view',
          filePath: filePath,
          name: file.name || file.fileName || 'PDF文档',
        });
      } else {
        // 使用浏览器原生预览
        const pdfUrl = file.url ? `${apiUrl.value}${file.url}` : '';
        if (pdfUrl) {
          window.open(pdfUrl, '_blank');
        }
      }
      return;
    }

    createMessage.warning('该文件类型暂不支持预览');
  }

  async function handleDownload(file: FileItem) {
    emit('download', file);

    if (!file.fileId) {
      createMessage.warning('文件ID不存在，无法下载');
      return;
    }

    try {
      const blob = await downloadFile(file.fileId);
      
      // 创建下载链接
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = file.name || file.fileName || '文件';
      document.body.appendChild(link);
      link.click();
      
      // 清理
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      createMessage.success('下载成功');
    } catch (error: any) {
      createMessage.error(`下载失败：${error.message || '未知错误'}`);
    }
  }

  async function handleDownloadAll() {
    if (fileList.value.length === 0) {
      createMessage.warning('没有可下载的文件');
      return;
    }

    try {
      createMessage.loading('正在下载文件...', 0);
      
      // 逐个下载文件
      for (const file of fileList.value) {
        if (file.fileId) {
          try {
            const blob = await downloadFile(file.fileId);
            
            // 创建下载链接
            const url = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = file.name || file.fileName || '文件';
            document.body.appendChild(link);
            link.click();
            
            // 清理
            document.body.removeChild(link);
            window.URL.revokeObjectURL(url);
            
            // 延迟一下，避免浏览器阻止多个下载
            await new Promise(resolve => setTimeout(resolve, 500));
          } catch (error) {
            console.error(`下载文件 ${file.name} 失败:`, error);
          }
        }
      }
      
      createMessage.destroy();
      createMessage.success('全部下载完成');
    } catch (error: any) {
      createMessage.destroy();
      createMessage.error(`批量下载失败：${error.message || '未知错误'}`);
    }
  }

  function handleDelete(index: number) {
    const file = fileList.value[index];
    emit('delete', file);

    fileList.value.splice(index, 1);
    updateValue();
    
    // 确保上传器状态与文件列表同步
    // 如果上传器引用存在，重置其状态
    if (uploaderRef.value && typeof uploaderRef.value.resetUploader === 'function') {
      uploaderRef.value.resetUploader();
    }
  }

  function handleFoxitSave(data: any) {
    console.log('Foxit 文档保存:', data);
  }

  function handleFoxitClose() {
    console.log('Foxit 文档编辑器关闭');
  }

  function updateValue() {
    const value = unref(fileList);
    emit('update:value', value);
    emit('update:modelValue', value);
    emit('change', value);
    formItemContext.onFieldChange();
  }

  // Expose
  defineExpose({
    upload: handleUploadClick,
    getFileList: () => unref(fileList),
  });
</script>

<style lang="less" scoped>
  .file-manager {
    width: 100%;

    &__header {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-bottom: 12px;
    }

    &__tip {
      font-size: 12px;
      color: @text-color-secondary;
      margin-bottom: 12px;
      line-height: 1.5;
    }

    &__list {
      border: 1px solid @border-color-base;
      border-radius: 4px;
      padding: 8px;
    }

    &__item {
      display: flex;
      align-items: center;
      padding: 8px;
      border-radius: 4px;
      transition: background-color 0.3s;

      &:hover {
        background-color: @background-color-light;
      }

      & + & {
        margin-top: 4px;
      }
    }

    &__icon {
      flex-shrink: 0;
      font-size: 18px;
      color: @primary-color;
      margin-right: 8px;
    }

    &__name {
      flex: 1;
      overflow: hidden;
      color: @text-color;
      cursor: pointer;

      &:hover {
        color: @primary-color;
      }
    }

    &__actions {
      flex-shrink: 0;
      display: flex;
      align-items: center;
      gap: 12px;
      font-size: 16px;

      .anticon {
        cursor: pointer;
        transition: color 0.3s;

        &:hover {
          color: @primary-color;
        }
      }
    }

    // 简洁模式
    &--simple {
      .file-manager__list {
        border: none;
        padding: 0;
      }

      .file-manager__item {
        padding: 4px 0;

        &:hover {
          background-color: transparent;
        }
      }

      .file-manager__name {
        color: @primary-color;
        text-decoration: underline;
      }
    }
  }
</style>

