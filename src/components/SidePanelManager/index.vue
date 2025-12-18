<template>
  <div class="side-panel-manager" :class="{ 'has-panels': dockedPanels.length > 0 }">
    <!-- 停靠的面板 -->
    <div class="side-panel-manager__docked" v-if="dockedPanels.length > 0" :style="dockedContainerStyle">
      <SidePanelComponent
        v-for="panel in dockedPanels"
        :key="panel.id"
        :panel="panel"
        :width="getPanelWidth(panel)"
        @close="handlePanelClose(panel.id)"
        @toggleFloating="handleToggleFloating(panel.id)"
      >
        <!-- 评论面板 -->
        <CommentList v-if="panel.type === 'comment'" :taskId="taskId" />

        <!-- 审批意见面板 -->
        <RecordSummary
          v-if="panel.type === 'summary'"
          :id="taskId"
          :summaryType="summaryType"
          :ref="(el) => setSummaryRef(panel.id, el)"
        />

        <!-- 文档编辑器面板 -->
        <DocEditor
          v-if="panel.type === 'docEditor'"
          :filePath="panel.data?.filePath || docFilePath"
          :mode="panel.data?.mode || docEditorMode"
          :disabled="docEditorDisabled"
          :watermark="docEditorWatermark"
          :ref="(el) => setDocEditorRef(panel.id, el)"
          @save="handleDocSave"
          @fullscreen="handleDocFullscreen"
        />

        <!-- 审批意见时间线面板 -->
        <ApprovalTimeline
          v-if="panel.type === 'approval'"
          :list="panel.data?.list || []"
          @fullscreen="handleApprovalFullscreen(panel.id)"
        />

        <!-- 自定义面板内容插槽 -->
        <slot v-if="panel.type === 'custom'" :name="`panel-${panel.id}`" :panel="panel"></slot>
      </SidePanelComponent>
    </div>

    <!-- 悬浮的面板 -->
    <Teleport to="body">
      <SidePanelComponent
        v-for="panel in floatingPanels"
        :key="panel.id"
        :panel="panel"
        @close="handlePanelClose(panel.id)"
        @toggleFloating="handleToggleFloating(panel.id)"
        @updatePosition="(pos) => handleUpdatePosition(panel.id, pos)"
        @updateSize="(size) => handleUpdateSize(panel.id, size)"
      >
        <!-- 评论面板 -->
        <CommentList v-if="panel.type === 'comment'" :taskId="taskId" />

        <!-- 审批意见面板 -->
        <RecordSummary
          v-if="panel.type === 'summary'"
          :id="taskId"
          :summaryType="summaryType"
          :ref="(el) => setSummaryRef(panel.id, el)"
        />

        <!-- 文档编辑器面板 -->
        <DocEditor
          v-if="panel.type === 'docEditor'"
          :filePath="panel.data?.filePath || docFilePath"
          :mode="panel.data?.mode || docEditorMode"
          :disabled="docEditorDisabled"
          :watermark="docEditorWatermark"
          :ref="(el) => setDocEditorRef(panel.id, el)"
          @save="handleDocSave"
          @fullscreen="handleDocFullscreen"
        />

        <!-- 审批意见时间线面板 -->
        <ApprovalTimeline
          v-if="panel.type === 'approval'"
          :list="panel.data?.list || []"
          @fullscreen="handleApprovalFullscreen(panel.id)"
        />

        <!-- 自定义面板内容插槽 -->
        <slot v-if="panel.type === 'custom'" :name="`panel-${panel.id}`" :panel="panel"></slot>
      </SidePanelComponent>
    </Teleport>
  </div>
</template>

<script lang="ts" setup>
import { ref, computed, watch, onMounted } from 'vue';
import SidePanelComponent from './SidePanel.vue';
import CommentList from '/@/components/FormExtraPanel/CommentList.vue';
import RecordSummary from '/@/views/workFlow/components/RecordSummary.vue';
import DocEditor from '/@/components/FormExtraPanel/DocEditor.vue';
import ApprovalTimeline from './ApprovalTimeline.vue';
import type { SidePanel, SidePanelManagerProps, SidePanelManagerExpose } from './types';

const props = withDefaults(defineProps<SidePanelManagerProps>(), {
  taskId: '',
  showComment: false,
  showSummary: false,
  summaryType: 0,
  showDocEditor: false,
  docFilePath: '',
  docEditorMode: 'edit',
  docEditorDisabled: false,
  docEditorWatermark: false,
  defaultPanelWidth: Math.floor(window.innerWidth / 2), // 默认占屏幕一半宽度
  minPanelWidth: 280,
  maxPanels: 5,
});

const emit = defineEmits<{
  (e: 'docSave', result: any): void;
  (e: 'docFullscreen', filePath: string): void;
  (e: 'panelChange', panels: SidePanel[]): void;
}>();

// 面板列表
const panels = ref<SidePanel[]>([]);

// 组件引用
const summaryRefs = ref<Record<string, any>>({});
const docEditorRefs = ref<Record<string, any>>({});

// 计算停靠和悬浮的面板
const dockedPanels = computed(() => panels.value.filter((p) => !p.isFloating));
const floatingPanels = computed(() => panels.value.filter((p) => p.isFloating));

// 停靠容器样式
const dockedContainerStyle = computed(() => {
  const totalWidth = dockedPanels.value.reduce((sum, p) => sum + (p.width || props.defaultPanelWidth), 0);
  return {
    width: `${totalWidth}px`,
  };
});

// 获取面板宽度
function getPanelWidth(panel: SidePanel): number {
  return panel.width || props.defaultPanelWidth;
}

// 生成唯一ID
function generateId(): string {
  return `panel_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// 添加面板
function addPanel(panelConfig: Omit<SidePanel, 'id'> & { id?: string }): string {
  // 检查是否已存在相同类型的面板
  const existingPanel = panels.value.find((p) => p.type === panelConfig.type && p.type !== 'custom');
  if (existingPanel) {
    // 如果是悬浮的，将其变为停靠
    if (existingPanel.isFloating) {
      existingPanel.isFloating = false;
    }
    // 更新面板数据（如文件路径、模式等）
    if (panelConfig.data) {
      existingPanel.data = { ...existingPanel.data, ...panelConfig.data };
    }
    // 更新标题
    if (panelConfig.title) {
      existingPanel.title = panelConfig.title;
    }
    return existingPanel.id;
  }

  // 检查面板数量限制
  if (panels.value.length >= props.maxPanels) {
    console.warn(`[SidePanelManager] 已达到最大面板数量限制: ${props.maxPanels}`);
    return '';
  }

  const id = panelConfig.id || generateId();
  const panel: SidePanel = {
    id,
    title: panelConfig.title,
    type: panelConfig.type,
    width: panelConfig.width || props.defaultPanelWidth,
    isFloating: panelConfig.isFloating || false,
    floatingPosition: panelConfig.floatingPosition || { x: 100 + panels.value.length * 30, y: 100 + panels.value.length * 30 },
    floatingSize: panelConfig.floatingSize || { width: 400, height: 500 },
    data: panelConfig.data || {},
    closable: panelConfig.closable !== false,
    floatable: panelConfig.floatable !== false,
    icon: panelConfig.icon,
  };

  panels.value.push(panel);
  emit('panelChange', panels.value);
  return id;
}

// 移除面板
function removePanel(id: string): void {
  const index = panels.value.findIndex((p) => p.id === id);
  if (index !== -1) {
    panels.value.splice(index, 1);
    emit('panelChange', panels.value);
  }
}

// 切换悬浮状态
function toggleFloating(id: string): void {
  const panel = panels.value.find((p) => p.id === id);
  if (panel) {
    panel.isFloating = !panel.isFloating;
    if (panel.isFloating && !panel.floatingPosition) {
      panel.floatingPosition = { x: 100, y: 100 };
    }
    if (panel.isFloating && !panel.floatingSize) {
      panel.floatingSize = { width: 400, height: 500 };
    }
    emit('panelChange', panels.value);
  }
}

// 处理面板关闭
function handlePanelClose(id: string): void {
  removePanel(id);
}

// 处理切换悬浮
function handleToggleFloating(id: string): void {
  toggleFloating(id);
}

// 更新悬浮位置
function handleUpdatePosition(id: string, position: { x: number; y: number }): void {
  const panel = panels.value.find((p) => p.id === id);
  if (panel) {
    panel.floatingPosition = position;
  }
}

// 更新悬浮尺寸
function handleUpdateSize(id: string, size: { width: number; height: number }): void {
  const panel = panels.value.find((p) => p.id === id);
  if (panel) {
    panel.floatingSize = size;
  }
}

// 设置审批意见组件引用
function setSummaryRef(id: string, el: any): void {
  if (el) {
    summaryRefs.value[id] = el;
  } else {
    delete summaryRefs.value[id];
  }
}

// 设置文档编辑器组件引用
function setDocEditorRef(id: string, el: any): void {
  if (el) {
    docEditorRefs.value[id] = el;
  } else {
    delete docEditorRefs.value[id];
  }
}

// 文档保存事件
function handleDocSave(result: any): void {
  emit('docSave', result);
}

// 文档全屏事件
function handleDocFullscreen(filePath: string): void {
  emit('docFullscreen', filePath);
}

// 获取所有面板
function getPanels(): SidePanel[] {
  return panels.value;
}

// 清空所有面板
function clearPanels(): void {
  panels.value = [];
  emit('panelChange', panels.value);
}

// 打开文档编辑器（文档相关窗口默认宽度更大）
function openDocEditor(filePath: string, options?: { mode?: 'view' | 'edit'; title?: string }): void {
  addPanel({
    type: 'docEditor',
    title: options?.title || (options?.mode === 'edit' ? '文档编辑' : '文档预览'),
    width: Math.floor(window.innerWidth / 2), // 默认占屏幕一半宽度
    floatingSize: { width: Math.floor(window.innerWidth / 2), height: 700 }, // 悬浮时也占一半
    data: {
      filePath,
      mode: options?.mode || 'edit',
    },
  });
}

// 关闭文档编辑器
function closeDocEditor(): void {
  const docPanel = panels.value.find((p) => p.type === 'docEditor');
  if (docPanel) {
    removePanel(docPanel.id);
  }
}

// 打开评论面板
function openComment(): void {
  addPanel({
    type: 'comment',
    title: '评论',
    width: 350, // 与审批意见面板宽度一致
  });
}

// 打开审批意见面板
function openSummary(): void {
  addPanel({
    type: 'summary',
    title: '审批意见',
    width: 350, // 与处理信息面板宽度一致
  });
}

// 打开审批意见面板
function openApproval(list: any[]): void {
  const existingPanel = panels.value.find((p) => p.type === 'approval');
  if (existingPanel) {
    // 更新数据
    existingPanel.data = { ...existingPanel.data, list };
    if (existingPanel.isFloating) {
      existingPanel.isFloating = false;
    }
    return;
  }
  addPanel({
    type: 'approval',
    title: '处理信息',
    data: { list },
    width: 350,
  });
}

// 更新审批意见数据
function updateApprovalList(list: any[]): void {
  const panel = panels.value.find((p) => p.type === 'approval');
  if (panel) {
    panel.data = { ...panel.data, list };
  }
}

// 审批意见全屏
function handleApprovalFullscreen(panelId: string): void {
  // 可以实现全屏查看逻辑
  console.log('审批意见全屏', panelId);
}

// 暴露方法
defineExpose<SidePanelManagerExpose>({
  addPanel,
  removePanel,
  toggleFloating,
  getPanels,
  clearPanels,
  openDocEditor,
  closeDocEditor,
  openComment,
  openSummary,
  openApproval,
  updateApprovalList,
});

// 监听 props 变化，自动添加/移除面板
watch(
  () => props.showComment,
  (val) => {
    if (val) {
      openComment();
    } else {
      const panel = panels.value.find((p) => p.type === 'comment');
      if (panel) removePanel(panel.id);
    }
  },
  { immediate: true }
);

watch(
  () => props.showSummary,
  (val) => {
    if (val) {
      openSummary();
    } else {
      const panel = panels.value.find((p) => p.type === 'summary');
      if (panel) removePanel(panel.id);
    }
  },
  { immediate: true }
);

watch(
  () => props.showDocEditor,
  (val) => {
    if (val && props.docFilePath) {
      openDocEditor(props.docFilePath, { mode: props.docEditorMode });
    } else if (!val) {
      closeDocEditor();
    }
  },
  { immediate: true }
);
</script>

<style lang="less" scoped>
.side-panel-manager {
  display: flex;
  height: 100%;
  flex-shrink: 0;

  &__docked {
    display: flex;
    flex-shrink: 0;
    height: 100%;
    border-left: 1px solid #e8e8e8;
  }

  &.has-panels {
    // 当有面板时的样式
  }
}
</style>
