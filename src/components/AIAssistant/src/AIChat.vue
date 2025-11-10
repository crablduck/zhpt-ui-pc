<template>
  <div class="ai-chat">
    <!-- 顶部导航栏 -->
    <div class="chat-header">
      <button class="header-btn" @click="handleShowHistory">
        <img src="/@/assets/AI-icons/history.png" class="history-icon" alt="历史记录" />
      </button>
      <h2 class="header-title">AI对话</h2>
      <button class="header-btn" @click="handleClose">
        <span class="close-icon">✕</span>
      </button>
    </div>

    <!-- 对话区域 -->
    <div class="chat-messages" ref="messagesRef">
      <!-- 欢迎卡片容器 -->
      <div v-if="showWelcomeMessage || showQuickQuestions" class="welcome-container">
        <!-- AI欢迎消息卡片 -->
        <div v-if="showWelcomeMessage" class="welcome-message-card">
          <AIAvatar size="small" class="welcome-avatar" />
          <div class="welcome-bubble">
            <span class="welcome-text">Hi~ 我是e小通，很高兴为您服务！</span>
          </div>
        </div>

        <!-- 猜您想问卡片 -->
        <div v-if="showQuickQuestions" class="guess-questions-card">
          <div class="card-header" @click="toggleQuestions">
            <div class="card-title">
              <img src="/@/assets/AI-icons/guess.png" class="question-icon" alt="猜您想问" />
              <span class="title-text">猜您想问</span>
              <span class="toggle-icon" :class="{ collapsed: !questionsExpanded }">▼</span>
            </div>
            <button class="refresh-questions-btn" v-show="questionsExpanded" @click.stop="handleRefreshQuestions">
              <img src="/@/assets/AI-icons/change-blue.png" class="refresh-icon-img" alt="换一批" />
              <span class="refresh-text">换一批</span>
            </button>
          </div>

          <div v-show="questionsExpanded" class="card-content">
            <QuickQuestions ref="quickQuestionsRef" :show-arrows="true" :show-refresh="false" :count="3" @question-click="handleQuestionClick" />
          </div>
        </div>
      </div>

      <!-- 对话消息列表 -->
      <div v-for="(message, index) in messages" :key="index" :class="['message-group', `${message.role}-group`]">
        <div :class="['message-bubble', `${message.role}-bubble`]">
          <div class="message-text">{{ message.content }}</div>
          <!-- 去处理按钮 -->
          <div v-if="message.role === 'assistant' && message.action?.type === 'NAVIGATE'" class="action-button-container">
            <button class="action-button" @click="handleNavigate(message)">
              去处理
            </button>
          </div>
        </div>
      </div>

      <!-- AI正在生成 -->
      <div v-if="generating" class="message-group assistant-group">
        <div class="message-bubble assistant-bubble">
          <div class="typing-indicator">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
      </div>
    </div>

    <!-- 底部输入区 -->
    <div class="chat-input-area">
      <!-- 生成状态提示  -->
      <div v-if="generating" class="generating-status">
        <div class="status-bubble">
          <div class="loading-spinner">
            <img src="/@/assets/AI-icons/loading.png" alt="加载中" class="loading-img" />
          </div>
          <span class="status-text">AI正在帮您生成回答中...</span>
        </div>
        <button class="stop-btn" @click="handleStop">
          <span class="stop-icon">
            <span class="stop-circle"></span>
            <span class="stop-square"></span>
          </span>
          <span class="stop-text">停止回答</span>
        </button>
      </div>

      <!-- 输入框 -->
      <div class="input-container">
        <textarea
          v-model="inputText"
          ref="inputRef"
          class="chat-input"
          rows="1"
          placeholder="请输入需要生成的要求"
          :disabled="generating"
          @keydown.enter.exact="handleSendMessage"
          @input="handleInput"></textarea>
        <button class="send-btn" :disabled="!inputText.trim() || generating" @click="handleSendMessage">
          <img src="/@/assets/AI-icons/submit.png" alt="发送" />
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, nextTick, onMounted } from 'vue';
  import { useRouter } from 'vue-router';
  import { message as antMessage } from 'ant-design-vue';
  import AIAvatar from './components/AIAvatar.vue';
  import QuickQuestions from './components/QuickQuestions.vue';

  interface Action {
    type: string;
    target: string;
  }

  interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp?: number;
    action?: Action;
    data?: any; // AI返回的数据
  }

  interface Question {
    text: string;
    emoji?: string;
  }

  const emit = defineEmits<{
    showHistory: [];
    close: [];
  }>();

  const router = useRouter();
  const messages = ref<Message[]>([]);
  const inputText = ref('');
  const generating = ref(false);
  const messagesRef = ref<HTMLElement | null>(null);
  const inputRef = ref<HTMLTextAreaElement | null>(null);
  const quickQuestionsRef = ref<InstanceType<typeof QuickQuestions> | null>(null);
  const showQuickQuestions = ref(true);
  const questionsExpanded = ref(true);
  const showWelcomeMessage = ref(true);
  const abortController = ref<AbortController | null>(null); // 用于取消请求
  const isUserCancelled = ref(false); // 标记是否是用户主动取消

  // 滚动到底部
  function scrollToBottom() {
    nextTick(() => {
      if (messagesRef.value) {
        messagesRef.value.scrollTop = messagesRef.value.scrollHeight;
      }
    });
  }

  // 切换问题卡片展开/折叠
  function toggleQuestions() {
    questionsExpanded.value = !questionsExpanded.value;
  }

  // 刷新快捷问题
  function handleRefreshQuestions() {
    quickQuestionsRef.value?.refresh();
  }

  // 点击快捷问题
  function handleQuestionClick(question: Question) {
    inputText.value = question.text;
    handleSendMessage();
  }

  // 自动调整输入框高度
  function handleInput() {
    const textarea = inputRef.value;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    }
  }

  // 发送消息
  async function handleSendMessage() {
    const text = inputText.value.trim();
    if (!text || generating.value) return;

    // 添加用户消息
    messages.value.push({
      role: 'user',
      content: text,
      timestamp: Date.now(),
    });

    inputText.value = '';

    // 重置输入框高度
    if (inputRef.value) {
      inputRef.value.style.height = 'auto';
    }

    scrollToBottom();

    // 开始生成AI回复
    generating.value = true;
    isUserCancelled.value = false; // 重置取消标志
    
    // 创建 AbortController 用于取消请求
    abortController.value = new AbortController();

    try {
      const response = await fetchAiResponse(text, abortController.value.signal);

      // 检查是否被用户取消
      if (isUserCancelled.value || abortController.value.signal.aborted) {
        return;
      }

      if (response) {
        // 添加AI回复（打字机效果可选）
        const assistantMessage: Message = {
          role: 'assistant',
          content: response.content || response.message || '',
          timestamp: Date.now(),
        };

        // 如果有action信息，添加到消息中
        if (response.action) {
          assistantMessage.action = response.action;
        }

        // 如果有data信息，添加到消息中
        if (response.data) {
          assistantMessage.data = response.data;
        }

        messages.value.push(assistantMessage);

        scrollToBottom();

        // 保存到历史记录
        saveToHistory(text, assistantMessage.content);
      }
    } catch (error: any) {
      // 检查是否是取消请求（多种可能的错误格式）
      const isAborted = 
        isUserCancelled.value ||
        abortController.value?.signal.aborted ||
        error?.name === 'AbortError' ||
        error?.name === 'CanceledError' ||
        error?.code === 'ERR_CANCELED' ||
        error?.message?.toLowerCase().includes('aborted') ||
        error?.message?.toLowerCase().includes('cancel') ||
        error?.__CANCEL__ === true;

      if (isAborted) {
        console.log('[AIChat] 请求已取消');
        // 不显示错误消息，不添加错误内容到聊天
        return;
      }

      console.error('AI回复失败:', error);
      antMessage.error('回复失败，请稍后再试');

      messages.value.push({
        role: 'assistant',
        content: '抱歉，我遇到了一些问题，请稍后再试。',
        timestamp: Date.now(),
      });

      scrollToBottom();
    } finally {
      // 只有在不是用户主动取消的情况下才重置状态
      if (!isUserCancelled.value) {
        generating.value = false;
      }
      abortController.value = null;
      isUserCancelled.value = false;
    }
  }

  // 调用AI接口
  async function fetchAiResponse(query: string, signal?: AbortSignal): Promise<any> {
    const { defHttp } = await import('/@/utils/http/axios');

    const response = await defHttp.post(
      {
        url: '/AiApi/ai/legacy/smart-assistant',
        data: {
          query,
          systemPrompt: null,
        },
        ...(signal && { signal }), // 传递 AbortSignal 用于取消请求
      },
      {
        isTransformResponse: false,
        errorMessageMode: 'none',
        joinPrefix: false,
        apiUrl: '',
      },
    );

    // 解析新的返回格式
    if (response && typeof response === 'object') {
      // 检查是否有data字段（可能被axios包装）
      const responseData = response;
      
      const result: any = {
        content: responseData.message || responseData.content || '',
        action: responseData.action || null,
        data: responseData.data || null,
      };
      
      // 如果status不是success，可能需要处理错误
      if (responseData.status && responseData.status !== 'success') {
        console.warn('AI接口返回状态异常:', responseData.status);
      }
      
      return result;
    }

    return {
      content: extractAiText(response),
      action: null,
      data: null,
    };
  }

  // 提取AI响应文本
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

  // 保存到历史记录
  function saveToHistory(userMessage: string, aiResponse: string) {
    try {
      const history = JSON.parse(localStorage.getItem('ai-chat-history') || '[]');
      const today = new Date().toLocaleDateString('zh-CN', {
        month: 'long',
        day: 'numeric',
      });

      const newEntry = {
        date: today,
        timestamp: Date.now(),
        messages: [userMessage, aiResponse],
      };

      history.unshift(newEntry);

      // 只保留最近100条
      if (history.length > 100) {
        history.length = 100;
      }

      localStorage.setItem('ai-chat-history', JSON.stringify(history));
    } catch (error) {
      console.error('保存历史记录失败:', error);
    }
  }

  // 停止生成
  function handleStop() {
    // 标记为用户主动取消
    isUserCancelled.value = true;
    
    if (abortController.value) {
      // 取消请求
      abortController.value.abort();
    }
    
    generating.value = false;
    // 不显示消息提示，避免与错误消息冲突
  }

  // 处理导航跳转
  function handleNavigate(message: Message) {
    const target = message.action?.target;
    if (!target) {
      antMessage.warning('跳转地址无效');
      return;
    }

    try {
      // 将data存储到sessionStorage，供目标页面使用
      if (message.data) {
        sessionStorage.setItem('aiAssistantData', JSON.stringify(message.data));
      }
      
      // 跳转到指定路径
      router.push(target);
    } catch (error) {
      console.error('跳转失败:', error);
      antMessage.error('跳转失败，请稍后再试');
    }
  }

  // 显示历史记录
  function handleShowHistory() {
    emit('showHistory');
  }

  // 关闭
  function handleClose() {
    emit('close');
  }

  // 添加消息（外部调用）
  function addMessage(content: string) {
    inputText.value = content;
    handleSendMessage();
  }

  // 恢复聊天记录（外部调用）
  function restoreMessages(messagesArray: string[]) {
    if (!Array.isArray(messagesArray) || messagesArray.length === 0) {
      return;
    }

    // 清空当前消息
    messages.value = [];

    // 将历史记录转换为消息格式
    // 历史记录格式：第一条是用户消息，第二条是AI回复，以此类推
    for (let i = 0; i < messagesArray.length; i++) {
      const content = messagesArray[i];
      if (!content) continue;

      // 偶数索引是用户消息，奇数索引是AI回复
      const role = i % 2 === 0 ? 'user' : 'assistant';
      
      messages.value.push({
        role,
        content,
        timestamp: Date.now() - (messagesArray.length - i) * 1000, // 时间戳递减，模拟历史消息
      });
    }


    // 滚动到底部
    scrollToBottom();
  }

  // 对外暴露
  defineExpose({
    addMessage,
    restoreMessages,
  });

  onMounted(() => {
    scrollToBottom();
  });
</script>

<style lang="less" scoped>
  @ai-primary: #3d7aff;
  @ai-bg-gradient-start: #e8effd;
  @ai-bg-gradient-end: #f5f7fb;
  @ai-message-user: #ffffff;
  @ai-message-bot: #e8f1ff;
  @ai-text-primary: #1a1a1a;
  @ai-text-secondary: #999999;
  @ai-border: #e5e5e5;

  .ai-chat {
    width: 100%;
    height: 100%;
    background: url('/@/assets/AI-icons/background2.png') center/cover no-repeat, linear-gradient(180deg, @ai-bg-gradient-start 0%, @ai-bg-gradient-end 100%);
    display: flex;
    flex-direction: column;
  }

  // 顶部导航栏
  .chat-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    background: transparent;
    flex-shrink: 0;

    .header-btn {
      width: 36px;
      height: 36px;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      transition: background 0.3s ease;

      &:hover {
        background: rgba(0, 0, 0, 0.05);
      }

      .history-icon {
        width: 16px;
        height: 16px;
        object-fit: contain;
      }

      .close-icon {
        font-size: 16px;
        color: #666666;
      }
    }

    .header-title {
      font-size: 17px;
      font-weight: 600;
      color: @ai-text-primary;
      margin: 0;
    }
  }

  // 对话区域
  .chat-messages {
    flex: 1;
    overflow-y: auto;
    padding: 20px 16px;
    display: flex;
    flex-direction: column;
  }

  // 欢迎卡片容器
  .welcome-container {
    margin-bottom: 16px;
    position: relative;
  }

  // AI欢迎消息卡片
  .welcome-message-card {
    background: transparent;
    height: 65px;
    position: relative;

    .welcome-avatar {
      position: absolute;
      flex-shrink: 0;
      width: 73px;
      height: 65px;
      z-index: 1;
      left: -7px;
      bottom: -7px;
    }

    .welcome-bubble {
      left: 0px;
      position: absolute;
      bottom: 0px;
      background: linear-gradient(186.41deg, rgba(202, 222, 253, 1), rgba(255, 255, 255, 1) 100%);
      background-size: 100% 100%;
      padding: 12px 16px 12px 70px;
      width: 100%;
      height: 46px;
      border-top-left-radius: 20px;
      border-top-right-radius: 20px;
      display: flex;
      align-items: center;
      flex: 1;
      border: 1.04px solid rgba(255, 255, 255, 1);
      .welcome-text {
        font-size: 15px;
        color: #002851;
        line-height: 1.5;
      }
    }
  }

  // 猜您想问卡片
  .guess-questions-card {
    background: #ffffff;
    border-bottom-left-radius: 16px;
    border-bottom-right-radius: 16px;
    border: 1.04px solid rgba(255, 255, 255, 1);
    background: linear-gradient(140.19deg, rgba(255, 255, 255, 1), #e5effe 100%);
    margin-bottom: 12px;
    overflow: hidden;

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 16px;
      cursor: pointer;
      user-select: none;

      .card-title {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;

        .question-icon {
          width: 18px;
          height: 18px;
          object-fit: contain;
          flex-shrink: 0;
        }

        .title-text {
          font-size: 16px;
          font-weight: 600;
          color: @ai-primary;
        }

        .toggle-icon {
          font-size: 12px;
          color: @ai-primary;
          transition: transform 0.3s ease;

          &.collapsed {
            transform: rotate(-180deg);
          }
        }
      }

      .refresh-questions-btn {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 6px 12px;
        background: transparent;
        border: none;
        cursor: pointer;
        border-radius: 8px;
        transition: background 0.3s ease;

        &:hover {
          background: #f5f5f5;
        }

        .refresh-icon-img {
          width: 15px;
          height: 15px;
          object-fit: contain;
        }

        .refresh-text {
          font-size: 14px;
          color: #2962ed;
          font-weight: 500;
        }
      }
    }

    .card-content {
      padding: 8px 16px 12px;
      border-top: 1px solid rgba(240, 240, 240, 0.5);
    }
  }

  // 消息组
  .message-group {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    margin-bottom: 12px;

    &.user-group {
      flex-direction: row-reverse;
    }

    &.assistant-group {
      flex-direction: row;
    }
  }

  .message-avatar {
    flex-shrink: 0;
    margin-top: 4px;
  }

  // 消息气泡
  .message-bubble {
    max-width: 80%;
    padding: 12px 16px;
    border-radius: 8px;
    word-wrap: break-word;
    box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);

    &.user-bubble {
      background: @ai-primary;
      color: #ffffff;
      border-bottom-right-radius: 2px;
    }

    &.assistant-bubble {
      background: #ffffff;
      color: @ai-text-primary;
      border-bottom-left-radius: 2px;
    }

    .message-text {
      font-size: 14px;
      line-height: 1.6;
      white-space: pre-wrap;
    }

    // 操作按钮容器
    .action-button-container {
      margin-top: 12px;
      padding-top: 12px;
      border-top: 1px solid rgba(0, 0, 0, 0.06);
      display: flex;
      justify-content: flex-start;
    }

    .action-button {
      padding: 8px 20px;
      background: @ai-primary;
      color: #FFFFFF;
      border: none;
      border-radius: 6px;
      font-size: 14px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s ease;
      box-shadow: 0 2px 8px rgba(61, 122, 255, 0.2);

      &:hover {
        background: #2D6AEF;
        transform: translateY(-1px);
        box-shadow: 0 4px 12px rgba(61, 122, 255, 0.3);
      }

      &:active {
        transform: translateY(0);
        box-shadow: 0 2px 6px rgba(61, 122, 255, 0.2);
      }
    }
  }

  // 打字指示器
  .typing-indicator {
    display: flex;
    gap: 6px;
    padding: 4px 0;

    .typing-dot {
      width: 8px;
      height: 8px;
      background: @ai-primary;
      border-radius: 50%;
      animation: typingAnimation 1.4s infinite;

      &:nth-child(1) {
        animation-delay: 0s;
      }

      &:nth-child(2) {
        animation-delay: 0.2s;
      }

      &:nth-child(3) {
        animation-delay: 0.4s;
      }
    }
  }

  @keyframes typingAnimation {
    0%,
    60%,
    100% {
      opacity: 0.3;
      transform: scale(0.8);
    }
    30% {
      opacity: 1;
      transform: scale(1);
    }
  }

  // 底部输入区
  .chat-input-area {
    flex-shrink: 0;
    padding: 20px 24px 32px;
    background: linear-gradient(to top, rgba(245, 247, 251, 0.98) 70%, transparent);
  }

  // 生成状态
  .generating-status {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 12px;

    .status-bubble {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 16px;
      background: #e8f1ff;
      border-radius: 20px;
      flex: 1;

      .loading-spinner {
        width: 20px;
        height: 20px;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        .loading-img {
          width: 20px;
          height: 20px;
          animation: spinnerRotate 1s linear infinite;
        }
      }

      .status-text {
        font-size: 12px;
        color: #666666;
        line-height: 1.5;
      }
    }

    .stop-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 8px 16px;
      background: #ffffff;
      border: none;
      border-radius: 20px;
      cursor: pointer;
      transition: all 0.3s ease;
      flex-shrink: 0;

      &:hover {
        background: #e8e8e8;
      }

      .stop-icon {
        width: 12px;
        height: 12px;
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;

        .stop-circle {
          width: 12px;
          height: 12px;
          border: 1.5px solid #666666;
          border-radius: 50%;
          position: absolute;
        }

        .stop-square {
          width: 4px;
          height: 4px;
          background: #666666;
          position: absolute;
          border-radius: 1px;
        }
      }

      .stop-text {
        font-size: 12px;
        color: #666666;
        line-height: 1.5;
      }
    }
  }

  @keyframes spinnerRotate {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  // 输入容器
  .input-container {
    display: flex;
    align-items: center;
    gap: 12px;
    background: #f5f9ff;
    border-radius: 28px;
    padding: 4px 6px 5px 14px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  }

  .chat-input {
    flex: 1;
    border: none;
    outline: none;
    font-size: 14px;
    color: @ai-text-primary;
    background: #f5f9ff;
    resize: none;
    line-height: 1.5;
    max-height: 120px;
    overflow-y: auto;
    font-family: inherit;

    &::placeholder {
      color: rgba(141, 156, 176, 1);
    }

    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }

  .send-btn {
    width: 31px;
    height: 31px;
    border-radius: 50%;
    background: linear-gradient(180deg, rgba(39, 76, 245, 1), rgba(65, 143, 247, 1) 50%, rgba(158, 200, 250, 1) 100%);
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.3s ease;
    box-shadow: 0 4px 12px rgba(61, 122, 255, 0.3);
    flex-shrink: 0;
    padding: 0;

    &:hover:not(:disabled) {
      transform: scale(1.05);
      box-shadow: 0 6px 16px rgba(61, 122, 255, 0.4);
    }

    &:active:not(:disabled) {
      transform: scale(0.95);
    }

    &:disabled {
      opacity: 0.4;
      cursor: not-allowed;
    }

    img {
      width: 16px;
      height: 16px;
      object-fit: contain;
    }
  }
</style>
