<template>
  <a-modal
    v-model:visible="visible"
    :footer="null"
    :closable="false"
    :keyboard="false"
    :maskClosable="false"
    :width="modalWidth"
    class="common-container-modal zhpt-full-modal full-modal foxit-doc-editor-modal"
    wrap-class-name="fullscreen-modal">
    <template #closeIcon>
      <ModalClose :canFullscreen="false" @cancel="handleCancel" />
    </template>
    <template #title>
      <div class="zhpt-full-modal-header">
        <div class="header-title">
          <p class="header-txt">{{ computedTitle }}</p>
        </div>
        <a-space class="options" :size="10">
          <!-- 保存按钮 -->
          <a-button v-if="showSaveButton" type="primary" :loading="isSaving" @click="handleSave">
            {{ t('common.saveText') }}
          </a-button>

          <!-- 套红按钮（前端） -->
          <a-button v-if="showTaohongButton && config?.mode === 'taohong'" @click="handleTaohongByClient"> 套红（前端） </a-button>

          <!-- 套红按钮（服务端） -->
          <a-button v-if="showTaohongButton && config?.mode === 'taohongByServer'" @click="handleTaohongByServer"> 套红（服务端） </a-button>

          <!-- 套红模式：模板选择 + 套红按钮 -->
          <template v-if="config?.mode === 'redhead'">
            <a-select
              v-model:value="selectedRedheadTemplateId"
              placeholder="请选择红头模板"
              :options="redheadTemplateOptions"
              :loading="redheadTemplateLoading"
              show-search
              :filter-option="filterRedheadOption"
              style="width: 200px" />
            <a-button type="primary" :loading="redheadLoading" @click="handleRedheadTaohong"> 套红 </a-button>
          </template>

          <!-- 放大缩小按钮（暂时隐藏，功能未实现） -->
          <!-- <a-tooltip title="放大">
            <a-button @click="handleZoomIn">
              <ZoomInOutlined />
            </a-button>
          </a-tooltip>
          <a-tooltip title="缩小">
            <a-button @click="handleZoomOut">
              <ZoomOutOutlined />
            </a-button>
          </a-tooltip> -->

          <!-- 查看痕迹按钮 -->
          <a-button v-if="showTrackChangeButtons" @click="handleShowAllTrackChanges"> 查看痕迹 </a-button>

          <!-- 隐藏痕迹按钮 -->
          <a-button v-if="showTrackChangeButtons" @click="handleHideAllTrackChanges"> 隐藏痕迹 </a-button>

          <!-- 下载按钮（已隐藏） -->
          <!-- <a-button v-if="showDownloadButton" @click="handleDownload"> 下载 </a-button> -->

          <!-- 测试下载按钮（已隐藏） -->
          <!-- <a-button v-if="showDownloadButton" type="dashed" @click="handleTestDownload"> 测试下载 </a-button> -->

          <!-- 上传内容按钮 -->
          <a-upload
            v-if="showUploadContentButton"
            :showUploadList="false"
            :beforeUpload="handleUploadContent"
            accept=".doc,.docx">
            <a-button :loading="uploadContentLoading">
              <UploadOutlined />
              上传内容
            </a-button>
          </a-upload>

          <!-- 自定义按钮插槽 -->
          <slot name="toolbar" :save="handleSave" :download="handleDownload" :cancel="handleCancel" :editor="getEditorInstance()" :docInfo="getDocumentInfo()">
          </slot>

          <!-- 缩小到右侧按钮（一屏双审可用时显示） -->
          <a-tooltip title="缩小到右侧（一屏双审）" v-if="canMinimizeToSide">
            <a-button @click="handleMinimizeToSide">
              <ShrinkOutlined />
              缩小
            </a-button>
          </a-tooltip>

          <!-- 取消按钮 -->
          <a-button @click="handleCancel">{{ t('common.cancelText') }}</a-button>
        </a-space>
      </div>
    </template>

    <div class="basic-content bg-white" v-loading="loading">
      <iframe v-if="editorUrl" width="100%" height="100%" :src="editorUrl" frameborder="0" :id="iframeId"></iframe>

      <!-- 公文助手悬浮按钮 -->
      <div v-if="visible && props.showDocAssistant" class="document-assistant-float-btn" @click="handleDocumentAssistantClick">
        <div class="btn-icon">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z"
              stroke="white"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round" />
            <path d="M14 2V8H20" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            <circle cx="18" cy="6" r="2" fill="white" />
          </svg>
        </div>
        <div class="btn-text">
          <div class="text-line">公文</div>
          <div class="text-line">助手</div>
        </div>
      </div>
    </div>

    <!-- 旧版AI助手（文档助手） -->
    <AIAssistant ref="aiAssistantRef" />
  </a-modal>
</template>

<script lang="ts" setup>
  import { computed, ref, unref, onMounted, onBeforeUnmount } from 'vue';
  import { Modal as AModal } from 'ant-design-vue';
  import { ShrinkOutlined, ZoomInOutlined, ZoomOutOutlined, UploadOutlined } from '@ant-design/icons-vue';
  import ModalClose from '/@/components/Modal/src/components/ModalClose.vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { downloadFileWithWatermark, doTaohong } from '/@/api/example/foxit';
  import { docToHtml } from '/@/api/common';
  import { downloadByUrl } from '/@/utils/file/download';
  import { useFoxitEditor } from './hooks/useFoxitEditor';
  import { useFoxitBookmark } from './hooks/useFoxitBookmark';
  import { useFoxitTaohong } from './hooks/useFoxitTaohong';
  import type { FoxitEditorConfig, SaveResult, TaohongConfig } from './types';
  import { useGlobSetting } from '/@/hooks/setting';
  import { getRedTempByTypeApi } from '/@/api/pub/document/redTemp';
  import AIAssistant from '/@/components/AIAssistant/src/AIAssistant.vue';
  import { isSideEditorAvailable, openSideEditor } from '/@/utils/sideEditorBus';

  // Props
  interface Props {
    /** 模态框宽度 */
    modalWidth?: string | number;
    /** 是否显示保存按钮 */
    showSave?: boolean;
    /** 是否显示下载按钮 */
    showDownload?: boolean;
    /** 是否显示套红按钮 */
    showTaohong?: boolean;
    /** 是否显示修订追踪按钮（查看痕迹/隐藏痕迹） */
    showTrackChange?: boolean;
    /** 是否显示公文助手按钮 */
    showDocAssistant?: boolean;
    /** 是否显示缩小到一屏双审按钮 */
    showMinimize?: boolean;
    /** 套红配置 */
    taohongConfig?: TaohongConfig;
    /** 是否显示上传内容按钮 */
    showUploadContent?: boolean;
    /** 上传内容的书签名称 */
    uploadContentBookmark?: string;
  }

  const props = withDefaults(defineProps<Props>(), {
    modalWidth: '100%',
    showSave: true,
    showDownload: false,
    showTaohong: true,
    showTrackChange: false,
    showDocAssistant: false,
    showMinimize: true,
    showUploadContent: false,
    uploadContentBookmark: 'Content',
  });

  // Emits
  const emit = defineEmits<{
    save: [result: SaveResult];
    download: [filePath: string];
    close: [];
    ready: [editor: any];
    error: [error: any];
    taohong: [type: 'client' | 'server', config: TaohongConfig];
    aiContinue: [data: any];
    minimize: [filePath: string];
  }>();

  // Hooks
  const { createMessage, createConfirm } = useMessage();
  const { t } = useI18n();

  // 使用核心 Hooks
  const {
    loading,
    visible,
    docId,
    filePath,
    editorUrl,
    initEditor,
    saveDocument,
    showAllTrackChanges,
    hideAllTrackChanges,
    closeEditor,
    getEditorInstance,
    getDocumentInfo,
  } = useFoxitEditor();

  const { replaceBookmarks, getBookmarks, setBookmarkValues, setBookmarkValue } = useFoxitBookmark(getEditorInstance);

  const { taohongByClient, taohongByServer } = useFoxitTaohong(getEditorInstance, getDocumentInfo);

  const globSetting = useGlobSetting();

  // 本地状态
  const config = ref<FoxitEditorConfig | null>(null);
  const isSaving = ref(false);
  const aiAssistantRef = ref<InstanceType<typeof AIAssistant> | null>(null);

  // 套红模式相关状态
  const redheadTemplateLoading = ref(false);
  const redheadLoading = ref(false);
  const redheadTemplateList = ref<any[]>([]);
  const selectedRedheadTemplateId = ref<string>('');

  // 上传内容相关状态
  const uploadContentLoading = ref(false);

  // 套红模板选项
  const redheadTemplateOptions = computed(() => {
    return redheadTemplateList.value.map(item => ({
      label: item.headerName,
      value: item.id,
    }));
  });

  // 计算属性
  const iframeId = computed(() => unref(docId));

  const computedTitle = computed(() => {
    const cfg = unref(config);
    if (cfg?.title) {
      return cfg.title;
    }
    const modeText = getModeText(cfg?.mode);
    return `${modeText}${cfg?.name ? ' - ' + cfg.name : ''}`;
  });

  const showSaveButton = computed(() => {
    const cfg = unref(config);
    return props.showSave && cfg?.mode !== 'view';
  });

  const showDownloadButton = computed(() => {
    return props.showDownload;
  });

  const showTaohongButton = computed(() => {
    const cfg = unref(config);
    return props.showTaohong && (cfg?.mode === 'taohong' || cfg?.mode === 'taohongByServer');
  });

  const showTrackChangeButtons = computed(() => {
    return props.showTrackChange;
  });

  // 是否可以缩小到右侧（一屏双审模式）
  const canMinimizeToSide = computed(() => {
    return props.showMinimize && isSideEditorAvailable() && unref(filePath);
  });

  // 是否显示上传内容按钮（与查看痕迹按钮相同时机显示）
  const showUploadContentButton = computed(() => {
    return props.showTrackChange;
  });

  /**
   * 在光标位置插入内容或替换选中内容
   * @param content 要插入的内容
   * @param mode 模式：'insert' 插入内容，'replace' 替换选中内容
   * @param contentType 内容类型：'text' 纯文本，'html' HTML格式
   */
  function addContent(content: string, mode: 'insert' | 'replace' = 'insert', contentType: 'text' | 'html' = 'text') {
    try {
      const currentDocId = unref(docId);
      if (!currentDocId) {
        throw new Error('编辑器未初始化');
      }

      const fxapi = (window as any).getFrameAPI(currentDocId);
      if (!fxapi) {
        throw new Error('无法获取编辑器API');
      }

      console.log('[FoxitDocEditor] 插入内容:', {
        mode,
        contentType,
        contentLength: content.length,
        contentPreview: content.substring(0, 100),
      });

      // 调用 AddContent API，传入内容和类型
      fxapi.CallFrameAPI('AddContent', {
        content,
        type: contentType,
      });

      const modeText = mode === 'replace' ? '替换' : '插入';
      console.log(`[FoxitDocEditor] 正在${modeText}内容（${contentType}格式）...`);
    } catch (error) {
      console.error('操作内容失败:', error);
      createMessage.error(mode === 'replace' ? '替换内容失败' : '插入内容失败');
    }
  }

  /**
   * 设置 AI 相关事件监听器
   */
  function setupAIContinueListener() {
    try {
      const currentDocId = unref(docId);
      if (!currentDocId) {
        console.warn('[FoxitDocEditor] 编辑器未初始化，无法设置 AI 事件监听器');
        return;
      }

      const fxapi = (window as any).getFrameAPI(currentDocId);
      if (!fxapi) {
        console.warn('[FoxitDocEditor] 无法获取编辑器API，无法设置 AI 事件监听器');
        return;
      }

      // 添加 ai-continue 事件监听器（旧版兼容）
      fxapi.AddActionEventListener('ai-continue', function (data: any) {
        console.info('[FoxitDocEditor] ai-continue 事件触发:', data);

        // 触发组件的自定义事件，将数据传递给父组件
        emit('aiContinue', data);

        // 通过全局自定义事件通知智能助手打开并设置内容
        // data 应该包含 content 字段
        const content = data?.content || '';
        if (content) {
          // 使用 replace 模式，因为是要替换选中的内容
          const event = new CustomEvent('ai-assistant-open', {
            detail: {
              content,
              mode: 'replace',
            },
          });
          window.dispatchEvent(event);
          console.log('[FoxitDocEditor] 已发送打开 AI 助手事件，内容:', content);
        } else {
          console.warn('[FoxitDocEditor] ai-continue 事件数据中没有 content');
        }
      });

      // 添加右键菜单项点击事件监听器（新版）
      // 监听 summary, expand, polish, correct 等菜单项
      const menuKeys = ['summary', 'expand', 'polish', 'correct'];
      menuKeys.forEach(key => {
        fxapi.AddActionEventListener(key, function (data: any) {
          console.info(`[FoxitDocEditor] ${key} 事件触发:`, data);

          // 触发组件的自定义事件
          emit('aiContinue', { ...data, actionType: key });

          // 获取选中的文本内容
          const content = data?.content || data?.selectedText || '';
          if (content) {
            // 通过全局自定义事件通知智能助手打开并设置内容
            const event = new CustomEvent('ai-assistant-open', {
              detail: {
                content,
                mode: 'replace',
                tool: key, // 传递工具类型，让 AI 助手知道要执行什么操作
              },
            });
            window.dispatchEvent(event);
            console.log(`[FoxitDocEditor] 已发送打开 AI 助手事件 (${key})，内容:`, content);
          } else {
            console.warn(`[FoxitDocEditor] ${key} 事件数据中没有 content`);
          }
        });
      });

      console.log('[FoxitDocEditor] AI 事件监听器设置成功');
    } catch (error) {
      console.error('[FoxitDocEditor] 设置 AI 事件监听器失败:', error);
    }
  }

  // 对外暴露的方法
  defineExpose({
    open: openEditor,
    close: handleCancel,
    save: handleSave,
    getEditor: getEditorInstance,
    getDocInfo: getDocumentInfo,
    replaceBookmarks,
    getBookmarks,
    setBookmarkValues,
    setBookmarkValue,
    addContent,
    setupAIContinueListener,
    getAIAssistant: () => aiAssistantRef.value,
    uploadContent: handleUploadContent,
  });

  /**
   * 打开编辑器
   */
  async function openEditor(editorConfig: FoxitEditorConfig, onReady?: (editor: any) => void): Promise<void> {
    config.value = editorConfig;

    config.editor_zone_zoom = 'fit';
    config.viewer_zone_zoom = 'fit';
    config.pdf_viewer_zoom = 'page-width';

    try {
      await initEditor(editorConfig, instance => {
        // 设置 AI Continue 事件监听器
        setupAIContinueListener();

        emit('ready', instance);
        if (onReady) {
          onReady(instance);
        }
      });

      // 如果是套红模式，加载红头模板列表
      if (editorConfig.mode === 'redhead') {
        await loadRedheadTemplates();
      }
    } catch (error) {
      emit('error', error);
    }
  }

  /**
   * 加载红头模板列表
   */
  async function loadRedheadTemplates() {
    try {
      redheadTemplateLoading.value = true;

      const tempRes = await getRedTempByTypeApi({ tempType: 1 });

      // 处理可能的数据格式
      let templates = [];
      if (Array.isArray(tempRes?.data)) {
        templates = tempRes.data;
      } else if (Array.isArray(tempRes?.data?.list)) {
        templates = tempRes.data.list;
      } else if (tempRes?.data?.records && Array.isArray(tempRes.data.records)) {
        templates = tempRes.data.records;
      }

      redheadTemplateList.value = templates;

      // 默认选中第一个模板
      if (templates.length > 0) {
        selectedRedheadTemplateId.value = templates[0]?.id || '';
      }

      console.log('[FoxitDocEditor] 红头模板加载成功:', templates.length, '个');
    } catch (error: any) {
      console.error('[FoxitDocEditor] 加载红头模板失败:', error);
      createMessage.error('加载红头模板失败');
    } finally {
      redheadTemplateLoading.value = false;
    }
  }

  /**
   * 执行套红操作
   */
  async function handleRedheadTaohong() {
    if (!selectedRedheadTemplateId.value) {
      createMessage.warning('请选择红头模板');
      return;
    }

    const selectedTemplate = redheadTemplateList.value.find(t => t.id === selectedRedheadTemplateId.value);
    if (!selectedTemplate) {
      createMessage.error('未找到选中的模板');
      return;
    }

    // 拼接红头模板完整路径
    const attachmentObj = selectedTemplate.attachmentObj;
    if (!attachmentObj || !attachmentObj.path || !attachmentObj.fileName) {
      createMessage.error('红头模板文件信息不完整');
      return;
    }

    const templatePath = attachmentObj.path + attachmentObj.fileName;
    const currentFilePath = unref(filePath);
    const currentDocId = unref(docId);

    if (!currentFilePath) {
      createMessage.error('未找到当前文件路径');
      return;
    }

    if (!currentDocId) {
      createMessage.error('文档未加载');
      return;
    }

    try {
      redheadLoading.value = true;
      createMessage.loading({ content: '正在执行套红，请稍候...', key: 'redhead', duration: 0 });

      console.log('[FoxitDocEditor] 套红参数:', {
        currentDocId: currentDocId,
        templatePath: templatePath,
        zwDocPath: currentFilePath,
      });

      // 调用服务端套红接口，套红会直接修改当前打开的文件
      const taohongRes = await doTaohong({
        currentDocId: currentDocId,
        templatePath: templatePath,
        zwDocPath: currentFilePath,
        templateBookmarkName: 'Content',
      });

      createMessage.destroy('redhead');

      console.log('[FoxitDocEditor] 套红结果:', taohongRes);

      if (!taohongRes || taohongRes.code !== 200) {
        createMessage.error(taohongRes?.msg || '套红失败');
        return;
      }

      createMessage.success('套红成功！');

      // 获取套红后的文件路径
      const resultFilePath = taohongRes.data?.filePath || currentFilePath;
      filePath.value = resultFilePath;
      console.log('[FoxitDocEditor] 套红后文件路径:', resultFilePath);

      // 触发 taohong 事件，通知父组件
      emit('taohong', 'server', {
        templateId: selectedTemplate.id,
        templatePath: templatePath,
        resultFilePath: resultFilePath,
      } as any);

      // 服务端套红直接修改了文件，编辑器会自动刷新显示
      // 无需手动重新加载文档
      console.log('[FoxitDocEditor] 套红完成，编辑器将自动刷新');
    } catch (error: any) {
      createMessage.destroy('redhead');
      createMessage.error(error.message || '套红操作失败');
      console.error('[FoxitDocEditor] 套红失败:', error);
    } finally {
      redheadLoading.value = false;
    }
  }

  /**
   * 红头模板选择过滤
   */
  function filterRedheadOption(input: string, option: any) {
    return option.label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
  }

  /**
   * 保存文档
   */
  async function handleSave(): Promise<void> {
    if (isSaving.value) return;

    isSaving.value = true;
    try {
      const result = await saveDocument();
      emit('save', result);
    } catch (error) {
      emit('error', error);
    } finally {
      isSaving.value = false;
    }
  }

  /**
   * 前端套红
   */
  async function handleTaohongByClient(): Promise<void> {
    const taohongCfg = props.taohongConfig;
    if (!taohongCfg) {
      createMessage.warning('请配置套红参数');
      return;
    }

    try {
      await taohongByClient(taohongCfg);
      emit('taohong', 'client', taohongCfg);
    } catch (error) {
      emit('error', error);
    }
  }

  /**
   * 服务端套红
   */
  async function handleTaohongByServer(): Promise<void> {
    const taohongCfg = props.taohongConfig;
    if (!taohongCfg) {
      createMessage.warning('请配置套红参数');
      return;
    }

    try {
      await taohongByServer(taohongCfg);
      emit('taohong', 'server', taohongCfg);
    } catch (error) {
      emit('error', error);
    }
  }

  /**
   * 显示所有痕迹
   */
  function handleShowAllTrackChanges(): void {
    showAllTrackChanges();
  }

  /**
   * 隐藏所有痕迹
   */
  function handleHideAllTrackChanges(): void {
    hideAllTrackChanges();
  }

  // 当前缩放比例
  const currentZoom = ref(100);

  /**
   * 放大文档
   */
  function handleZoomIn(): void {
    const currentDocId = unref(docId);
    if (!currentDocId) return;
    const fxapi = (window as any).getFrameAPI?.(currentDocId);
    if (fxapi) {
      // 每次放大 20%，最大 300%
      const newZoom = Math.min(currentZoom.value + 20, 300);
      currentZoom.value = newZoom;
      fxapi.CallFrameAPI('setZoom', { zoom: newZoom });
    }
  }

  /**
   * 缩小文档
   */
  function handleZoomOut(): void {
    const currentDocId = unref(docId);
    if (!currentDocId) return;
    const fxapi = (window as any).getFrameAPI?.(currentDocId);
    if (fxapi) {
      // 每次缩小 20%，最小 20%
      const newZoom = Math.max(currentZoom.value - 20, 20);
      currentZoom.value = newZoom;
      fxapi.CallFrameAPI('setZoom', { zoom: newZoom });
    }
  }

  /**
   * 下载文档
   */
  async function handleDownload(): Promise<void> {
    const currentDocId = unref(docId);
    if (!currentDocId) {
      createMessage.warning('文档未加载');
      return;
    }

    try {
      const res = await downloadFileWithWatermark({
        currentDocId: currentDocId,
        filePath: unref(filePath),
      });

      if (res.data) {
        // 这里需要根据实际的下载地址格式调整
        downloadByUrl({ url: globSetting.foxitWebofficeDomain + res.data });
        emit('download', res.data);
      }
    } catch (error: any) {
      createMessage.error('下载失败：' + error.message);
      emit('error', error);
    }
  }

  /**
   * 测试下载（使用 postMessage 方式）
   */
  function handleTestDownload(): void {
    const currentDocId = unref(docId);
    if (!currentDocId) {
      createMessage.warning('文档未加载');
      return;
    }

    sendMessage('download', null);
    createMessage.info('已发送下载指令到 iframe');
  }

  /**
   * 上传Word文档并设置到书签内容
   */
  async function handleUploadContent(file: File): Promise<boolean> {
    // 检查文件类型
    const isWord = file.name.endsWith('.doc') || file.name.endsWith('.docx');
    if (!isWord) {
      createMessage.warning('请上传Word文档（.doc或.docx格式）');
      return false;
    }

    const currentDocId = unref(docId);
    if (!currentDocId) {
      createMessage.warning('编辑器未初始化');
      return false;
    }

    uploadContentLoading.value = true;
    createMessage.loading({ content: '正在转换文档内容...', key: 'uploadContent', duration: 0 });

    try {
      // 调用docToHtml接口转换Word文档
      const response = await docToHtml(file);
      
      if (response.code !== 200) {
        throw new Error(response.msg || '文档转换失败');
      }

      const htmlContent = response.msg;
      if (!htmlContent) {
        throw new Error('转换后的内容为空');
      }

      console.log('[FoxitDocEditor] Word转换成功，内容长度:', htmlContent.length);

      // 设置书签内容
      const bookmarkName = props.uploadContentBookmark || 'Content';
      const success = await setBookmarkValue(bookmarkName, htmlContent);

      createMessage.destroy('uploadContent');

      if (success) {
        createMessage.success('内容上传成功');
      } else {
        createMessage.warning('内容已转换，但设置书签失败，请检查文档是否包含对应书签');
      }
    } catch (error: any) {
      createMessage.destroy('uploadContent');
      createMessage.error('上传失败：' + (error.message || '未知错误'));
      console.error('[FoxitDocEditor] 上传内容失败:', error);
    } finally {
      uploadContentLoading.value = false;
    }

    // 返回false阻止默认上传行为
    return false;
  }

  /**
   * 发送消息到 iframe
   */
  function sendMessage(type: string, content: any): void {
    const iframeElement = document.getElementById(unref(iframeId)) as HTMLIFrameElement;
    if (!iframeElement || !iframeElement.contentWindow) {
      createMessage.error('iframe 未加载');
      return;
    }

    const data = {
      type: type,
      content: content,
    };
    iframeElement.contentWindow.postMessage(data, '*');
  }

  /**
   * 关闭编辑器
   */
  function handleCancel(): void {
    closeEditor();
    emit('close');
  }

  /**
   * 缩小到右侧（一屏双审模式）
   */
  function handleMinimizeToSide(): void {
    const currentFilePath = unref(filePath);
    if (!currentFilePath) {
      createMessage.warning('文件路径不存在');
      return;
    }

    const currentMode = config.value?.mode;
    const isEditMode = currentMode && currentMode !== 'view';

    // 如果是编辑模式，提示用户是否保存
    if (isEditMode) {
      createConfirm({
        iconType: 'warning',
        title: '提示',
        content: '切换到侧边栏模式前是否保存当前修改？',
        okText: '保存并切换',
        cancelText: '不保存',
        zIndex: 10000, // 确保显示在全屏弹窗之上
        onOk: async () => {
          // 先保存
          await handleSave();
          // 然后切换到侧边栏
          doMinimizeToSide(currentFilePath, currentMode);
        },
        onCancel: () => {
          // 不保存，直接切换
          doMinimizeToSide(currentFilePath, currentMode);
        },
      });
    } else {
      // 预览模式直接切换
      doMinimizeToSide(currentFilePath, currentMode);
    }
  }

  /**
   * 执行缩小到右侧的操作
   */
  function doMinimizeToSide(currentFilePath: string, currentMode?: string): void {
    // 关闭弹窗
    closeEditor();
    emit('close');

    // 打开右侧编辑器
    openSideEditor(currentFilePath, {
      mode: currentMode === 'view' ? 'view' : 'edit',
      title: config.value?.name || '文档',
    });

    // 触发 minimize 事件
    emit('minimize', currentFilePath);
  }

  /**
   * 打开公文助手
   */
  function handleDocumentAssistantClick(): void {
    aiAssistantRef.value?.open();
  }

  /**
   * 获取模式文本
   */
  function getModeText(mode?: string): string {
    const modeMap: Record<string, string> = {
      view: '文档预览',
      edit: '文档编辑',
      draft: '起草正文',
      taohong: '套红（前端）',
      taohongByServer: '套红（服务端）',
      redhead: '套红',
    };
    return modeMap[mode || 'view'] || '文档操作';
  }

  /**
   * 处理接收到的 iframe 消息
   */
  function handleMessage(event: MessageEvent): void {
    const type = event.data?.type;
    if (!type) {
      return;
    }

    switch (type) {
      case 'saveCode':
        // 获取保存状态码
        const saveCode = event.data.content;
        console.log('[FoxitDocEditor] saveCode ===>', saveCode);
        if (saveCode === 0 || saveCode === '0') {
          createMessage.success('保存成功');
        } else {
          createMessage.error(`保存失败，状态码: ${saveCode}`);
        }
        break;

      case 'DocumentLoaded':
        // 文档加载完成
        const status = event.data.content;
        console.log('[FoxitDocEditor] DocumentLoaded, status ===>', status);
        break;

      case 'downloadSuccess':
        // 下载成功
        console.log('[FoxitDocEditor] 下载成功');
        createMessage.success('下载成功');
        break;

      case 'downloadFailed':
        // 下载失败
        console.log('[FoxitDocEditor] 下载失败');
        createMessage.error('下载失败');
        break;

      default:
        console.log('[FoxitDocEditor] 收到未处理的消息类型:', type, event.data);
        break;
    }
  }

  // 组件挂载时添加消息监听
  // 监听来自AI助手的插入内容事件
  function handleAIInsertContent(event: CustomEvent) {
    const { content, mode, contentType } = event.detail || {};
    if (content && unref(visible)) {
      // 只有在编辑器打开时才响应
      // mode 可以是 'insert' 或 'replace'
      // contentType 可以是 'text' 或 'html'
      addContent(content, mode || 'insert', contentType || 'text');
    }
  }

  onMounted(() => {
    window.addEventListener('message', handleMessage, false);
    window.addEventListener('ai-insert-content', handleAIInsertContent as EventListener);
  });

  // 组件卸载时移除消息监听
  onBeforeUnmount(() => {
    window.removeEventListener('message', handleMessage, false);
    window.removeEventListener('ai-insert-content', handleAIInsertContent as EventListener);
  });
</script>

<style lang="less">
  .foxit-doc-editor-modal {
    .ant-modal-body {
      padding: 10px !important;
    }

    .header-txt {
      max-width: 80vw !important;
    }

    .basic-content {
      height: calc(100vh - 120px);
      min-height: 500px;
      position: relative;

      iframe {
        border: none;
      }
    }

    // 公文助手悬浮按钮
    .document-assistant-float-btn {
      position: absolute;
      right: 20px;
      top: 50%;
      transform: translateY(-50%);
      width: 60px;
      height: 120px;
      background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%);
      border-radius: 12px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 8px;
      cursor: pointer;
      box-shadow: 0 4px 16px rgba(30, 58, 138, 0.4), 0 2px 8px rgba(0, 0, 0, 0.2);
      transition: all 0.3s ease;
      z-index: 1000;
      padding: 12px 8px;

      &:hover {
        transform: translateY(-50%) scale(1.05);
        box-shadow: 0 6px 20px rgba(30, 58, 138, 0.5), 0 4px 12px rgba(0, 0, 0, 0.3);
      }

      &:active {
        transform: translateY(-50%) scale(0.98);
      }

      .btn-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }

      .btn-text {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        color: white;
        font-size: 13px;
        font-weight: 600;
        line-height: 1.2;
        letter-spacing: 0.5px;

        .text-line {
          white-space: nowrap;
        }
      }
    }
  }
</style>
