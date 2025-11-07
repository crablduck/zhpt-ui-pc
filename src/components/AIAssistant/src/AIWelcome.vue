<template>
  <div class="ai-welcome">
    <!-- 顶部导航栏 -->
    <div class="welcome-header">
      <button class="header-btn" @click="handleShowHistory">
        <img src="/@/assets/AI-icons/history.png" class="history-icon" alt="历史记录" />
      </button>
      <div class="header-spacer"></div>
      <button class="header-btn" @click="handleClose">
        <span class="close-icon">✕</span>
      </button>
    </div>

    <!-- 主内容区 -->
    <div class="welcome-content">
      <!-- AI头像 -->
      <AIAvatar size="large" class="welcome-avatar" />

      <!-- 标题 -->
      <h1 class="welcome-title">Hi, 我是e小通</h1>

      <!-- 副标题 -->
      <p class="welcome-subtitle">为您提供基于大数据的7*24小时智能办公助手</p>

      <!-- 快捷问题 -->
      <QuickQuestions :show-arrows="false" :show-refresh="true" :count="5" @question-click="handleQuestionClick" />
    </div>

    <!-- 底部输入框 -->
    <div class="welcome-input-wrapper">
      <div class="input-container">
        <input v-model="inputText" type="text" class="welcome-input" placeholder="请输入入需要生成的要求" @keydown.enter="handleSend" />
        <button class="send-btn" :disabled="!inputText.trim()" @click="handleSend">
          <img style="width: 16px; height: 16px" src="/@/assets/AI-icons/submit.png" alt="发送" />
        </button>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import AIAvatar from './components/AIAvatar.vue';
  import QuickQuestions from './components/QuickQuestions.vue';

  interface Question {
    text: string;
    emoji?: string;
  }

  const emit = defineEmits<{
    send: [message: string];
    startChat: [];
    showHistory: [];
    close: [];
  }>();

  const inputText = ref('');

  function handleShowHistory() {
    emit('showHistory');
  }

  function handleClose() {
    emit('close');
  }

  function handleQuestionClick(question: Question) {
    inputText.value = question.text;
    handleSend();
  }

  function handleSend() {
    const message = inputText.value.trim();
    if (!message) return;

    emit('send', message);
    emit('startChat');
    inputText.value = '';
  }
</script>

<style lang="less" scoped>
  .ai-welcome {
    width: 100%;
    height: 100%;
    background: url('/@/assets/AI-icons/background1.png') center/cover no-repeat, linear-gradient(180deg, #e8effd 0%, #f5f7fb 100%);
    display: flex;
    flex-direction: column;
    position: relative;
    overflow: hidden;
  }

  // 顶部导航栏
  .welcome-header {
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

    .header-spacer {
      flex: 1;
    }
  }

  .welcome-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    overflow-y: auto;
  }

  .welcome-avatar {
    margin-top: 20px;
  }

  .welcome-title {
    font-size: 24px;
    font-weight: 600;
    color: #1a1a1a;
    margin: 0 0 16px 0;
    text-align: center;
  }

  .welcome-subtitle {
    font-size: 13px;
    color: #333333;
    margin: 0 0 30px 0;
    text-align: center;
    line-height: 1.6;
  }

  .welcome-input-wrapper {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    padding: 20px 24px 32px;
    background: linear-gradient(to top, rgba(245, 247, 251, 0.95) 80%, transparent);
  }

  .input-container {
    display: flex;
    align-items: center;
    gap: 12px;
    background: #ffffff;
    border-radius: 28px;
    padding: 4px 6px 5px 14px;
    box-shadow: 0 2px 16px rgba(0, 0, 0, 0.08);
  }

  .welcome-input {
    flex: 1;
    border: none;
    outline: none;
    font-size: 14px;
    color: #1a1a1a;
    background: transparent;

    &::placeholder {
      color: #cccccc;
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
      width: 22px;
      height: 22px;
      object-fit: contain;
    }
  }
</style>
