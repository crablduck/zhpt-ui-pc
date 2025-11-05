<template>
  <div class="ai-assistant-container">
    <!-- 悬浮按钮 -->
    <div 
      v-if="!visible" 
      class="ai-float-button" 
      @click="handleFloatButtonClick"
      @mousedown="handleFloatButtonMouseDown"
      :style="floatButtonStyle">
      <span class="ai-icon">🤖</span>
      <span class="ai-text">智能助理小亿</span>
    </div>

    <!-- 对话面板 -->
    <div v-if="visible" class="ai-panel" :style="panelStyle">
      <!-- 头部 -->
      <div class="ai-header">
        <div class="ai-header-left">
          <span class="ai-logo">🤖</span>
          <span class="ai-title">智能助理小亿</span>
        </div>
        <div class="ai-header-right">
          <a-button type="text" size="small" @click="handleMinimize">
            <MinusOutlined />
          </a-button>
          <a-button type="text" size="small" @click="handleClose">
            <CloseOutlined />
          </a-button>
        </div>
      </div>

      <!-- 标签页 -->
      <div class="ai-tabs">
        <div class="ai-tab-item" :class="{ active: activeTab === 'ai' }" @click="handleTabClick('ai')"> AI文档助手 </div>
        <div class="ai-tab-item" :class="{ active: activeTab === 'template' }" @click="handleTabClick('template')"> AI智能助理 </div>
        <!-- <div class="ai-tab-item" :class="{ active: activeTab === 'content' }" @click="activeTab = 'content'"> 如有 </div>
        <div class="ai-tab-item" :class="{ active: activeTab === 'help' }" @click="activeTab = 'help'"> 如有 </div> -->
      </div>

      <!-- 内容区域 -->
      <div class="ai-content">
        <!-- AI帮我写 -->
        <div v-if="activeTab === 'ai'" class="ai-write-section">
          <!-- 上半部分：输入区域 -->
          <div class="ai-write-top">
            <!-- 工具栏 -->
            <div class="ai-toolbar">
              <div class="ai-tool-label">工具</div>
              <div class="ai-tool-buttons">
                <a-button 
                  type="text" 
                  size="small"
                  :class="{ 'tool-active': selectedTool === 'summary' }"
                  @click="selectedTool = selectedTool === 'summary' ? '' : 'summary'">
                  📝 摘要
                </a-button>
                <a-button 
                  type="text" 
                  size="small"
                  :class="{ 'tool-active': selectedTool === 'expand' }"
                  @click="selectedTool = selectedTool === 'expand' ? '' : 'expand'">
                  ✨ 扩写
                </a-button>
                <a-button 
                  type="text" 
                  size="small"
                  :class="{ 'tool-active': selectedTool === 'polish' }"
                  @click="selectedTool = selectedTool === 'polish' ? '' : 'polish'">
                  💎 润色
                </a-button>
                <a-button 
                  type="text" 
                  size="small"
                  :class="{ 'tool-active': selectedTool === 'correct' }"
                  @click="selectedTool = selectedTool === 'correct' ? '' : 'correct'">
                  ✅ 纠错
                </a-button>
              </div>
            </div>

            <!-- 内容标题 -->
            <div class="ai-section-title">内容</div>

            <!-- 输入框 -->
            <div class="ai-input-wrapper">
              <a-textarea
                v-model:value="inputContent"
                :rows="4"
                placeholder="请输入需要生成的要求，如：根据内容，请帮我写一个公文，200字"
                class="ai-textarea" />
              <div class="ai-input-hint"> 请输入至少一个字符 </div>
            </div>

            <!-- 生成按钮 -->
            <div class="ai-action-section">
              <a-button 
                v-if="!generatedContent"
                type="primary" 
                block 
                size="large" 
                :loading="generating" 
                @click="handleGenerate">
                生成
              </a-button>
              <template v-else>
                <a-button 
                  v-if="isFoxitEditorActive"
                  type="primary" 
                  block 
                  size="large" 
                  @click="handleInsertContent">
                  插入内容
                </a-button>
                <a-button 
                  block 
                  size="large" 
                  :style="{ marginTop: isFoxitEditorActive ? '8px' : '0' }"
                  @click="handleRegenerate">
                  重新生成
                </a-button>
              </template>
            </div>
          </div>

          <!-- 下半部分：生成结果展示 -->
          <div v-if="displayContent" class="ai-result-section">
            <div class="ai-result-header">
              <span class="ai-result-title">生成结果</span>
              <a-button type="text" size="small" @click="handleCopy">
                <CopyOutlined /> 复制
              </a-button>
            </div>
            <div class="ai-result-content">
              {{ displayContent }}
            </div>
          </div>
        </div>

        <!-- 其他标签页内容（占位） -->
        <div v-else class="ai-placeholder">
          <Empty description="功能开发中..." />
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, nextTick, onMounted, onBeforeUnmount, type CSSProperties } from 'vue';
  import { MinusOutlined, CloseOutlined, CopyOutlined } from '@ant-design/icons-vue';
  import { message, Empty } from 'ant-design-vue';
  import { defHttp } from '/@/utils/http/axios';

  const DEFAULT_SYSTEM_PROMPT = '你是ETong公司的一个专业的AI助手';
  
  // 工具对应的 systemPrompt
  const TOOL_PROMPTS = {
    summary: '你是一个专业的文本摘要助手。请用简洁准确的语言提取核心要点,保持客观中立,突出关键信息。摘要应该条理清晰、逻辑严谨。',
    expand: '你是一个专业的文本扩写助手。请在保持原意的基础上,丰富内容细节,添加合理的背景信息、具体例子和深入阐述,使文本更加充实完整,字数至少为原文的三倍。',
    polish: '你是一个专业的文本润色助手。请优化文字表达,使语言更加流畅优美、准确得体,提升整体质量和可读性,同时保持原文核心意思不变。',
    correct: '请扮演一位资深的公文写作与审校专家。请仔细检查以下公文内容，找出其中的错误并进行修正。',
  };

  // 状态
  const visible = ref(false);
  const activeTab = ref('ai');
  const inputContent = ref('');
  const generating = ref(false);
  const generatedContent = ref(''); // 完整生成的内容
  const displayContent = ref(''); // 打字机显示的内容
  const typingTimer = ref<number | null>(null); // 打字机定时器
  const isOneTimeMode = ref(false); // 是否是一次性模式（插入后关闭）
  const selectedTool = ref<string>(''); // 选中的工具
  const isFoxitEditorActive = ref(false); // Foxit 编辑器是否打开

  // 拖拽相关状态
  const isDragging = ref(false);
  const dragStartX = ref(0);
  const dragStartY = ref(0);
  const floatButtonPosition = ref({
    right: 20,
    bottom: 20,
  });

  // 悬浮按钮样式
  const floatButtonStyle = computed<CSSProperties>(() => ({
    position: 'fixed',
    right: `${floatButtonPosition.value.right}px`,
    bottom: `${floatButtonPosition.value.bottom}px`,
    zIndex: 99999,
    cursor: isDragging.value ? 'grabbing' : 'grab',
  }));

  // 面板样式
  const panelStyle = computed<CSSProperties>(() => ({
    position: 'fixed',
    right: '20px',
    top: '50%',
    transform: 'translateY(-50%)',
    zIndex: 99999,
  }));

  // 处理悬浮按钮鼠标按下事件
  function handleFloatButtonMouseDown(e: MouseEvent) {
    isDragging.value = false;
    dragStartX.value = e.clientX;
    dragStartY.value = e.clientY;

    const startRight = floatButtonPosition.value.right;
    const startBottom = floatButtonPosition.value.bottom;

    function handleMouseMove(moveEvent: MouseEvent) {
      const deltaX = dragStartX.value - moveEvent.clientX;
      const deltaY = dragStartY.value - moveEvent.clientY; // 修正：从下往上是正方向

      // 如果移动距离超过5px，认为是拖拽而不是点击
      if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
        isDragging.value = true;
      }

      // 更新位置
      const newRight = startRight + deltaX;
      const newBottom = startBottom + deltaY;

      // 边界限制
      const maxRight = window.innerWidth - 60; // 60是按钮宽度
      const maxBottom = window.innerHeight - 48; // 48是按钮高度

      floatButtonPosition.value = {
        right: Math.max(0, Math.min(newRight, maxRight)),
        bottom: Math.max(0, Math.min(newBottom, maxBottom)),
      };
    }

    function handleMouseUp() {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      
      // 延迟重置 isDragging，防止点击事件触发
      setTimeout(() => {
        isDragging.value = false;
      }, 100);
    }

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }

  function handleTabClick(tab: string) {
    if (tab === 'template') {
      message.info('AI智能助理功能建设中，敬请期待');
    }
    activeTab.value = tab;
  }

  // 处理悬浮按钮点击事件
  function handleFloatButtonClick() {
    // 如果是拖拽，不触发打开
    if (isDragging.value) {
      return;
    }
    handleOpen();
  }

  // 打开面板（手动打开，非一次性模式）
  function handleOpen() {
    visible.value = true;
    isOneTimeMode.value = false; // 手动打开，不是一次性模式
    insertMode.value = 'insert'; // 默认使用插入模式
  }

  // 最小化（隐藏）
  function handleMinimize() {
    visible.value = false;
  }

  // 关闭
  function handleClose() {
    visible.value = false;
    // 清除打字机定时器
    if (typingTimer.value) {
      clearInterval(typingTimer.value);
      typingTimer.value = null;
    }
    // 重置状态
    inputContent.value = '';
    generatedContent.value = '';
    displayContent.value = '';
    activeTab.value = 'ai';
    isOneTimeMode.value = false;
    insertMode.value = 'insert';
  }

  // 打字机效果
  function typewriterEffect(text: string, speed = 30) {
    displayContent.value = '';
    let index = 0;

    // 清除之前的定时器
    if (typingTimer.value) {
      clearInterval(typingTimer.value);
    }

    typingTimer.value = window.setInterval(() => {
      if (index < text.length) {
        displayContent.value += text[index];
        index++;
        
        // 自动滚动到底部
        nextTick(() => {
          const resultContent = document.querySelector('.ai-result-content');
          if (resultContent) {
            resultContent.scrollTop = resultContent.scrollHeight;
          }
        });
      } else {
        if (typingTimer.value) {
          clearInterval(typingTimer.value);
          typingTimer.value = null;
        }
        message.success('生成完成！');
      }
    }, speed);
  }

  // 生成内容
  async function handleGenerate() {
    if (!inputContent.value.trim()) {
      message.warning('请输入内容');
      return;
    }

    generating.value = true;
    generatedContent.value = '';
    displayContent.value = '';

    try {
      // 根据选中的工具动态设置 systemPrompt
      const systemPrompt = selectedTool.value 
        ? TOOL_PROMPTS[selectedTool.value] 
        : DEFAULT_SYSTEM_PROMPT;

      console.log('[AI助手] 使用工具:', selectedTool.value || '默认', '| Prompt:', systemPrompt);

      const aiText = await fetchAiResponse(inputContent.value.trim(), systemPrompt);

      if (!aiText) {
        message.warning('未获取到生成内容，请稍后重试');
        return;
      }

      generatedContent.value = aiText;

      // 启动打字机效果
      nextTick(() => {
        typewriterEffect(aiText, 30);
      });
    } catch (error) {
      console.error('AI生成失败:', error);
      message.error('生成失败，请稍后再试');
    } finally {
      generating.value = false;
    }
  }

  async function fetchAiResponse(query: string, systemPrompt: string = DEFAULT_SYSTEM_PROMPT): Promise<string> {
    const response = await defHttp.get(
      {
        url: '/AiApi/client/simple/chat',
        params: {
          query,
          systemPrompt,
        },
      },
      {
        // 关闭统一数据转换，兼容未遵循标准响应格式的接口
        isTransformResponse: false,
        errorMessageMode: 'none',
        // 关闭 URL 前缀拼接，因为 /AiApi 是独立服务
        joinPrefix: false,
        // 不拼接 apiUrl 基础地址
        apiUrl: '',
      },
    );

    const text = extractAiText(response);
    if (!text) {
      throw new Error('EMPTY_AI_RESPONSE');
    }
    return text;
  }

  function extractAiText(response: unknown): string {
    if (!response) return '';

    if (typeof response === 'string') {
      return response.trim();
    }

    if (Array.isArray(response)) {
      for (const item of response) {
        const value = extractAiText(item);
        if (value) return value;
      }
      return '';
    }

    if (typeof response === 'object') {
      const record = response as Record<string, any>;
      const candidates: unknown[] = [
        record.data,
        record.result,
        record.content,
        record.message,
        record.msg,
        record.text,
        (record.data as Record<string, any> | undefined)?.content,
        (record.data as Record<string, any> | undefined)?.result,
        (record.data as Record<string, any> | undefined)?.text,
        (record.data as Record<string, any> | undefined)?.message,
        (record.data as Record<string, any> | undefined)?.msg,
        (record.data as Record<string, any> | undefined)?.choices?.[0]?.message?.content,
        (record.choices as any)?.[0]?.message?.content,
      ];

      for (const item of candidates) {
        if (typeof item === 'string' && item.trim()) {
          return item.trim();
        }
      }
    }

    return '';
  }

  // 重新生成
  function handleRegenerate() {
    // 清除之前的内容和定时器
    if (typingTimer.value) {
      clearInterval(typingTimer.value);
      typingTimer.value = null;
    }
    generatedContent.value = '';
    displayContent.value = '';
    
    // 重新生成
    handleGenerate();
  }

  // 插入模式：insert(插入内容) 或 replace(替换选中内容)
  const insertMode = ref<'insert' | 'replace'>('insert');

  // 插入内容到Foxit编辑器
  function handleInsertContent() {
    const content = generatedContent.value;
    if (!content) {
      message.warning('没有可插入的内容');
      return;
    }

    try {
      // 查找页面中的Foxit编辑器实例
      // 通过自定义事件的方式通知编辑器插入内容
      const event = new CustomEvent('ai-insert-content', {
        detail: { 
          content,
          mode: insertMode.value, // 传递插入模式
        },
      });
      window.dispatchEvent(event);
      
      const modeText = insertMode.value === 'replace' ? '替换' : '插入';
      message.success(`内容已${modeText}到编辑器`);
      
      // 如果是一次性模式（从 ai-continue 事件来的），插入后关闭面板
      if (isOneTimeMode.value) {
        console.log('[AIAssistant] 一次性模式，插入后自动关闭');
        handleClose();
      } else {
        // 非一次性模式，清空生成结果，允许继续使用
        console.log('[AIAssistant] 非一次性模式，保持打开状态');
        generatedContent.value = '';
        displayContent.value = '';
      }
    } catch (error) {
      console.error('插入内容失败:', error);
      message.error('插入内容失败');
    }
  }

  // 复制内容
  async function handleCopy() {
    if (!generatedContent.value) {
      message.warning('没有可复制的内容');
      return;
    }

    try {
      await navigator.clipboard.writeText(generatedContent.value);
      message.success('已复制到剪贴板');
    } catch (error) {
      // 降级方案
      const textarea = document.createElement('textarea');
      textarea.value = generatedContent.value;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        message.success('已复制到剪贴板');
      } catch (err) {
        message.error('复制失败');
      }
      document.body.removeChild(textarea);
    }
  }

  /**
   * 打开面板并设置内容（通过事件打开，为一次性模式）
   * @param content - 要设置的内容
   * @param mode - 插入模式：'insert' 或 'replace'
   * @param tool - 工具类型：'summary'、'expand'、'polish'、'correct'
   * @param autoGenerate - 是否自动生成
   */
  function openWithContent(content: string, mode: 'insert' | 'replace' = 'insert', tool?: string, autoGenerate: boolean = false) {
    // 设置内容和模式
    inputContent.value = content;
    insertMode.value = mode;
    isOneTimeMode.value = true; // 通过事件打开，设置为一次性模式
    
    // 清空之前的生成结果
    if (typingTimer.value) {
      clearInterval(typingTimer.value);
      typingTimer.value = null;
    }
    generatedContent.value = '';
    displayContent.value = '';
    
    // 设置工具类型
    if (tool && ['summary', 'expand', 'polish', 'correct'].includes(tool)) {
      selectedTool.value = tool;
    } else {
      selectedTool.value = '';
    }
    
    // 打开面板
    visible.value = true;
    activeTab.value = 'ai';
    
    console.log('[AIAssistant] 已打开面板（一次性模式），内容:', content, '模式:', mode, '工具:', tool, '自动生成:', autoGenerate);
    
    // 如果需要自动生成，延迟执行以确保面板已完全打开
    if (autoGenerate) {
      nextTick(() => {
        handleGenerate();
      });
    }
  }

  /**
   * 监听全局事件：打开 AI 助手
   */
  function handleAIAssistantOpen(event: CustomEvent) {
    const { content, mode, tool, autoGenerate = true } = event.detail || {};
    if (content) {
      openWithContent(content, mode || 'insert', tool, autoGenerate);
    }
  }

  // 对外暴露方法
  defineExpose({
    open: handleOpen,
    close: handleClose,
    openWithContent,
    setContent: (content: string) => {
      inputContent.value = content;
    },
    setMode: (mode: 'insert' | 'replace') => {
      insertMode.value = mode;
    },
  });

  /**
   * 监听 Foxit 编辑器状态变化
   */
  function handleFoxitEditorStatusChange(event: CustomEvent) {
    const { status } = event.detail || {};
    isFoxitEditorActive.value = status === 'opened';
    console.log('[AIAssistant] Foxit 编辑器状态:', status, '| 可插入内容:', isFoxitEditorActive.value);
  }

  // 组件挂载时添加全局事件监听
  onMounted(() => {
    window.addEventListener('ai-assistant-open', handleAIAssistantOpen as EventListener);
    window.addEventListener('foxit-editor-status', handleFoxitEditorStatusChange as EventListener);
    console.log('[AIAssistant] 已添加全局事件监听器');
  });

  // 组件卸载时移除全局事件监听
  onBeforeUnmount(() => {
    window.removeEventListener('ai-assistant-open', handleAIAssistantOpen as EventListener);
    window.removeEventListener('foxit-editor-status', handleFoxitEditorStatusChange as EventListener);
    console.log('[AIAssistant] 已移除全局事件监听器');
  });
</script>

<style lang="less" scoped>
  // 医疗行业主题色定义
  @medical-primary: #3772FF;
  @medical-primary-light: #5B8FFF;
  @medical-primary-dark: #2059E0;
  @medical-secondary: #00D9C0;
  @medical-bg: #F8FAFB;
  @medical-border: #E5EAF0;
  @medical-text-primary: #2C3E50;
  @medical-text-secondary: #64748B;
  @medical-success: #10B981;
  @medical-shadow: rgba(55, 114, 255, 0.15);

  .ai-assistant-container {
    // 悬浮按钮 - 医疗风格圆形设计
    .ai-float-button {
      display: flex;
      align-items: center;
      padding: 14px;
      background: linear-gradient(135deg, @medical-primary 0%, @medical-primary-light 100%);
      color: white;
      border-radius: 28px;
      cursor: pointer;
      box-shadow: 0 4px 16px @medical-shadow, 0 2px 8px rgba(55, 114, 255, 0.08);
      transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      user-select: none;
      overflow: hidden;
      border: 2px solid rgba(255, 255, 255, 0.3);

      &:hover {
        transform: translateY(-3px) scale(1.02);
        box-shadow: 0 8px 24px @medical-shadow, 0 4px 12px rgba(55, 114, 255, 0.12);
        padding-right: 22px;

        .ai-text {
          max-width: 120px;
          margin-left: 10px;
          opacity: 1;
        }
      }

      &:active {
        transform: translateY(-1px) scale(1);
      }

      .ai-icon {
        font-size: 22px;
        filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1));
      }

      .ai-text {
        font-size: 14px;
        font-weight: 600;
        white-space: nowrap;
        overflow: hidden;
        max-width: 0;
        margin-left: 0;
        opacity: 0;
        letter-spacing: 0.3px;
        transition: max-width 0.4s cubic-bezier(0.4, 0, 0.2, 1), 
                    opacity 0.4s cubic-bezier(0.4, 0, 0.2, 1), 
                    margin-left 0.4s cubic-bezier(0.4, 0, 0.2, 1);
      }
    }

    // 对话面板 - 医疗风格简洁设计
    .ai-panel {
      width: 380px;
      max-height: 85vh;
      background: #ffffff;
      border-radius: 16px;
      box-shadow: 0 12px 48px rgba(55, 114, 255, 0.12), 
                  0 4px 16px rgba(0, 0, 0, 0.08);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      border: 1px solid @medical-border;

      // 头部 - 清爽的医疗风格
      .ai-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 16px 20px;
        background: linear-gradient(135deg, @medical-primary 0%, @medical-primary-light 100%);
        color: white;
        position: relative;
        
        &::after {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, 
            rgba(255, 255, 255, 0) 0%, 
            rgba(255, 255, 255, 0.3) 50%, 
            rgba(255, 255, 255, 0) 100%);
        }

        .ai-header-left {
          display: flex;
          align-items: center;
          gap: 10px;

          .ai-logo {
            font-size: 22px;
            filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.1));
          }

          .ai-title {
            font-size: 16px;
            font-weight: 600;
            letter-spacing: 0.5px;
          }
        }

        .ai-header-right {
          display: flex;
          gap: 6px;

          :deep(.ant-btn) {
            color: white;
            border-radius: 8px;
            transition: all 0.3s ease;

            &:hover {
              background: rgba(255, 255, 255, 0.2);
              transform: scale(1.05);
            }
          }
        }
      }

      // 标签页 - 医疗风格简约设计
      .ai-tabs {
        display: flex;
        border-bottom: 1px solid @medical-border;
        background: @medical-bg;
        padding: 0 8px;

        .ai-tab-item {
          flex: 1;
          padding: 14px 12px;
          text-align: center;
          font-size: 14px;
          color: @medical-text-secondary;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          border-bottom: 3px solid transparent;
          position: relative;
          font-weight: 500;

          &:hover {
            color: @medical-primary;
            background: rgba(55, 114, 255, 0.05);
          }

          &.active {
            color: @medical-primary;
            font-weight: 600;
            border-bottom-color: @medical-primary;
            background: white;
            
            &::before {
              content: '';
              position: absolute;
              top: 0;
              left: 0;
              right: 0;
              height: 3px;
              background: linear-gradient(90deg, 
                transparent 0%, 
                @medical-primary 50%, 
                transparent 100%);
              opacity: 0.3;
            }
          }
        }
      }

      // 内容区域
      .ai-content {
        flex: 1;
        overflow: hidden;
        display: flex;
        flex-direction: column;

        // AI帮我写
        .ai-write-section {
          flex: 1;
          display: flex;
          flex-direction: column;
          overflow: hidden;

          // 上半部分：输入区域 - 医疗风格
          .ai-write-top {
            flex-shrink: 0;
            padding: 20px;
            overflow-y: auto;
            background: white;

            .ai-toolbar {
              margin-bottom: 18px;
              padding-bottom: 16px;
              border-bottom: 1px dashed @medical-border;

              .ai-tool-label {
                font-size: 14px;
                font-weight: 600;
                color: @medical-text-primary;
                display: flex;
                align-items: center;
                margin-bottom: 12px;
                
                &::before {
                  content: '';
                  width: 4px;
                  height: 16px;
                  background: @medical-primary;
                  margin-right: 8px;
                  border-radius: 2px;
                }
              }

              .ai-tool-buttons {
                display: flex;
                align-items: center;
                flex-wrap: wrap;
                gap: 8px;
              }

              :deep(.ant-btn) {
                font-size: 13px;
                color: @medical-text-secondary;
                border-radius: 8px;
                border: 1.5px solid @medical-border;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                padding: 5px 14px;
                height: 32px;
                font-weight: 500;
                position: relative;
                overflow: hidden;
                line-height: 1.4;
                display: inline-flex;
                align-items: center;
                justify-content: center;

                &:hover {
                  color: @medical-primary;
                  background: rgba(55, 114, 255, 0.06);
                  border-color: @medical-primary;
                  transform: translateY(-1px);
                  box-shadow: 0 2px 8px rgba(55, 114, 255, 0.15);
                }
                
                // 选中状态
                &.tool-active {
                  color: white;
                  background: linear-gradient(135deg, @medical-primary 0%, @medical-primary-light 100%);
                  border-color: @medical-primary;
                  font-weight: 600;
                  box-shadow: 0 3px 12px rgba(55, 114, 255, 0.3),
                              inset 0 1px 0 rgba(255, 255, 255, 0.2);
                  transform: scale(1.05);
                  
                  // 添加光泽效果
                  &::before {
                    content: '';
                    position: absolute;
                    top: 0;
                    left: -100%;
                    width: 100%;
                    height: 100%;
                    background: linear-gradient(90deg, 
                      transparent 0%, 
                      rgba(255, 255, 255, 0.3) 50%, 
                      transparent 100%);
                    animation: shine 0.6s ease;
                  }
                  
                  &:hover {
                    transform: scale(1.05) translateY(-1px);
                    box-shadow: 0 4px 16px rgba(55, 114, 255, 0.4),
                                inset 0 1px 0 rgba(255, 255, 255, 0.2);
                  }
                }
              }
              
              // 光泽动画
              @keyframes shine {
                to {
                  left: 100%;
                }
              }
            }

            .ai-section-title {
              font-size: 14px;
              font-weight: 600;
              color: @medical-text-primary;
              margin-bottom: 14px;
              margin-top: 18px;
              display: flex;
              align-items: center;
              
              &::before {
                content: '';
                width: 4px;
                height: 16px;
                background: @medical-secondary;
                margin-right: 8px;
                border-radius: 2px;
              }
            }

            .ai-input-wrapper {
              margin-bottom: 18px;

              .ai-textarea {
                border-radius: 12px;
                resize: none;
                border: 2px solid @medical-border;
                transition: all 0.3s ease;
                padding: 12px 14px;
                font-size: 14px;
                line-height: 1.6;

                &:hover {
                  border-color: lighten(@medical-primary, 20%);
                }

                &:focus {
                  border-color: @medical-primary;
                  box-shadow: 0 0 0 4px rgba(55, 114, 255, 0.08);
                }
              }

              .ai-input-hint {
                margin-top: 10px;
                font-size: 12px;
                color: @medical-text-secondary;
                padding-left: 4px;
                
                &::before {
                  content: '💡 ';
                  margin-right: 4px;
                }
              }
            }

            .ai-action-section {
              margin-top: 24px;

              :deep(.ant-btn-primary) {
                background: linear-gradient(135deg, @medical-primary 0%, @medical-primary-light 100%);
                border: none;
                border-radius: 12px;
                height: 44px;
                font-size: 15px;
                font-weight: 600;
                box-shadow: 0 4px 12px rgba(55, 114, 255, 0.2);
                transition: all 0.3s ease;

                &:hover {
                  transform: translateY(-2px);
                  box-shadow: 0 6px 20px rgba(55, 114, 255, 0.3);
                }

                &:active {
                  transform: translateY(0);
                }
              }

              :deep(.ant-btn):not(.ant-btn-primary) {
                border-radius: 12px;
                height: 44px;
                font-size: 15px;
                font-weight: 500;
                border: 2px solid @medical-border;
                color: @medical-text-secondary;
                transition: all 0.3s ease;

                &:hover {
                  border-color: @medical-primary;
                  color: @medical-primary;
                  background: rgba(55, 114, 255, 0.04);
                }
              }
            }
          }

          // 下半部分：生成结果区域 - 医疗风格卡片设计
          .ai-result-section {
            flex: 1;
            display: flex;
            flex-direction: column;
            border-top: 2px solid @medical-border;
            background: @medical-bg;
            overflow: hidden;
            margin: 0 20px 20px 20px;
            border-radius: 12px;
            box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);

            .ai-result-header {
              flex-shrink: 0;
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 14px 16px;
              background: linear-gradient(135deg, 
                rgba(55, 114, 255, 0.05) 0%, 
                rgba(55, 114, 255, 0.02) 100%);
              border-bottom: 2px solid @medical-border;

              .ai-result-title {
                font-size: 14px;
                font-weight: 600;
                color: @medical-text-primary;
                display: flex;
                align-items: center;
                
                &::before {
                  content: '✨';
                  margin-right: 6px;
                  font-size: 16px;
                }
              }

              :deep(.ant-btn) {
                color: @medical-primary;
                border-radius: 8px;
                transition: all 0.3s ease;

                &:hover {
                  background: rgba(55, 114, 255, 0.1);
                  transform: scale(1.05);
                }
              }
            }

            .ai-result-content {
              flex: 1;
              padding: 18px;
              overflow-y: auto;
              background: #ffffff;
              color: @medical-text-primary;
              font-size: 14px;
              line-height: 1.8;
              white-space: pre-wrap;
              word-wrap: break-word;
              letter-spacing: 0.3px;
              
              // 打字机光标效果
              &::after {
                content: '|';
                animation: blink 1s infinite;
                margin-left: 2px;
                color: @medical-primary;
                font-weight: bold;
              }

              // 滚动到底部
              scroll-behavior: smooth;

              // 自定义滚动条 - 医疗蓝色
              &::-webkit-scrollbar {
                width: 8px;
              }

              &::-webkit-scrollbar-track {
                background: @medical-bg;
                border-radius: 4px;
              }

              &::-webkit-scrollbar-thumb {
                background: lighten(@medical-primary, 30%);
                border-radius: 4px;
                transition: background 0.3s ease;

                &:hover {
                  background: @medical-primary;
                }
              }
            }
          }
        }

        // 占位内容 - 医疗风格空状态
        .ai-placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 300px;
          background: linear-gradient(135deg, 
            rgba(55, 114, 255, 0.03) 0%, 
            rgba(0, 217, 192, 0.03) 100%);
          
          :deep(.ant-empty) {
            .ant-empty-image {
              svg {
                fill: @medical-primary;
                opacity: 0.3;
              }
            }
            
            .ant-empty-description {
              color: @medical-text-secondary;
              font-size: 14px;
            }
          }
        }
      }

      // 打字机光标动画 - 更柔和的闪烁
      @keyframes blink {
        0%, 45% {
          opacity: 1;
        }
        50%, 100% {
          opacity: 0;
        }
      }

      // 自定义滚动条 - 医疗蓝色主题
      .ai-content::-webkit-scrollbar {
        width: 8px;
      }

      .ai-content::-webkit-scrollbar-track {
        background: @medical-bg;
        border-radius: 4px;
      }

      .ai-content::-webkit-scrollbar-thumb {
        background: lighten(@medical-primary, 30%);
        border-radius: 4px;
        transition: background 0.3s ease;

        &:hover {
          background: @medical-primary;
        }
      }
    }
  }
</style>
