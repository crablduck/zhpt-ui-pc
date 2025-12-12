<template>
  <div class="form-extra-panel" :class="{ 'form-extra-panel-unfold': !isAdvanced }">
    <a-tooltip placement="left" :title="isAdvanced ? t('component.form.fold') : t('component.form.unfold')">
      <div class="trigger-btn" @click="toggleAdvanced">
        <DoubleRightOutlined v-if="isAdvanced" />
        <DoubleLeftOutlined v-else />
      </div>
    </a-tooltip>
    <a-tabs
      v-model:activeKey="activeKey"
      :tabBarGutter="10"
      size="small"
      class="average-tabs"
      :class="{ 'average-tabs-single': visibleTabs.length <= 1 }">
      <a-tab-pane v-for="tab in visibleTabs" :key="tab.key" :tab="tab.label" />
    </a-tabs>
    <div class="form-extra-panel-main">
      <CommentList :taskId="taskId" v-show="activeKey === 'comment'" />
      <RecordSummary
        v-if="showSummary && summaryMounted"
        v-show="activeKey === 'summary'"
        :id="taskId"
        :summaryType="summaryType"
        ref="recordSummaryRef" />
      <DocEditor
        v-if="showDocEditor && docEditorMounted"
        v-show="activeKey === 'docEditor'"
        :filePath="docFilePath"
        :mode="docEditorMode"
        :disabled="docEditorDisabled"
        ref="docEditorRef"
        @save="onDocSave"
        @fullscreen="onDocFullscreen" />
    </div>
  </div>
</template>
<script lang="ts" setup>
  import { reactive, toRefs, onMounted, computed, watch, ref, nextTick } from 'vue';
  import { DoubleLeftOutlined, DoubleRightOutlined } from '@ant-design/icons-vue';
  import { useI18n } from '/@/hooks/web/useI18n';
  import CommentList from './CommentList.vue';
  import RecordSummary from '/@/views/workFlow/components/RecordSummary.vue';
  import DocEditor from './DocEditor.vue';

  interface TabItem {
    key: string;
    label: string;
    show: boolean;
  }

  interface State {
    isAdvanced: boolean;
    activeKey: string;
    summaryMounted: boolean;
    docEditorMounted: boolean;
  }

  const props = defineProps({
    showComment: { type: Boolean, default: true },
    showSummary: { type: Boolean, default: false },
    showDocEditor: { type: Boolean, default: false },
    summaryType: { type: Number, default: 0 },
    taskId: { type: String, default: '' },
    // 正文编辑相关
    docFilePath: { type: String, default: '' },
    docEditorMode: { type: String as () => 'view' | 'edit', default: 'edit' },
    docEditorDisabled: { type: Boolean, default: false },
    // 可扩展：自定义 tabs 配置
    extraTabs: { type: Array as () => TabItem[], default: () => [] },
  });

  const emit = defineEmits<{
    docSave: [result: any];
    docFullscreen: [filePath: string];
  }>();

  const state = reactive<State>({
    isAdvanced: true,
    activeKey: '',
    summaryMounted: false,
    docEditorMounted: false,
  });
  const { isAdvanced, activeKey, summaryMounted, docEditorMounted } = toRefs(state);
  const { t } = useI18n();
  const recordSummaryRef = ref<any>(null);
  const docEditorRef = ref<any>(null);

  // 计算可见的 tabs
  const visibleTabs = computed(() => {
    console.log('[FormExtraPanel] visibleTabs computed, docEditorMode:', props.docEditorMode);
    const tabs: TabItem[] = [];
    if (props.showComment) {
      tabs.push({ key: 'comment', label: '评论', show: true });
    }
    if (props.showSummary) {
      tabs.push({ key: 'summary', label: '审批汇总', show: true });
    }
    if (props.showDocEditor) {
      // 根据编辑模式显示不同的标签（只根据 docEditorMode 判断）
      const docLabel = props.docEditorMode === 'edit' ? '文档编辑' : '文档预览';
      console.log('[FormExtraPanel] docLabel:', docLabel);
      tabs.push({ key: 'docEditor', label: docLabel, show: true });
    }
    // 支持额外的自定义 tabs
    props.extraTabs.forEach((tab) => {
      if (tab.show !== false) {
        tabs.push(tab);
      }
    });
    return tabs;
  });

  // 监听 activeKey 变化
  watch(
    () => state.activeKey,
    (val) => {
      if (val === 'summary') {
        nextTick(() => {
          recordSummaryRef.value?.init();
        });
      }
    },
  );

  // 监听 showSummary 变化，延迟挂载组件
  watch(
    () => props.showSummary,
    (val) => {
      if (val && !state.summaryMounted) {
        state.summaryMounted = true;
      }
    },
    { immediate: true },
  );

  // 监听 showDocEditor 变化，延迟挂载组件
  watch(
    () => props.showDocEditor,
    (val) => {
      if (val && !state.docEditorMounted) {
        state.docEditorMounted = true;
      }
    },
    { immediate: true },
  );

  function toggleAdvanced() {
    state.isAdvanced = !state.isAdvanced;
  }

  function onDocSave(result: any) {
    emit('docSave', result);
  }

  function onDocFullscreen(filePath: string) {
    emit('docFullscreen', filePath);
  }

  onMounted(() => {
    // 默认选中第一个可见的 tab
    if (visibleTabs.value.length > 0) {
      state.activeKey = visibleTabs.value[0].key;
    }
  });

  defineExpose({
    // 暴露方法供外部调用
    switchTab(key: string) {
      if (visibleTabs.value.some((tab) => tab.key === key)) {
        state.activeKey = key;
      }
    },
    refreshSummary() {
      recordSummaryRef.value?.init();
    },
    // 正文编辑相关方法
    saveDoc() {
      return docEditorRef.value?.save();
    },
    refreshDoc() {
      return docEditorRef.value?.refresh();
    },
    // 切换到正文编辑 tab
    openDocEditor() {
      state.docEditorMounted = true;
      nextTick(() => {
        state.activeKey = 'docEditor';
      });
    },
  });
</script>
