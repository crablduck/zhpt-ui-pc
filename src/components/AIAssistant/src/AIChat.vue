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
      <!-- AI欢迎消息 -->
      <div v-if="messages.length === 0" class="message-group assistant-group">
        <AIAvatar size="small" class="message-avatar" />
        <div class="message-bubble assistant-bubble welcome-bubble">
          <div class="welcome-header">
            <span class="wave-emoji">👋</span>
            <span class="welcome-text">Hi~ 我是e小通，很高兴为您服务！</span>
            <button class="close-welcome-btn" @click="hideWelcome">✕</button>
          </div>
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
          <button class="refresh-questions-btn" @click.stop="handleRefreshQuestions">
            <img src="/@/assets/AI-icons/change-blue.png" class="refresh-icon-img" alt="换一批" />
            <span class="refresh-text">换一批</span>
          </button>
        </div>
        
        <div v-show="questionsExpanded" class="card-content">
          <QuickQuestions 
            ref="quickQuestionsRef"
            :show-arrows="true"
            :show-refresh="false"
            :count="3"
            @question-click="handleQuestionClick" />
        </div>
      </div>
      
      <!-- 对话消息列表 -->
      <div v-for="(message, index) in messages" :key="index" :class="['message-group', `${message.role}-group`]">
        <AIAvatar v-if="message.role === 'assistant'" size="small" class="message-avatar" />
        <div :class="['message-bubble', `${message.role}-bubble`]">
          <div class="message-text">{{ message.content }}</div>
        </div>
      </div>
      
      <!-- AI正在生成 -->
      <div v-if="generating" class="message-group assistant-group">
        <AIAvatar size="small" class="message-avatar" />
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
      <!-- 生成状态提示 -->
      <div v-if="generating" class="generating-status">
        <div class="status-left">
          <span class="loading-spinner"></span>
          <span class="status-text">AI正在帮您生成回答中...</span>
        </div>
        <button class="stop-btn" @click="handleStop">
          <span class="stop-icon">⏸</span>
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
          placeholder="请输入入需要生成的要求"
          :disabled="generating"
          @keydown.enter.exact="handleSendMessage"
          @input="handleInput"></textarea>
        <button 
          class="send-btn"
          :disabled="!inputText.trim() || generating"
          @click="handleSendMessage">
          <img src="/@/assets/AI-icons/submit.png" alt="发送" />
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, nextTick, onMounted } from 'vue';
  import { message as antMessage } from 'ant-design-vue';
  import AIAvatar from './components/AIAvatar.vue';
  import QuickQuestions from './components/QuickQuestions.vue';

  interface Message {
    role: 'user' | 'assistant';
    content: string;
    timestamp?: number;
  }

  interface Question {
    text: string;
    emoji?: string;
  }

  const emit = defineEmits<{
    showHistory: [];
    close: [];
  }>();

  const messages = ref<Message[]>([]);
  const inputText = ref('');
  const generating = ref(false);
  const messagesRef = ref<HTMLElement | null>(null);
  const inputRef = ref<HTMLTextAreaElement | null>(null);
  const quickQuestionsRef = ref<InstanceType<typeof QuickQuestions> | null>(null);
  const showQuickQuestions = ref(true);
  const questionsExpanded = ref(true);
  const showWelcomeMessage = ref(true);

  // 滚动到底部
  function scrollToBottom() {
    nextTick(() => {
      if (messagesRef.value) {
        messagesRef.value.scrollTop = messagesRef.value.scrollHeight;
      }
    });
  }

  // 隐藏欢迎消息
  function hideWelcome() {
    showWelcomeMessage.value = false;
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

    try {
      const response = await fetchAiResponse(text);
      
      if (response) {
        // 添加AI回复（打字机效果可选）
        messages.value.push({
          role: 'assistant',
          content: response,
          timestamp: Date.now(),
        });
        
        scrollToBottom();
        
        // 保存到历史记录
        saveToHistory(text, response);
      }
    } catch (error) {
      console.error('AI回复失败:', error);
      antMessage.error('回复失败，请稍后再试');
      
      messages.value.push({
        role: 'assistant',
        content: '抱歉，我遇到了一些问题，请稍后再试。',
        timestamp: Date.now(),
      });
      
      scrollToBottom();
    } finally {
      generating.value = false;
    }
  }

  // 调用AI接口
  async function fetchAiResponse(query: string): Promise<string> {
    const { defHttp } = await import('/@/utils/http/axios');
    
    const response = await defHttp.get(
      {
        url: '/AiApi/client/simple/chat',
        params: {
          query,
          systemPrompt: '你是ETong公司的一个专业的AI助手',
        },
      },
      {
        isTransformResponse: false,
        errorMessageMode: 'none',
        joinPrefix: false,
        apiUrl: '',
      },
    );

    return extractAiText(response);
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
        day: 'numeric' 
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
    generating.value = false;
    antMessage.info('已停止生成');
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

  // 对外暴露
  defineExpose({
    addMessage,
  });

  onMounted(() => {
    scrollToBottom();
  });
</script>

<style lang="less" scoped>
  @ai-primary: #3D7AFF;
  @ai-bg-gradient-start: #E8EFFD;
  @ai-bg-gradient-end: #F5F7FB;
  @ai-message-user: #FFFFFF;
  @ai-message-bot: #E8F1FF;
  @ai-text-primary: #1A1A1A;
  @ai-text-secondary: #999999;
  @ai-border: #E5E5E5;

  .ai-chat {
    width: 100%;
    height: 100%;
    background: url('/@/assets/AI-icons/background2.png') center/cover no-repeat,
                linear-gradient(180deg, @ai-bg-gradient-start 0%, @ai-bg-gradient-end 100%);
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
      width: 16px;
      height: 16px;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      transition: background 0.3s ease;
      
      &:hover {
        background: #F5F5F5;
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
    gap: 16px;
  }

  // 消息组
  .message-group {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    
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
    max-width: 70%;
    padding: 12px 16px;
    border-radius: 20px;
    word-wrap: break-word;
    
    &.user-bubble {
      background: @ai-primary;
      color: #FFFFFF;
      border-bottom-right-radius: 4px;
    }
    
    &.assistant-bubble {
      background: @ai-message-bot;
      color: @ai-text-primary;
      border-bottom-left-radius: 4px;
    }
    
    .message-text {
      font-size: 15px;
      line-height: 1.6;
      white-space: pre-wrap;
    }
  }

  // 欢迎消息
  .welcome-bubble {
    max-width: 90%;
    background: @ai-message-bot;
    
    .welcome-header {
      display: flex;
      align-items: center;
      gap: 8px;
      
      .wave-emoji {
        font-size: 20px;
        flex-shrink: 0;
      }
      
      .welcome-text {
        flex: 1;
        font-size: 15px;
        color: @ai-text-primary;
      }
      
      .close-welcome-btn {
        width: 24px;
        height: 24px;
        border: none;
        background: transparent;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        border-radius: 50%;
        font-size: 14px;
        color: #999999;
        flex-shrink: 0;
        transition: all 0.3s ease;
        
        &:hover {
          background: rgba(0, 0, 0, 0.05);
          color: #666666;
        }
      }
    }
  }

  // 猜您想问卡片
  .guess-questions-card {
    background: #FFFFFF;
    border-radius: 16px;
    padding: 16px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.06);
    margin-bottom: 8px;
    
    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      user-select: none;
      
      .card-title {
        display: flex;
        align-items: center;
        gap: 8px;
        flex: 1;
        
        .question-icon {
          width: 24px;
          height: 24px;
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
            transform: rotate(-90deg);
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
          background: #F5F5F5;
        }
        
        .refresh-icon-img {
          width: 16px;
          height: 16px;
          object-fit: contain;
        }
        
        .refresh-text {
          font-size: 14px;
          color: #00C853;
          font-weight: 500;
        }
      }
    }
    
    .card-content {
      margin-top: 12px;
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
    0%, 60%, 100% {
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
    padding: 12px 16px 24px;
    background: linear-gradient(to top, rgba(245, 247, 251, 0.98) 70%, transparent);
  }

  // 生成状态
  .generating-status {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 12px 16px;
    background: #FFFFFF;
    border-radius: 12px;
    margin-bottom: 12px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.06);
    
    .status-left {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1;
      
      .loading-spinner {
        width: 20px;
        height: 20px;
        border: 3px solid @ai-primary;
        border-top-color: transparent;
        border-radius: 50%;
        animation: spin 0.8s linear infinite;
      }
      
      .status-text {
        font-size: 14px;
        color: @ai-text-secondary;
      }
    }
    
    .stop-btn {
      display: flex;
      align-items: center;
      gap: 4px;
      padding: 6px 12px;
      background: #F5F5F5;
      border: none;
      border-radius: 8px;
      cursor: pointer;
      transition: background 0.3s ease;
      
      &:hover {
        background: #E8E8E8;
      }
      
      .stop-icon {
        font-size: 14px;
      }
      
      .stop-text {
        font-size: 13px;
        color: @ai-text-secondary;
      }
    }
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  // 输入容器
  .input-container {
    display: flex;
    align-items: flex-end;
    gap: 12px;
    background: #FFFFFF;
    border-radius: 24px;
    padding: 8px 8px 8px 20px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
  }

  .chat-input {
    flex: 1;
    border: none;
    outline: none;
    font-size: 15px;
    color: @ai-text-primary;
    background: transparent;
    resize: none;
    line-height: 1.5;
    max-height: 120px;
    overflow-y: auto;
    font-family: inherit;
    
    &::placeholder {
      color: #CCCCCC;
    }
    
    &:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  }

  .send-btn {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: linear-gradient(135deg, @ai-primary 0%, #5B8FFF 100%);
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.3s ease;
    box-shadow: 0 4px 12px rgba(61, 122, 255, 0.3);
    flex-shrink: 0;
    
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
    
    .arrow-icon {
      font-size: 24px;
      color: #FFFFFF;
      font-weight: bold;
      line-height: 1;
    }
    
    img {
      width: 20px;
      height: 20px;
      object-fit: contain;
    }
  }
</style>

