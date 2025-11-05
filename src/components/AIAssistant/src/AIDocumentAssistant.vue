<template>
  <div class="ai-write-section">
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
</template>

<script lang="ts" setup>
  import { ref, nextTick } from 'vue';
  import { CopyOutlined } from '@ant-design/icons-vue';
  import { message } from 'ant-design-vue';
  import { markdownToHtml } from './utils/markdown';

  const DEFAULT_SYSTEM_PROMPT = '你是ETong公司的一个专业的AI助手';
  
  // 工具对应的 systemPrompt
  const TOOL_PROMPTS = {
    summary: '你是一个专业的文本摘要助手。请用简洁准确的语言提取核心要点,保持客观中立,突出关键信息。摘要应该条理清晰、逻辑严谨。',
    expand: '你是一个专业的文本扩写助手。请在保持原意的基础上,丰富内容细节,添加合理的背景信息、具体例子和深入阐述,使文本更加充实完整,字数至少为原文的三倍。',
    polish: '你是一个专业的文本润色助手。请优化文字表达,使语言更加流畅优美、准确得体,提升整体质量和可读性,同时保持原文核心意思不变。',
    correct: '请扮演一位资深的公文写作与审校专家。请仔细检查以下公文内容，找出其中的错误并进行修正。',
  };

  // Props
  interface Props {
    isFoxitEditorActive?: boolean;
  }

  withDefaults(defineProps<Props>(), {
    isFoxitEditorActive: false,
  });

  // Emits
  const emit = defineEmits<{
    insertContent: [content: string, mode: 'insert' | 'replace', contentType?: 'text' | 'html'];
  }>();

  // 状态
  const inputContent = ref('');
  const generating = ref(false);
  const generatedContent = ref('');
  const displayContent = ref('');
  const typingTimer = ref<number | null>(null);
  const selectedTool = ref<string>('');
  const insertMode = ref<'insert' | 'replace'>('insert');

  // 打字机效果
  function typewriterEffect(text: string, speed = 30) {
    displayContent.value = '';
    let index = 0;

    if (typingTimer.value) {
      clearInterval(typingTimer.value);
    }

    typingTimer.value = window.setInterval(() => {
      if (index < text.length) {
        displayContent.value += text[index];
        index++;
        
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
      const systemPrompt = selectedTool.value 
        ? TOOL_PROMPTS[selectedTool.value] 
        : DEFAULT_SYSTEM_PROMPT;

      console.log('[AI文档助手] 使用工具:', selectedTool.value || '默认', '| Prompt:', systemPrompt);

      const aiText = await fetchAiResponse(inputContent.value.trim(), systemPrompt);

      if (!aiText) {
        message.warning('未获取到生成内容，请稍后重试');
        return;
      }

      generatedContent.value = aiText;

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

  // 重新生成
  function handleRegenerate() {
    if (typingTimer.value) {
      clearInterval(typingTimer.value);
      typingTimer.value = null;
    }
    generatedContent.value = '';
    displayContent.value = '';
    
    handleGenerate();
  }

  // 插入内容
  function handleInsertContent() {
    const content = generatedContent.value;
    if (!content) {
      message.warning('没有可插入的内容');
      return;
    }

    // 将 Markdown 转换为 HTML
    const html = markdownToHtml(content);
    
    console.log('[AI文档助手] 原始 Markdown:', content);
    console.log('[AI文档助手] 转换后 HTML:', html);

    // 发送 HTML 内容并标记类型为 html
    emit('insertContent', html, insertMode.value, 'html');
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

  // 设置内容和工具
  function setContent(content: string, tool?: string, mode: 'insert' | 'replace' = 'insert') {
    inputContent.value = content;
    insertMode.value = mode;
    
    if (tool && ['summary', 'expand', 'polish', 'correct'].includes(tool)) {
      selectedTool.value = tool;
    }
    
    if (typingTimer.value) {
      clearInterval(typingTimer.value);
      typingTimer.value = null;
    }
    generatedContent.value = '';
    displayContent.value = '';
  }

  // 对外暴露
  defineExpose({
    setContent,
    generate: handleGenerate,
  });
</script>

<style lang="less" scoped>
  @import './styles/document-assistant.less';
</style>

