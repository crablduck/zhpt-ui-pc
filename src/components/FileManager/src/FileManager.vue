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
          <Icon :icon="getFileIcon(getExtension(file))" />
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
          <a-tooltip title="编辑" v-if="showEdit && canEditFile(file)">
            <FormOutlined @click="handleEdit(file, index)" />
          </a-tooltip>
          <a-tooltip title="重命名" v-if="showRename">
            <EditOutlined @click="handleRename(file, index)" />
          </a-tooltip>
          <a-tooltip title="下载" v-if="showDownload">
            <DownloadOutlined @click="handleDownload(file)" />
          </a-tooltip>
          <a-tooltip title="删除" v-if="showDelete">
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
  import { ref, computed, unref, watch, h } from 'vue';
  import { Form, Modal } from 'ant-design-vue';
  import { EyeOutlined, DownloadOutlined, DeleteOutlined, EditOutlined, FormOutlined } from '@ant-design/icons-vue';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useGlobSetting } from '/@/hooks/setting';
  import { createImgPreview } from '/@/components/Preview/index';
  import { download as downloadFile, renameFile } from '/@/api/common';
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
    showRename: false,
    showEdit: false,
    previewMode: 'modal',
    enableOfficePreview: true,
    previewWatermark: false,
    disabled: false,
    simple: false,
  });

  // Emits
  const emit = defineEmits(['update:value', 'update:modelValue', 'change', 'preview', 'download', 'delete', 'rename', 'edit', 'editSave']);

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
  // 从文件对象中获取扩展名
  function getExtension(file: FileItem): string {
    if (file.fileExtension) return file.fileExtension;
    const fileName = file.name || file.fileName || '';
    const lastDotIndex = fileName.lastIndexOf('.');
    return lastDotIndex > 0 ? fileName.substring(lastDotIndex + 1) : '';
  }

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
    // 优先使用 fileExtension，如果没有则从文件名中提取
    let ext = file.fileExtension;
    if (!ext) {
      const fileName = file.name || file.fileName || '';
      const lastDotIndex = fileName.lastIndexOf('.');
      ext = lastDotIndex > 0 ? fileName.substring(lastDotIndex + 1) : '';
    }
    if (!ext) return false;
    const fileType = getFileType(ext);
    return canPreview(fileType);
  }

  // 判断文件是否可编辑（仅支持 Office 文档）
  function canEditFile(file: FileItem): boolean {
    const ext = getExtension(file);
    if (!ext) return false;
    return isOfficeDocument(ext);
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
        // 如果需要水印预览，使用带水印的接口
        const imageApi = props.previewWatermark ? '/api/file/ImageWatermark/' : '/api/file/Image/';
        imageUrl = `${apiUrl.value}${imageApi}${file.filePath}`;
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
        openSideEditor(filePath, {
          mode: 'view',
          title: file.name || file.fileName || '文档',
          watermark: props.previewWatermark,
          source: 'attachment', // 标记为附件，避免保存时影响正文
        });
        return;
      }

      // 否则使用弹窗模式
      foxitEditorRef.value?.open({
        mode: 'view',
        filePath: filePath,
        name: file.name || file.fileName || '文档',
        watermark: props.previewWatermark,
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
          openSideEditor(filePath, {
            mode: 'view',
            title: file.name || file.fileName || 'PDF文档',
            watermark: props.previewWatermark,
            source: 'attachment', // 标记为附件，避免保存时影响正文
          });
          return;
        }

        // 使用 Foxit 预览
        foxitEditorRef.value?.open({
          mode: 'view',
          filePath: filePath,
          name: file.name || file.fileName || 'PDF文档',
          watermark: props.previewWatermark,
        });
      } else {
        // 使用浏览器原生预览（不支持水印）
        const pdfUrl = file.url ? `${apiUrl.value}${file.url}` : '';
        if (pdfUrl) {
          if (props.previewWatermark) {
            createMessage.warning('浏览器原生预览不支持水印，请启用Office预览');
          }
          window.open(pdfUrl, '_blank');
        }
      }
      return;
    }

    createMessage.warning('该文件类型暂不支持预览');
  }

  // 当前正在编辑的文件索引
  const editingFileIndex = ref<number>(-1);

  // 编辑文件（仅支持 Office 文档）
  async function handleEdit(file: FileItem, index: number) {
    emit('edit', file);

    if (!file.fileExtension) {
      createMessage.warning('无法识别文件类型');
      return;
    }

    if (!isOfficeDocument(file.fileExtension)) {
      createMessage.warning('该文件类型暂不支持编辑');
      return;
    }

    if (!file.url && !file.filePath) {
      createMessage.warning('文件路径不存在，无法编辑');
      return;
    }

    const filePath = file.filePath || file.url || '';
    editingFileIndex.value = index;

    // 如果右侧编辑器可用，优先使用右侧编辑器（一屏双审模式）
    if (isSideEditorAvailable()) {
      openSideEditor(filePath, {
        mode: 'edit',
        title: file.name || file.fileName || '文档编辑',
        source: 'attachment', // 标记为附件，避免保存时影响正文
      });
      return;
    }

    // 否则使用弹窗模式
    foxitEditorRef.value?.open({
      mode: 'edit',
      filePath: filePath,
      name: file.name || file.fileName || '文档编辑',
    });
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

  function handleRename(file: FileItem, index: number) {
    const currentName = file.name || file.fileName || '未知文件';
    // 获取文件名（不含扩展名）
    const lastDotIndex = currentName.lastIndexOf('.');
    const nameWithoutExt = lastDotIndex > 0 ? currentName.substring(0, lastDotIndex) : currentName;
    const ext = lastDotIndex > 0 ? currentName.substring(lastDotIndex) : '';

    // 使用响应式变量存储输入值
    let inputValue = nameWithoutExt;

    Modal.confirm({
      title: '重命名文件',
      icon: null,
      centered: true,
      content: () => {
        return h('div', { style: 'padding: 10px 0;' }, [
          h('div', { style: 'margin-bottom: 8px;' }, '文件名：'),
          h('input', {
            value: inputValue,
            placeholder: '请输入新文件名',
            style: 'width: 100%; padding: 8px 12px; border: 1px solid #d9d9d9; border-radius: 4px; font-size: 14px;',
            onInput: (e: Event) => {
              inputValue = (e.target as HTMLInputElement).value;
            },
          }),
          h('div', { style: 'margin-top: 12px; color: #999; font-size: 12px;' }, `扩展名：${ext}`),
        ]);
      },
      okText: '确定',
      cancelText: '取消',
      onOk: async () => {
        if (!inputValue || !inputValue.trim()) {
          createMessage.warning('请输入文件名');
          return Promise.reject();
        }

        const finalName = inputValue.trim() + ext;

        // 调用后端重命名接口
        if (file.fileId) {
          try {
            const res = await renameFile(file.fileId, finalName);
            if (res.code !== 200) {
              createMessage.error(res.msg || '重命名失败');
              return Promise.reject();
            }
          } catch (error: any) {
            createMessage.error(error.message || '重命名失败');
            return Promise.reject();
          }
        }

        // 更新本地数据
        fileList.value[index].name = finalName;
        fileList.value[index].fileName = finalName;
        updateValue();
        emit('rename', { file: fileList.value[index], oldName: currentName, newName: finalName });
        createMessage.success('重命名成功');
      },
    });
  }

  function handleFoxitSave(data: any) {
    // 如果有正在编辑的文件，更新其路径
    if (editingFileIndex.value >= 0 && editingFileIndex.value < fileList.value.length) {
      const file = fileList.value[editingFileIndex.value];
      if (data?.filePath || data?.downUrl) {
        const newFilePath = data.filePath || data.downUrl;
        file.filePath = newFilePath;
        file.url = newFilePath;
        updateValue();
        emit('editSave', { file, data });
        createMessage.success('文件保存成功');
      }
    }
  }

  function handleFoxitClose() {
    // 重置编辑状态
    editingFileIndex.value = -1;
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

  // 重命名弹窗样式
  .rename-ext {
    color: @text-color-secondary;
    font-size: 14px;
  }
</style>

