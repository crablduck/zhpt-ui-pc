<template>
  <div class="ai-assistant-test">
    <div class="test-container">
      <h1>AI智能助理测试页面</h1>
      
      <div class="test-section">
        <h2>1. 基础功能测试</h2>
        <div class="button-group">
          <a-button type="primary" @click="openAssistant">
            打开AI助理（引导页）
          </a-button>
          <a-button @click="openWithMessage">
            打开并发送消息
          </a-button>
          <a-button @click="closeAssistant">
            关闭AI助理
          </a-button>
        </div>
      </div>

      <div class="test-section">
        <h2>2. 组件展示</h2>
        <div class="component-demo">
          <h3>AI头像组件</h3>
          <div class="avatar-demo">
            <div class="avatar-item">
              <AIAvatar size="small" />
              <p>小号 (60px)</p>
            </div>
            <div class="avatar-item">
              <AIAvatar size="large" />
              <p>大号 (200px)</p>
            </div>
          </div>
        </div>

        <div class="component-demo">
          <h3>快捷问题组件</h3>
          <div class="questions-demo">
            <h4>简单模式</h4>
            <QuickQuestions 
              :show-arrows="false"
              :show-refresh="true"
              :count="5"
              @question-click="handleQuestionClick" />
            
            <h4 style="margin-top: 32px">带箭头模式</h4>
            <QuickQuestions 
              :show-arrows="true"
              :show-refresh="false"
              :count="3"
              @question-click="handleQuestionClick" />
          </div>
        </div>
      </div>

      <div class="test-section">
        <h2>3. 历史记录测试</h2>
        <div class="button-group">
          <a-button @click="addTestHistory">
            添加测试历史记录
          </a-button>
          <a-button @click="viewHistory">
            查看历史记录
          </a-button>
          <a-button danger @click="clearHistory">
            清空历史记录
          </a-button>
        </div>
        <div class="history-count">
          当前历史记录数: {{ historyCount }}
        </div>
      </div>

      <div class="test-section">
        <h2>4. 样式测试</h2>
        <div class="style-test">
          <div class="color-item" style="background: #3D7AFF">
            <span>主色 #3D7AFF</span>
          </div>
          <div class="color-item" style="background: linear-gradient(180deg, #E8EFFD 0%, #F5F7FB 100%)">
            <span style="color: #666">背景渐变</span>
          </div>
          <div class="color-item" style="background: #E8F1FF">
            <span style="color: #333">AI消息背景 #E8F1FF</span>
          </div>
        </div>
      </div>

      <div class="test-section">
        <h2>5. 状态说明</h2>
        <ul class="status-list">
          <li>✅ 悬浮按钮: 页面右下角可拖拽的蓝色圆形按钮</li>
          <li>✅ 初始引导页: 点击悬浮按钮后首先显示</li>
          <li>✅ 对话界面: 点击快捷问题或输入消息后进入</li>
          <li>✅ 历史记录: 点击对话界面左上角历史图标查看</li>
          <li>✅ 自动保存: 每次对话自动保存到localStorage</li>
        </ul>
      </div>
    </div>

    <!-- AI助理组件（如果需要独立测试） -->
    <!-- 注意：正常情况下布局中已经有了，不需要再添加 -->
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import { message } from 'ant-design-vue';
  import AIAvatar from '/@/components/AIAssistant/src/components/AIAvatar.vue';
  import QuickQuestions from '/@/components/AIAssistant/src/components/QuickQuestions.vue';

  interface Question {
    text: string;
    emoji?: string;
  }

  const historyCount = ref(0);

  // 打开AI助理
  function openAssistant() {
    // 触发全局事件
    window.dispatchEvent(new CustomEvent('open-ai-assistant'));
    message.info('请点击页面右下角的悬浮按钮打开AI助理');
  }

  // 打开并发送消息
  function openWithMessage() {
    // 这里需要通过全局方法调用
    message.info('请点击悬浮按钮后输入消息测试');
  }

  // 关闭AI助理
  function closeAssistant() {
    message.info('请点击AI助理界面的关闭按钮');
  }

  // 处理快捷问题点击
  function handleQuestionClick(question: Question) {
    message.success(`点击了问题: ${question.text}`);
  }

  // 添加测试历史记录
  function addTestHistory() {
    try {
      const history = JSON.parse(localStorage.getItem('ai-chat-history') || '[]');
      const today = new Date().toLocaleDateString('zh-CN', { 
        month: 'long', 
        day: 'numeric' 
      });
      
      const testEntry = {
        date: today,
        timestamp: Date.now(),
        messages: [
          '测试问题：' + Math.random().toString(36).substring(7),
          '这是AI的测试回复内容',
        ],
      };
      
      history.unshift(testEntry);
      localStorage.setItem('ai-chat-history', JSON.stringify(history));
      
      loadHistoryCount();
      message.success('已添加测试历史记录');
    } catch (error) {
      message.error('添加失败');
    }
  }

  // 查看历史记录
  function viewHistory() {
    const history = localStorage.getItem('ai-chat-history');
    console.log('历史记录:', JSON.parse(history || '[]'));
    message.info('已在控制台打印历史记录，或点击AI助理的历史按钮查看');
  }

  // 清空历史记录
  function clearHistory() {
    localStorage.removeItem('ai-chat-history');
    loadHistoryCount();
    message.success('已清空历史记录');
  }

  // 加载历史记录数量
  function loadHistoryCount() {
    try {
      const history = JSON.parse(localStorage.getItem('ai-chat-history') || '[]');
      historyCount.value = history.length;
    } catch {
      historyCount.value = 0;
    }
  }

  onMounted(() => {
    loadHistoryCount();
  });
</script>

<style lang="less" scoped>
  .ai-assistant-test {
    min-height: 100vh;
    background: linear-gradient(180deg, #F5F7FB 0%, #FFFFFF 100%);
    padding: 40px 20px;
  }

  .test-container {
    max-width: 1200px;
    margin: 0 auto;
    
    h1 {
      font-size: 32px;
      font-weight: 600;
      color: #1A1A1A;
      margin-bottom: 40px;
      text-align: center;
    }
  }

  .test-section {
    background: #FFFFFF;
    border-radius: 16px;
    padding: 24px;
    margin-bottom: 24px;
    box-shadow: 0 2px 12px rgba(0, 0, 0, 0.08);
    
    h2 {
      font-size: 20px;
      font-weight: 600;
      color: #3D7AFF;
      margin-bottom: 20px;
    }
    
    h3 {
      font-size: 16px;
      font-weight: 600;
      color: #666;
      margin-bottom: 16px;
    }
    
    h4 {
      font-size: 14px;
      font-weight: 500;
      color: #999;
      margin-bottom: 12px;
    }
  }

  .button-group {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
  }

  .component-demo {
    margin-bottom: 32px;
    
    &:last-child {
      margin-bottom: 0;
    }
  }

  .avatar-demo {
    display: flex;
    gap: 48px;
    align-items: flex-start;
    
    .avatar-item {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 16px;
      
      p {
        margin: 0;
        font-size: 14px;
        color: #666;
      }
    }
  }

  .questions-demo {
    max-width: 600px;
  }

  .history-count {
    margin-top: 16px;
    padding: 12px;
    background: #F5F7FB;
    border-radius: 8px;
    font-size: 14px;
    color: #666;
  }

  .style-test {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    
    .color-item {
      flex: 1;
      min-width: 200px;
      height: 80px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      
      span {
        color: #FFFFFF;
        font-weight: 600;
        font-size: 14px;
      }
    }
  }

  .status-list {
    margin: 0;
    padding-left: 20px;
    
    li {
      margin-bottom: 12px;
      font-size: 14px;
      color: #666;
      line-height: 1.6;
      
      &:last-child {
        margin-bottom: 0;
      }
    }
  }
</style>

