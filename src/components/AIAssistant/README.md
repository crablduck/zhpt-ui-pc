# AI 智能助理组件

## 功能概述

全局悬浮的 AI 智能助理组件，提供"AI帮我写"等功能。

## 特性

- ✅ 全局悬浮按钮，点击展开/收起，支持自由拖拽
- ✅ 医疗行业主题风格，#3772FF 蓝色系
- ✅ 支持多标签页（AI帮我写、模板库等）
- ✅ 集成真实 AI API，实时生成内容
- ✅ 打字机效果展示生成结果
- ✅ 可最小化和关闭
- ✅ 响应式设计
- ✅ 优雅的动画效果和过渡
- ✅ 与 Foxit 编辑器联动，支持内容插入/替换

## 组件结构

```
src/components/AIAssistant/
├── src/
│   └── AIAssistant.vue    # 主组件
├── index.ts               # 导出文件
└── README.md             # 说明文档
```

## 使用方法

### 1. 全局使用（已集成到布局）

组件已经集成到 `src/layouts/default/index.vue` 中，会在所有使用默认布局的页面显示。

### 2. 在特定页面使用

```vue
<template>
  <div>
    <AIAssistant ref="aiAssistantRef" />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import AIAssistant from '/@/components/AIAssistant';

const aiAssistantRef = ref();

// 打开助理
function openAssistant() {
  aiAssistantRef.value?.open();
}

// 关闭助理
function closeAssistant() {
  aiAssistantRef.value?.close();
}
</script>
```

## 组件 API

### 暴露的方法

| 方法名 | 说明 | 参数 |
|--------|------|------|
| open | 打开智能助理面板 | - |
| close | 关闭智能助理面板 | - |

### 内部状态

| 状态名 | 类型 | 说明 | 默认值 |
|--------|------|------|--------|
| visible | Boolean | 面板是否可见 | false |
| activeTab | String | 当前激活的标签页 | 'ai' |
| inputContent | String | 输入内容 | '' |
| selectedDate | Dayjs | 选择的日期 | 当前日期 |
| generating | Boolean | 是否正在生成 | false |

## 功能说明

### 1. AI 帮我写

**功能描述：**
- 提供多种文档模板（发言稿、通知、新闻稿、演讲等）
- 支持自定义输入需求
- 可选择日期
- 模拟 AI 生成过程（2秒延迟）
- 生成假数据展示

**使用流程：**
1. 点击悬浮按钮打开面板
2. 选择"AI帮我写"标签（默认）
3. 可选择工具栏中的文档类型（可选）
4. 在文本框中输入需求描述
5. 选择日期（默认当前日期）
6. 点击"生成"按钮
7. 等待生成完成（模拟）
8. 查看控制台输出的生成内容

**输入示例：**
```
现要召开村委员选举工作会议，请帮我写一个通知，700字
```

**生成结果（假数据）：**
- 自动生成格式化的通知文档
- 包含标题、正文、落款
- 使用选择的日期

### 2. 其他标签页

目前为占位状态，显示"功能开发中..."

- AI模板
- 合辑
- 翻译

## 样式定制

### 医疗行业主题色

组件采用清新的医疗行业配色方案：

```less
// 主题色定义
@medical-primary: #3772FF;           // 主色 - 医疗蓝
@medical-primary-light: #5B8FFF;     // 浅色
@medical-primary-dark: #2059E0;      // 深色
@medical-secondary: #00D9C0;         // 辅助色 - 青绿色
@medical-bg: #F8FAFB;               // 背景色
@medical-border: #E5EAF0;           // 边框色
@medical-text-primary: #2C3E50;     // 主文本
@medical-text-secondary: #64748B;   // 次要文本
@medical-success: #10B981;          // 成功色
@medical-shadow: rgba(55, 114, 255, 0.15); // 阴影色
```

### 设计理念

**医疗行业风格特点：**
1. **清爽简洁**：使用大量留白，降低视觉压力
2. **专业可信**：采用医疗蓝作为主色，传递专业感
3. **柔和圆润**：圆角设计，避免尖锐元素
4. **层次分明**：使用渐变和阴影营造层次感
5. **易于识别**：清晰的视觉层级和色彩对比

### 关键设计元素

```less
// 1. 悬浮按钮 - 圆润有活力
.ai-float-button {
  background: linear-gradient(135deg, @medical-primary 0%, @medical-primary-light 100%);
  border-radius: 28px;
  box-shadow: 0 4px 16px @medical-shadow;
  border: 2px solid rgba(255, 255, 255, 0.3);
}

// 2. 面板设计 - 卡片式布局
.ai-panel {
  border-radius: 16px;
  box-shadow: 0 12px 48px rgba(55, 114, 255, 0.12);
  border: 1px solid @medical-border;
}

// 3. 输入框 - 柔和边框
.ai-textarea {
  border-radius: 12px;
  border: 2px solid @medical-border;
  
  &:focus {
    border-color: @medical-primary;
    box-shadow: 0 0 0 4px rgba(55, 114, 255, 0.08);
  }
}

// 4. 按钮 - 渐变立体感
.ant-btn-primary {
  background: linear-gradient(135deg, @medical-primary 0%, @medical-primary-light 100%);
  box-shadow: 0 4px 12px rgba(55, 114, 255, 0.2);
  border-radius: 12px;
}
```

## 位置调整

### 修改悬浮按钮位置

在 `AIAssistant.vue` 中修改 `floatButtonStyle`：

```typescript
const floatButtonStyle = computed(() => ({
  position: 'fixed',
  right: '20px',  // 距离右侧距离
  bottom: '20px', // 距离底部距离
  zIndex: 999,
}));
```

### 修改面板位置

在 `AIAssistant.vue` 中修改 `panelStyle`：

```typescript
const panelStyle = computed(() => ({
  position: 'fixed',
  right: '20px',           // 距离右侧距离
  top: '50%',              // 垂直居中
  transform: 'translateY(-50%)',
  zIndex: 1000,
}));
```

## 后续开发建议

### 1. 接入真实 AI API

```typescript
// 修改 handleGenerate 方法
async function handleGenerate() {
  if (!inputContent.value.trim()) {
    message.warning('请输入内容');
    return;
  }

  generating.value = true;

  try {
    // 调用真实 AI API
    const response = await fetch('/api/ai/generate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        prompt: inputContent.value,
        date: selectedDate.value.format('YYYY-MM-DD'),
        type: 'notice', // 或其他类型
      }),
    });

    const result = await response.json();
    
    // 处理返回结果
    console.log('生成的内容：', result.content);
    message.success('生成成功！');
    
    // 可以打开新窗口展示结果，或者添加结果展示区域
    
  } catch (error) {
    message.error('生成失败：' + error.message);
  } finally {
    generating.value = false;
  }
}
```

### 2. 添加历史记录

```typescript
// 添加状态
const history = ref<Array<{
  id: string;
  input: string;
  output: string;
  date: string;
}>>([]);

// 保存到历史
function saveToHistory(input: string, output: string) {
  history.value.unshift({
    id: Date.now().toString(),
    input,
    output,
    date: dayjs().format('YYYY-MM-DD HH:mm:ss'),
  });
  
  // 只保留最近10条
  if (history.value.length > 10) {
    history.value = history.value.slice(0, 10);
  }
}
```

### 3. 实现其他标签页

**AI模板：**
- 显示预设模板列表
- 点击选择模板，自动填充到输入框

**合辑：**
- 显示常用文档集合
- 快速访问常用模板

**翻译：**
- 提供文本翻译功能
- 支持多语言互译

### 4. 添加结果展示区

在面板中添加一个结果展示区域：

```vue
<!-- 结果展示区 -->
<div v-if="generatedResult" class="ai-result-section">
  <div class="ai-result-header">
    <span>生成结果</span>
    <a-button size="small" @click="handleCopy">复制</a-button>
  </div>
  <div class="ai-result-content">
    {{ generatedResult }}
  </div>
</div>
```

## 注意事项

1. **性能优化**：如果需要在多个地方使用，建议使用单例模式
2. **移动端适配**：当前为桌面端设计，移动端可能需要调整样式
3. **权限控制**：可以根据用户权限控制组件显示
4. **数据持久化**：历史记录等数据可以存储到 localStorage
5. **错误处理**：完善 API 调用的错误处理逻辑

## 示例效果

- 悬浮按钮：右下角渐变紫色按钮
- 点击后：右侧展开面板（360px 宽度）
- 标签页：可切换不同功能
- 输入区：支持多行文本输入
- 日期选择：默认当前日期
- 生成按钮：点击后显示 loading 状态
- 结果：控制台输出生成内容

## 更新日志

### v1.0.0 (2025-01-29)
- ✅ 初始版本
- ✅ 实现悬浮按钮
- ✅ 实现面板展开/收起
- ✅ 实现"AI帮我写"静态界面
- ✅ 实现假数据生成演示

