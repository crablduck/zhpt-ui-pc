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
      <span class="ai-text">智能助理</span>
    </div>

    <!-- 对话面板 -->
    <div v-if="visible" class="ai-panel" :style="panelStyle">
      <!-- 头部 -->
      <div class="ai-header">
        <div class="ai-header-left">
          <span class="ai-logo">🤖</span>
          <span class="ai-title">智能助理</span>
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
        <div class="ai-tab-item" :class="{ active: activeTab === 'ai' }" @click="activeTab = 'ai'"> AI帮我写 </div>
        <div class="ai-tab-item" :class="{ active: activeTab === 'template' }" @click="activeTab = 'template'"> 如有 </div>
        <div class="ai-tab-item" :class="{ active: activeTab === 'content' }" @click="activeTab = 'content'"> 如有 </div>
        <div class="ai-tab-item" :class="{ active: activeTab === 'help' }" @click="activeTab = 'help'"> 如有 </div>
      </div>

      <!-- 内容区域 -->
      <div class="ai-content">
        <!-- AI帮我写 -->
        <div v-if="activeTab === 'ai'" class="ai-write-section">
          <!-- 上半部分：输入区域 -->
          <div class="ai-write-top">
            <!-- 工具栏 -->
            <div class="ai-toolbar">
              <div class="ai-tool-group">
                <span class="ai-tool-label">工具</span>
                <a-button type="text" size="small">如有</a-button>
                <a-button type="text" size="small">如有</a-button>
                <a-button type="text" size="small">如有</a-button>
                <a-button type="text" size="small">如有</a-button>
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
                  type="primary" 
                  block 
                  size="large" 
                  @click="handleInsertContent">
                  插入内容
                </a-button>
                <a-button 
                  block 
                  size="large" 
                  style="margin-top: 8px" 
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
          <a-empty description="功能开发中..." />
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, nextTick, onMounted, onBeforeUnmount, type CSSProperties } from 'vue';
  import { MinusOutlined, CloseOutlined, CopyOutlined } from '@ant-design/icons-vue';
  import { message } from 'ant-design-vue';
  import { defHttp } from '/@/utils/http/axios';

  const DEFAULT_SYSTEM_PROMPT = '你是ETong公司的一个专业的AI助手';

  // 状态
  const visible = ref(false);
  const activeTab = ref('ai');
  const inputContent = ref('');
  const generating = ref(false);
  const generatedContent = ref(''); // 完整生成的内容
  const displayContent = ref(''); // 打字机显示的内容
  const typingTimer = ref<number | null>(null); // 打字机定时器
  const isOneTimeMode = ref(false); // 是否是一次性模式（插入后关闭）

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

    // 模拟生成过程（延迟1秒后开始打字机效果）
    try {
      const aiText = await fetchAiResponse(inputContent.value.trim());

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

  async function fetchAiResponse(query: string): Promise<string> {
    const response = await defHttp.get(
      {
        url: '/AiApi/client/simple/chat',
        params: {
          query,
          systemPrompt: DEFAULT_SYSTEM_PROMPT,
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
   */
  function openWithContent(content: string, mode: 'insert' | 'replace' = 'insert') {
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
    
    // 打开面板
    visible.value = true;
    activeTab.value = 'ai';
    
    console.log('[AIAssistant] 已打开面板（一次性模式），内容:', content, '模式:', mode);
  }

  /**
   * 监听全局事件：打开 AI 助手
   */
  function handleAIAssistantOpen(event: CustomEvent) {
    const { content, mode } = event.detail || {};
    if (content) {
      openWithContent(content, mode || 'insert');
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

  // 组件挂载时添加全局事件监听
  onMounted(() => {
    window.addEventListener('ai-assistant-open', handleAIAssistantOpen as EventListener);
    console.log('[AIAssistant] 已添加全局事件监听器');
  });

  // 组件卸载时移除全局事件监听
  onBeforeUnmount(() => {
    window.removeEventListener('ai-assistant-open', handleAIAssistantOpen as EventListener);
    console.log('[AIAssistant] 已移除全局事件监听器');
  });
</script>

<style lang="less" scoped>
  .ai-assistant-container {
    // 悬浮按钮
    .ai-float-button {
      display: flex;
      align-items: center;
      padding: 12px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 24px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
      transition: transform 0.4s ease, box-shadow 0.4s ease, padding 0.4s ease;
      user-select: none;
      overflow: hidden;

      &:hover {
        transform: translateY(-2px);
        box-shadow: 0 6px 20px rgba(102, 126, 234, 0.5);
        padding-right: 20px;

        .ai-text {
          max-width: 120px;
          margin-left: 8px;
          opacity: 1;
        }
      }

      .ai-icon {
        font-size: 20px;
      }

      .ai-text {
        font-size: 14px;
        font-weight: 500;
        white-space: nowrap;
        overflow: hidden;
        max-width: 0;
        margin-left: 0;
        opacity: 0;
        transition: max-width 0.4s ease, opacity 0.4s ease, margin-left 0.4s ease;
      }
    }

    // 对话面板
    .ai-panel {
      width: 360px;
      max-height: 80vh;
      background: #ffffff;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12);
      display: flex;
      flex-direction: column;
      overflow: hidden;

      // 头部
      .ai-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;

        .ai-header-left {
          display: flex;
          align-items: center;
          gap: 8px;

          .ai-logo {
            font-size: 20px;
          }

          .ai-title {
            font-size: 16px;
            font-weight: 500;
          }
        }

        .ai-header-right {
          display: flex;
          gap: 4px;

          :deep(.ant-btn) {
            color: white;

            &:hover {
              background: rgba(255, 255, 255, 0.2);
            }
          }
        }
      }

      // 标签页
      .ai-tabs {
        display: flex;
        border-bottom: 1px solid #f0f0f0;
        background: #fafafa;

        .ai-tab-item {
          flex: 1;
          padding: 12px 8px;
          text-align: center;
          font-size: 14px;
          color: #666;
          cursor: pointer;
          transition: all 0.3s;
          border-bottom: 2px solid transparent;

          &:hover {
            color: #667eea;
            background: #f5f5f5;
          }

          &.active {
            color: #667eea;
            font-weight: 500;
            border-bottom-color: #667eea;
            background: white;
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

          // 上半部分：输入区域
          .ai-write-top {
            flex-shrink: 0;
            padding: 16px;
            overflow-y: auto;

            .ai-toolbar {
              margin-bottom: 16px;

              .ai-tool-group {
                display: flex;
                align-items: center;
                flex-wrap: wrap;
                gap: 8px;

                .ai-tool-label {
                  font-size: 14px;
                  font-weight: 500;
                  color: #333;
                }

                :deep(.ant-btn) {
                  font-size: 13px;
                  color: #666;
                  border-radius: 4px;

                  &:hover {
                    color: #667eea;
                    background: #f0f2ff;
                  }
                }
              }
            }

            .ai-section-title {
              font-size: 14px;
              font-weight: 500;
              color: #333;
              margin-bottom: 12px;
              margin-top: 16px;
            }

            .ai-input-wrapper {
              margin-bottom: 16px;

              .ai-textarea {
                border-radius: 8px;
                resize: none;

                &:focus {
                  border-color: #667eea;
                  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.1);
                }
              }

              .ai-input-hint {
                margin-top: 8px;
                font-size: 12px;
                color: #999;
              }
            }

            .ai-action-section {
              margin-top: 20px;

              :deep(.ant-btn-primary) {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                border: none;
                border-radius: 8px;
                height: 40px;
                font-size: 15px;

                &:hover {
                  opacity: 0.9;
                }
              }

              :deep(.ant-btn):not(.ant-btn-primary) {
                border-radius: 8px;
                height: 40px;
                font-size: 15px;
              }
            }
          }

          // 下半部分：生成结果区域
          .ai-result-section {
            flex: 1;
            display: flex;
            flex-direction: column;
            border-top: 1px solid #e8e8e8;
            background: #fafafa;
            overflow: hidden;

            .ai-result-header {
              flex-shrink: 0;
              display: flex;
              justify-content: space-between;
              align-items: center;
              padding: 12px 16px;
              background: #f7f8fa;
              border-bottom: 1px solid #e8e8e8;

              .ai-result-title {
                font-size: 14px;
                font-weight: 500;
                color: #333;
              }

              :deep(.ant-btn) {
                color: #667eea;

                &:hover {
                  background: #f0f2ff;
                }
              }
            }

            .ai-result-content {
              flex: 1;
              padding: 16px;
              overflow-y: auto;
              background: #ffffff;
              color: #333;
              font-size: 14px;
              line-height: 1.8;
              white-space: pre-wrap;
              word-wrap: break-word;
              
              // 打字机光标效果
              &::after {
                content: '|';
                animation: blink 1s infinite;
                margin-left: 2px;
              }

              // 滚动到底部
              scroll-behavior: smooth;

              // 自定义滚动条
              &::-webkit-scrollbar {
                width: 6px;
              }

              &::-webkit-scrollbar-track {
                background: #f5f5f5;
                border-radius: 3px;
              }

              &::-webkit-scrollbar-thumb {
                background: #d0d0d0;
                border-radius: 3px;

                &:hover {
                  background: #b0b0b0;
                }
              }
            }
          }
        }

        // 占位内容
        .ai-placeholder {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 300px;
        }
      }

      // 打字机光标动画
      @keyframes blink {
        0%, 50% {
          opacity: 1;
        }
        51%, 100% {
          opacity: 0;
        }
      }

      // 自定义滚动条
      .ai-content::-webkit-scrollbar {
        width: 6px;
      }

      .ai-content::-webkit-scrollbar-track {
        background: #f5f5f5;
        border-radius: 3px;
      }

      .ai-content::-webkit-scrollbar-thumb {
        background: #d0d0d0;
        border-radius: 3px;

        &:hover {
          background: #b0b0b0;
        }
      }
    }
  }
</style>
