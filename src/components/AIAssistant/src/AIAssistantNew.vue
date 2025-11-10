<template>
  <!-- 悬浮按钮 -->
  <div 
    v-if="!visible" 
    class="ai-float-button" 
    @click="handleFloatButtonClick"
    @mousedown="handleFloatButtonMouseDown"
    :style="floatButtonStyle">
      <div class="float-button-content">
        <AIAvatar size="small" class="float-avatar" />
        <div 
          class="float-text-bubble" 
          :class="{
            'bubble-left': computedTextBubbleDirection === 'left',
            'bubble-right': computedTextBubbleDirection === 'right'
          }">
          <span class="float-text">智能助理e小通</span>
        </div>
      </div>
  </div>

  <!-- 右侧悬浮窗 -->
  <transition name="slide-fade">
    <div v-if="visible" class="ai-assistant-new">
      <!-- 初始引导页 -->
      <AIWelcome 
        v-if="currentView === 'welcome'"
        @send="handleWelcomeSend"
        @start-chat="switchToChat"
        @show-history="switchToHistory"
        @close="handleClose" />
      
      <!-- 对话主界面 -->
      <AIChat 
        v-else-if="currentView === 'chat'"
        ref="chatRef"
        @show-history="switchToHistory"
        @close="handleClose" />
      
      <!-- 历史记录页面 -->
      <AIHistory 
        v-else-if="currentView === 'history'"
        @back="switchToChat"
        @restore-chat="handleRestoreChat" />
    </div>
  </transition>
</template>

<script lang="ts" setup>
  import { ref, watch, computed, type CSSProperties } from 'vue';
  import AIWelcome from './AIWelcome.vue';
  import AIChat from './AIChat.vue';
  import AIHistory from './AIHistory.vue';
  import AIAvatar from './components/AIAvatar.vue';

  type ViewType = 'welcome' | 'chat' | 'history';

  const visible = ref(false);
  const currentView = ref<ViewType>('welcome');
  const chatRef = ref<InstanceType<typeof AIChat> | null>(null);
  const initialMessage = ref<string>('');

  // 拖拽相关状态
  const isDragging = ref(false);
  const floatButtonPosition = ref({
    right: 20,
    bottom: 80,
  });
  // 计算文本气泡方向
  const computedTextBubbleDirection = computed(() => {
    // 文本气泡宽度大约 180px（包含 padding 和文字）
    const bubbleWidth = 180;
    const buttonRight = floatButtonPosition.value.right;
    
    // 如果按钮右侧空间不足，则显示在左侧
    if (buttonRight < bubbleWidth) {
      return 'left';
    }
    return 'right';
  });

  // 悬浮按钮样式
  const floatButtonStyle = computed<CSSProperties>(() => ({
    position: 'fixed',
    right: `${floatButtonPosition.value.right}px`,
    bottom: `${floatButtonPosition.value.bottom}px`,
    zIndex: 9999,
    cursor: isDragging.value ? 'grabbing' : 'pointer',
    transition: isDragging.value ? 'none' : 'all 0.3s ease',
  }));

  // 切换到对话界面
  function switchToChat() {
    currentView.value = 'chat';
    
    // 如果有初始消息，发送它
    if (initialMessage.value) {
      setTimeout(() => {
        chatRef.value?.addMessage(initialMessage.value);
        initialMessage.value = '';
      }, 300);
    }
  }

  // 切换到历史记录
  function switchToHistory() {
    currentView.value = 'history';
  }

  // 处理欢迎页发送消息
  function handleWelcomeSend(message: string) {
    initialMessage.value = message;
  }

  // 恢复历史对话
  function handleRestoreChat(messages: string[]) {
    if (messages.length > 0) {
      // 切换到聊天界面
      switchToChat();
      
      // 等待组件渲染后恢复消息
      setTimeout(() => {
        chatRef.value?.restoreMessages(messages);
      }, 300);
    }
  }

  // 处理悬浮按钮鼠标按下事件
  function handleFloatButtonMouseDown(e: MouseEvent) {
    e.preventDefault();
    
    isDragging.value = false;
    const startX = e.clientX;
    const startY = e.clientY;
    const startRight = floatButtonPosition.value.right;
    const startBottom = floatButtonPosition.value.bottom;

    function handleMouseMove(moveEvent: MouseEvent) {
      moveEvent.preventDefault();
      
      const deltaX = startX - moveEvent.clientX;
      const deltaY = moveEvent.clientY - startY;

      if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
        isDragging.value = true;
      }

      const newRight = startRight + deltaX;
      const newBottom = startBottom - deltaY;

      const maxRight = window.innerWidth - 80;
      const maxBottom = window.innerHeight - 80;

      floatButtonPosition.value = {
        right: Math.max(20, Math.min(newRight, maxRight)),
        bottom: Math.max(20, Math.min(newBottom, maxBottom)),
      };
    }

    function handleMouseUp() {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      
      setTimeout(() => {
        isDragging.value = false;
      }, 100);
    }

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }

  // 处理悬浮按钮点击事件
  function handleFloatButtonClick() {
    if (isDragging.value) {
      return;
    }
    open();
  }

  // 打开助理
  function open() {
    visible.value = true;
    currentView.value = 'welcome';
  }

  // 关闭助理
  function handleClose() {
    visible.value = false;
    // 延迟重置状态，等待动画完成
    setTimeout(() => {
      currentView.value = 'welcome';
      initialMessage.value = '';
    }, 300);
  }

  // 直接打开对话并发送消息
  function openWithMessage(message: string) {
    initialMessage.value = message;
    visible.value = true;
    currentView.value = 'chat';
    
    setTimeout(() => {
      chatRef.value?.addMessage(message);
      initialMessage.value = '';
    }, 300);
  }

  // 监听visible变化
  watch(visible, (newVal) => {
    if (newVal) {
      // 打开时禁止body滚动
      document.body.style.overflow = 'hidden';
    } else {
      // 关闭时恢复body滚动
      document.body.style.overflow = '';
    }
  });

  // 对外暴露方法
  defineExpose({
    open,
    close: handleClose,
    openWithMessage,
  });
</script>

<style lang="less" scoped>
  // 悬浮按钮
  .ai-float-button {
    display: flex;
    align-items: center;
    user-select: none;
    overflow: visible;
    
    .float-button-content {
      display: flex;
      align-items: center;
      position: relative;
      
      .float-avatar {
        width: 60px;
        height: 60px;
        flex-shrink: 0;
        transition: all 0.3s ease;
        cursor: pointer;
        z-index: 2;
        
        &:hover {
          transform: scale(1.05);
        }
      }
      
      .float-text-bubble {
        position: absolute;
        top: 50%;
        opacity: 0;
        visibility: hidden;
        transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        white-space: nowrap;
        background: #FFFFFF;
        border-radius: 20px;
        padding: 8px 16px 8px 40px;
        box-shadow: 
          0 4px 12px rgba(0, 0, 0, 0.1),
          0 2px 6px rgba(0, 0, 0, 0.08);
        z-index: 1;
        pointer-events: none;
        
        // 右侧显示（默认）
        &.bubble-right {
          left: 35px;
          transform: translateY(-50%) translateX(-15px);
        }
        
        // 左侧显示
        &.bubble-left {
          right: 35px;
          transform: translateY(-50%) translateX(15px);
          padding: 8px 40px 8px 16px; // 调整 padding，让文字在左侧
        }
        
        .float-text {
          font-size: 14px;
          color: #333333;
          font-weight: 500;
          line-height: 1.5;
        }
      }
    }
    
    // 悬停时显示文本气泡
    &:hover .float-button-content {
      .float-text-bubble {
        opacity: 1;
        visibility: visible;
        
        &.bubble-right {
          transform: translateY(-50%) translateX(0);
        }
        
        &.bubble-left {
          transform: translateY(-50%) translateX(0);
        }
      }
    }
    
    &:active .float-avatar {
      transform: scale(0.95);
    }
  }

  // 右侧悬浮窗
  .ai-assistant-new {
    position: fixed;
    right: 20px;
    top: 50%;
    transform: translateY(-50%);
    width: 360px;
    height: 780px;
    max-height: calc(100vh - 40px);
    max-width: calc(100vw - 40px);
    z-index: 9999;
    background: #FFFFFF;
    border-radius: 16px;
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.12), 0 4px 16px rgba(0, 0, 0, 0.08);
    display: flex;
    flex-direction: column;
    overflow: hidden;
    
    // 移动端适配
    @media (max-width: 768px) {
      right: 10px;
      width: calc(100vw - 20px);
      max-width: calc(100vw - 20px);
      height: calc(100vh - 100px);
      max-height: calc(100vh - 100px);
    }
  }

  // 过渡动画（从右侧滑入）
  .slide-fade-enter-active {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .slide-fade-leave-active {
    transition: all 0.25s cubic-bezier(0.4, 0, 1, 1);
  }

  .slide-fade-enter-from {
    transform: translateY(-50%) translateX(100%);
    opacity: 0;
  }

  .slide-fade-leave-to {
    transform: translateY(-50%) translateX(100%);
    opacity: 0;
  }
</style>

