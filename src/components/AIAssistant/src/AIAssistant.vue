<template>
  <div class="ai-assistant-container">
    <!-- 悬浮按钮 -->
    <div 
      v-if="!visible" 
      class="ai-float-button" 
      @click="handleFloatButtonClick"
      @mousedown="handleFloatButtonMouseDown"
      :style="floatButtonStyle">
      <img src="/@/assets/images/AI-logo.png" class="ai-icon" alt="AI助理" />
      <span class="ai-text">智能助理e小通</span>
    </div>

    <!-- 对话面板 -->
    <div v-if="visible" class="ai-panel" :style="panelStyle">
      <!-- 头部 -->
      <div class="ai-header">
        <div class="ai-header-left">
          <img src="/@/assets/images/AI-logo.png" class="ai-logo" alt="AI助理" />
          <span class="ai-title">智能助理e小通</span>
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
      </div>

      <!-- 内容区域 -->
      <div class="ai-content">
        <!-- AI文档助手 -->
        <AIDocumentAssistant 
          v-if="activeTab === 'ai'"
          ref="documentAssistantRef"
          :is-foxit-editor-active="isFoxitEditorActive"
          @insert-content="handleInsertContent" />

        <!-- AI智能助理（聊天） -->
        <AIChatAssistant 
          v-else-if="activeTab === 'template'"
          ref="chatAssistantRef" />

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
  import { MinusOutlined, CloseOutlined } from '@ant-design/icons-vue';
  import { message, Empty } from 'ant-design-vue';
  import AIDocumentAssistant from './AIDocumentAssistant.vue';
  import AIChatAssistant from './AIChatAssistant.vue';

  // 状态
  const visible = ref(false);
  const activeTab = ref('ai');
  const isOneTimeMode = ref(false); // 是否是一次性模式（插入后关闭）
  const isFoxitEditorActive = ref(false); // Foxit 编辑器是否打开

  // 子组件引用
  const documentAssistantRef = ref<InstanceType<typeof AIDocumentAssistant> | null>(null);
  const chatAssistantRef = ref<InstanceType<typeof AIChatAssistant> | null>(null);

  // 拖拽相关状态
  const isDragging = ref(false);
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
    transition: isDragging.value ? 'none' : 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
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
    e.preventDefault(); // 防止文本选择等默认行为
    
    isDragging.value = false;
    const startX = e.clientX;
    const startY = e.clientY;
    const startRight = floatButtonPosition.value.right;
    const startBottom = floatButtonPosition.value.bottom;

    function handleMouseMove(moveEvent: MouseEvent) {
      moveEvent.preventDefault();
      
      // 计算鼠标移动的距离
      const deltaX = startX - moveEvent.clientX; // 向左移动为正，向右移动为负
      const deltaY = moveEvent.clientY - startY; // 向下移动为正，向上移动为负

      // 如果移动距离超过阈值，标记为拖动状态
      if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
        isDragging.value = true;
      }

      // 计算新的位置
      // right: 向左移动增加right，向右移动减少right
      const newRight = startRight + deltaX;
      // bottom: 向下移动减少bottom，向上移动增加bottom
      const newBottom = startBottom - deltaY;

      // 限制在窗口范围内
      const maxRight = window.innerWidth - 60;
      const maxBottom = window.innerHeight - 48;

      floatButtonPosition.value = {
        right: Math.max(0, Math.min(newRight, maxRight)),
        bottom: Math.max(0, Math.min(newBottom, maxBottom)),
      };
    }

    function handleMouseUp() {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      
      // 延迟重置拖动状态，避免点击事件触发
      setTimeout(() => {
        isDragging.value = false;
      }, 100);
    }

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }

  function handleTabClick(tab: string) {
    activeTab.value = tab;
  }

  // 处理悬浮按钮点击事件
  function handleFloatButtonClick() {
    if (isDragging.value) {
      return;
    }
    handleOpen();
  }

  // 打开面板（手动打开，非一次性模式）
  function handleOpen() {
    visible.value = true;
    isOneTimeMode.value = false;
  }

  // 最小化（隐藏）
  function handleMinimize() {
    visible.value = false;
  }

  // 关闭
  function handleClose() {
    visible.value = false;
    activeTab.value = 'ai';
    isOneTimeMode.value = false;
  }

  // 插入内容到Foxit编辑器
  function handleInsertContent(content: string, mode: 'insert' | 'replace', contentType: 'text' | 'html' = 'text') {
    try {
      const event = new CustomEvent('ai-insert-content', {
        detail: { content, mode, contentType },
      });
      window.dispatchEvent(event);
      
      const modeText = mode === 'replace' ? '替换' : '插入';
      message.success(`内容已${modeText}到编辑器`);
      
      // 如果是一次性模式，插入后关闭面板
      if (isOneTimeMode.value) {
        console.log('[AIAssistant] 一次性模式，插入后自动关闭');
        handleClose();
      } else {
        console.log('[AIAssistant] 非一次性模式，保持打开状态');
      }
    } catch (error) {
      console.error('插入内容失败:', error);
      message.error('插入内容失败');
    }
  }

  /**
   * 打开面板并设置内容（通过事件打开，为一次性模式）
   */
  function openWithContent(content: string, mode: 'insert' | 'replace' = 'insert', tool?: string, autoGenerate: boolean = false) {
    isOneTimeMode.value = true;
    visible.value = true;
    activeTab.value = 'ai';
    
    console.log('[AIAssistant] 已打开面板（一次性模式），内容:', content, '模式:', mode, '工具:', tool, '自动生成:', autoGenerate);
    
    // 等待组件渲染后设置内容
    nextTick(() => {
      if (documentAssistantRef.value) {
        documentAssistantRef.value.setContent(content, tool, mode);
        
        // 如果需要自动生成
        if (autoGenerate) {
          nextTick(() => {
            documentAssistantRef.value?.generate();
          });
        }
      }
    });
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

  /**
   * 监听 Foxit 编辑器状态变化
   */
  function handleFoxitEditorStatusChange(event: CustomEvent) {
    const { status } = event.detail || {};
    isFoxitEditorActive.value = status === 'opened';
    console.log('[AIAssistant] Foxit 编辑器状态:', status, '| 可插入内容:', isFoxitEditorActive.value);
  }

  // 对外暴露方法
  defineExpose({
    open: handleOpen,
    close: handleClose,
    openWithContent,
  });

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
        width: 32px;
        height: 32px;
        object-fit: contain;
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
            width: 28px;
            height: 28px;
            object-fit: contain;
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
    }
  }
</style>
