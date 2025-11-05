<template>
  <div class="ai-chat-section">
    <!-- 聊天消息列表 -->
    <div class="chat-messages" ref="chatMessagesRef">
      <!-- 欢迎消息 -->
      <div v-if="chatMessages.length === 0" class="welcome-message">
        <div class="welcome-icon">🤖</div>
        <div class="welcome-text">您好！我是智能助理e小通，有什么可以帮助您的吗？</div>
      </div>

      <!-- 消息列表 -->
      <div v-for="(msg, index) in chatMessages" :key="index" class="chat-message" :class="msg.role">
        <div class="message-avatar">
          <span v-if="msg.role === 'user'">👤</span>
          <span v-else>🤖</span>
        </div>
        <div class="message-content">
          <div class="message-bubble">
            {{ msg.content }}
          </div>
          <div class="message-time">{{ msg.time }}</div>
        </div>
      </div>

      <!-- 加载中 -->
      <div v-if="chatGenerating" class="chat-message assistant loading">
        <div class="message-avatar">
          <span>🤖</span>
        </div>
        <div class="message-content">
          <div class="message-bubble">
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
            <span class="typing-dot"></span>
          </div>
        </div>
      </div>
    </div>

    <!-- 输入区域 -->
    <div class="chat-input-wrapper">
      <a-textarea
        v-model:value="chatInput"
        :rows="3"
        placeholder="请输入您的问题..."
        class="chat-input"
        :disabled="chatGenerating"
        @keydown.enter.ctrl="handleChatSend"
        @keydown.enter.meta="handleChatSend" />
      <div class="chat-input-footer">
        <div class="chat-input-hint">按 Ctrl+Enter 发送</div>
        <a-space>
          <a-button @click="handleClearChat" :disabled="chatMessages.length === 0 || chatGenerating">
            清空对话
          </a-button>
          <a-button type="primary" @click="handleChatSend" :loading="chatGenerating" :disabled="!chatInput.trim()">
            发送
          </a-button>
        </a-space>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, nextTick } from 'vue';
  import { message } from 'ant-design-vue';

  const DEFAULT_SYSTEM_PROMPT = '你是ETong公司的一个专业的AI助手';

  // 聊天消息接口
  interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
    time: string;
  }

  // 状态
  const chatMessages = ref<ChatMessage[]>([]);
  const chatInput = ref('');
  const chatGenerating = ref(false);
  const chatMessagesRef = ref<HTMLElement | null>(null);

  // 获取当前时间字符串
  function getCurrentTimeString(): string {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  }

  // 滚动聊天消息到底部
  function scrollChatToBottom() {
    nextTick(() => {
      const container = chatMessagesRef.value;
      if (container) {
        container.scrollTop = container.scrollHeight;
      }
    });
  }

  // 发送聊天消息
  async function handleChatSend() {
    const question = chatInput.value.trim();
    if (!question) {
      message.warning('请输入问题');
      return;
    }

    // 添加用户消息
    chatMessages.value.push({
      role: 'user',
      content: question,
      time: getCurrentTimeString(),
    });

    // 清空输入框
    chatInput.value = '';

    // 滚动到底部
    scrollChatToBottom();

    // 开始生成回复
    chatGenerating.value = true;

    try {
      const aiResponse = await fetchAiResponse(question, DEFAULT_SYSTEM_PROMPT);

      if (!aiResponse) {
        message.warning('未获取到回复，请稍后重试');
        return;
      }

      // 添加AI回复
      chatMessages.value.push({
        role: 'assistant',
        content: aiResponse,
        time: getCurrentTimeString(),
      });

      // 滚动到底部
      scrollChatToBottom();
    } catch (error) {
      console.error('AI回复失败:', error);
      message.error('回复失败，请稍后再试');
      
      // 添加错误提示消息
      chatMessages.value.push({
        role: 'assistant',
        content: '抱歉，我遇到了一些问题，请稍后再试。',
        time: getCurrentTimeString(),
      });
      
      scrollChatToBottom();
    } finally {
      chatGenerating.value = false;
    }
  }

  // 调用AI接口
  async function fetchAiResponse(query: string, systemPrompt: string = DEFAULT_SYSTEM_PROMPT): Promise<string> {
    const { defHttp } = await import('/@/utils/http/axios');
    
    const response = await defHttp.get(
      {
        url: '/AiApi/client/simple/chat',
        params: {
          query,
          systemPrompt,
        },
      },
      {
        isTransformResponse: false,
        errorMessageMode: 'none',
        joinPrefix: false,
        apiUrl: '',
      },
    );

    const text = extractAiText(response);
    if (!text) {
      throw new Error('EMPTY_AI_RESPONSE');
    }
    return text;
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

  // 清空聊天记录
  function handleClearChat() {
    chatMessages.value = [];
    chatInput.value = '';
    message.success('已清空对话');
  }

  // 对外暴露
  defineExpose({
    clearChat: handleClearChat,
  });
</script>

<style lang="less" scoped>
  @import './styles/chat-assistant.less';
</style>

