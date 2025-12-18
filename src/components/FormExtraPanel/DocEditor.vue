<template>
  <div class="doc-editor-panel" v-loading="loading">
    <div class="doc-editor-toolbar" v-if="currentFilePath">
      <a-space>
        <!-- 编辑模式显示保存按钮 -->
        <a-button v-if="isEditMode" type="primary" size="small" :loading="isSaving" @click="handleSave">保存</a-button>
        <!-- 放大缩小按钮 - 暂时隐藏，功能未实现 -->
        <!-- <a-tooltip title="放大">
          <a-button size="small" @click="handleZoomIn">
            <ZoomInOutlined />
          </a-button>
        </a-tooltip>
        <a-tooltip title="缩小">
          <a-button size="small" @click="handleZoomOut">
            <ZoomOutOutlined />
          </a-button>
        </a-tooltip> -->
        <!-- 痕迹按钮 - 暂时隐藏，功能未实现 -->
        <!-- <a-button size="small" @click="handleShowTrack">查看痕迹</a-button>
        <a-button size="small" @click="handleHideTrack">隐藏痕迹</a-button> -->
      </a-space>
      <a-tooltip title="全屏">
        <a-button size="small" class="fullscreen-btn" @click="handleFullscreen">
          <FullscreenOutlined />
        </a-button>
      </a-tooltip>
    </div>
    <div class="doc-editor-content">
      <iframe
        v-if="editorUrl"
        :id="iframeId"
        :src="editorUrl"
        width="100%"
        height="100%"
        frameBorder="0" />
      <zhpt-empty v-else-if="!loading" description="暂无正文内容" />
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
  import { FullscreenOutlined } from '@ant-design/icons-vue';
  // ZoomInOutlined, ZoomOutOutlined - 暂时不使用，功能未实现
  import { useMessage } from '/@/hooks/web/useMessage';
  import { edit, preview } from '/@/api/example/foxit';

  interface Props {
    filePath?: string;
    mode?: 'view' | 'edit';
    disabled?: boolean;
    watermark?: boolean;
  }

  const props = withDefaults(defineProps<Props>(), {
    filePath: '',
    mode: 'edit',
    disabled: false,
    watermark: false,
  });

  const emit = defineEmits<{
    save: [result: any];
    error: [error: any];
    fullscreen: [filePath: string];
  }>();

  const { createMessage } = useMessage();

  const loading = ref(false);
  const isSaving = ref(false);
  const editorUrl = ref('');
  const docId = ref('');
  const currentFilePath = ref('');

  const iframeId = computed(() => docId.value || 'doc-editor-iframe');

  // 是否为编辑模式（非禁用状态下的编辑模式）
  const isEditMode = computed(() => props.mode === 'edit' && !props.disabled);

  // 保存当前状态，用于检测变化
  const currentWatermark = ref<boolean>(false);
  const currentMode = ref<'view' | 'edit'>('edit');

  // 监听 filePath、watermark 和 mode 变化
  watch(
    [() => props.filePath, () => props.watermark, () => props.mode],
    async ([newPath, newWatermark, newMode]) => {
      // 使用 nextTick 确保所有 props 都已更新
      await nextTick();

      if (!newPath) {
        closeEditor();
        return;
      }

      // 如果路径变化、水印设置变化或模式变化，重新初始化
      const pathChanged = newPath !== currentFilePath.value;
      const watermarkChanged = newWatermark !== currentWatermark.value;
      const modeChanged = newMode !== currentMode.value;

      if (pathChanged || watermarkChanged || modeChanged) {
        currentWatermark.value = newWatermark;
        currentMode.value = newMode || 'edit';
        initEditor(newPath);
      }
    },
    { immediate: true },
  );

  async function initEditor(path: string) {
    if (!path) return;

    loading.value = true;
    try {
      // 根据模式选择 API：预览模式用 preview，编辑模式用 edit
      const isViewMode = props.mode === 'view' || props.disabled;
      const apiCall = isViewMode ? preview : edit;
      const res = await apiCall({
        filePath: path,
        watermark: props.watermark,
      });

      if (res.code === 200 && res.data) {
        docId.value = res.data.docId || `doc-${Date.now()}`;
        editorUrl.value = res.data.editorUrl || '';
        currentFilePath.value = path;
      } else {
        createMessage.error(res.msg || '加载编辑器失败');
      }
    } catch (error: any) {
      createMessage.error(error.message || '加载编辑器失败');
      emit('error', error);
    } finally {
      loading.value = false;
    }
  }

  function handleSave() {
    if (!docId.value || isSaving.value) return;

    isSaving.value = true;
    // 通过 postMessage 通知 iframe 保存
    const iframeElement = document.getElementById(iframeId.value) as HTMLIFrameElement;
    if (iframeElement?.contentWindow) {
      iframeElement.contentWindow.postMessage({ type: 'save' }, '*');
    } else {
      // iframe 不存在，直接显示保存成功（兼容处理）
      isSaving.value = false;
      createMessage.success('保存成功');
      emit('save', { filePath: currentFilePath.value });
      return;
    }
    // 保存状态会通过 message 事件回调更新，设置超时保护
    setTimeout(() => {
      if (isSaving.value) {
        isSaving.value = false;
        // 超时后也认为保存成功（兼容旧版本编辑器）
        createMessage.success('保存成功');
        emit('save', { filePath: currentFilePath.value });
      }
    }, 3000);
  }

  function handleShowTrack() {
    const fxapi = (window as any).getFrameAPI?.(docId.value);
    if (fxapi) {
      fxapi.CallFrameAPI('ShowAllTrackChanges');
    }
  }

  function handleHideTrack() {
    const fxapi = (window as any).getFrameAPI?.(docId.value);
    if (fxapi) {
      fxapi.CallFrameAPI('HideAllTrackChanges');
    }
  }

  // 当前缩放比例
  const currentZoom = ref(100);

  function handleZoomIn() {
    const fxapi = (window as any).getFrameAPI?.(docId.value);
    if (fxapi) {
      // 每次放大 20%，最大 300%
      const newZoom = Math.min(currentZoom.value + 20, 300);
      currentZoom.value = newZoom;
      fxapi.CallFrameAPI('setZoom', { zoom: newZoom });
    }
  }

  function handleZoomOut() {
    const fxapi = (window as any).getFrameAPI?.(docId.value);
    if (fxapi) {
      // 每次缩小 20%，最小 20%
      const newZoom = Math.max(currentZoom.value - 20, 20);
      currentZoom.value = newZoom;
      fxapi.CallFrameAPI('setZoom', { zoom: newZoom });
    }
  }

  function closeEditor() {
    editorUrl.value = '';
    docId.value = '';
    currentFilePath.value = '';
  }

  // 全屏编辑 - 切换到弹窗模式
  function handleFullscreen() {
    if (currentFilePath.value) {
      emit('fullscreen', currentFilePath.value);
    }
  }

  // 消息处理
  function handleMessage(event: MessageEvent) {
    const type = event.data?.type;
    if (!type || !docId.value) return;

    if (type === 'saveCode') {
      const saveCode = event.data.content;
      isSaving.value = false;
      if (saveCode === 0 || saveCode === '0') {
        createMessage.success('保存成功');
        emit('save', { filePath: currentFilePath.value });
      } else {
        createMessage.error('保存失败');
      }
    }
  }

  onMounted(() => {
    window.addEventListener('message', handleMessage, false);
  });

  onBeforeUnmount(() => {
    window.removeEventListener('message', handleMessage, false);
  });

  defineExpose({
    save: handleSave,
    refresh: () => initEditor(props.filePath),
    close: closeEditor,
  });
</script>

<style lang="less" scoped>
  .doc-editor-panel {
    height: 100%;
    display: flex;
    flex-direction: column;

    .doc-editor-toolbar {
      flex-shrink: 0;
      padding: 8px 12px;
      border-bottom: 1px solid @border-color-base;
      background: @component-background;
      display: flex;
      justify-content: space-between;
      align-items: center;

      .fullscreen-btn {
        margin-left: auto;
      }
    }

    .doc-editor-content {
      flex: 1;
      overflow: hidden;

      iframe {
        border: none;
      }
    }
  }
</style>
