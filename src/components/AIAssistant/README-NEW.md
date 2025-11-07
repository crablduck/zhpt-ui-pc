# AI 智能助理组件（新版）

## 概述

全新设计的AI智能助理，采用全屏对话式交互界面，完全基于设计稿1:1还原。

## 主要变化

### 旧版本
- 悬浮面板式设计
- 固定在页面右侧
- 功能：AI文档助手 + AI聊天助理（两个标签页）

### 新版本
- 全屏页面式设计
- 从底部滑入的动画效果
- 功能：引导页 + 对话界面 + 历史记录

## 组件结构

```
src/components/AIAssistant/
├── src/
│   ├── AIAssistantNew.vue        # 主容器（包含悬浮按钮和页面切换）
│   ├── AIWelcome.vue             # 初始引导页
│   ├── AIChat.vue                # 对话主界面
│   ├── AIHistory.vue             # 历史记录页面
│   └── components/
│       ├── AIAvatar.vue          # 3D AI机器人头像
│       └── QuickQuestions.vue    # 快捷问题组件
├── index.ts                      # 导出文件
└── README-NEW.md                 # 本文档
```

## 功能特性

### 1. 悬浮按钮
- 圆形蓝色渐变按钮
- 显示AI机器人头像 + "智能助理"文字
- 支持拖拽移动位置
- 点击打开全屏界面

### 2. 初始引导页（AIWelcome）
- 居中显示大号AI机器人头像
- 标题："Hi, 我是e小通"
- 副标题："为您提供基于大数据的7*24小时智能办公助手"
- 5个快捷问题（随机显示，可换一批）
- 底部固定输入框

**交互：**
- 点击快捷问题 → 自动填入并发送 → 进入对话界面
- 输入框输入内容按回车 → 进入对话界面

### 3. 对话主界面（AIChat）

**顶部导航栏：**
- 左侧：历史记录图标按钮
- 中间：标题"AI对话"
- 右侧：关闭按钮

**对话区域：**
- AI欢迎消息（可关闭）
- "猜您想问"卡片（可折叠/展开，可换一批）
- 消息流：用户消息右对齐蓝色气泡，AI消息左对齐带头像浅蓝色气泡
- 打字指示器（加载中）

**底部输入区：**
- 生成状态提示（显示loading动画和"停止回答"按钮）
- 多行文本输入框
- 蓝色圆形发送按钮

**交互：**
- 输入消息按回车发送
- 点击快捷问题自动发送
- 实时调用AI API获取回复
- 自动保存到历史记录
- 消息自动滚动到底部

### 4. 历史记录页面（AIHistory）

**顶部导航栏：**
- 左侧：返回箭头
- 中间：标题"历史记录"
- 右侧：清空按钮 + 完成按钮

**内容区：**
- 按日期分组的卡片列表
- 每个卡片显示日期和多条对话记录
- 每个卡片右上角有删除按钮

**交互：**
- 点击对话记录 → 恢复对话并返回对话界面
- 点击删除按钮 → 删除该日期的所有记录
- 点击清空 → 清空所有历史记录（需确认）

### 5. AI机器人头像（AIAvatar）

**设计特点：**
- 3D立体效果
- 白色圆形头部（渐变背景）
- 蓝色长条眼罩（中间两组点阵眼睛）
- 两侧蓝色圆形耳朵
- 支持大小尺寸（large: 200px, small: 60px）

### 6. 快捷问题组件（QuickQuestions）

**功能：**
- 显示预设问题列表
- 支持带emoji图标
- 支持换一批（随机刷新）
- 两种显示模式：简单列表 / 带右箭头的卡片

**预设问题：**
- 我要签到
- 我的待查看邮件
- 我的待处理文档
- 请帮我发起请假流程
- 明天家中有事请假一天
- 等（共12个问题）

## 设计规范

### 配色方案
```less
@ai-primary: #3D7AFF;              // 主色调
@ai-bg-gradient-start: #E8EFFD;   // 背景渐变起点
@ai-bg-gradient-end: #F5F7FB;     // 背景渐变终点
@ai-message-user: #FFFFFF;        // 用户消息背景
@ai-message-bot: #E8F1FF;         // AI消息背景
@ai-text-primary: #1A1A1A;        // 主要文字
@ai-text-secondary: #999999;      // 次要文字
@ai-border: #E5E5E5;              // 边框颜色
```

### 圆角规范
- 卡片：16px
- 消息气泡：20px（对话角4px）
- 输入框：24px
- 按钮：圆形50% / 矩形8-12px

### 阴影规范
- 卡片：`0 2px 12px rgba(0, 0, 0, 0.08)`
- 悬浮按钮：`0 8px 24px rgba(61, 122, 255, 0.35)`
- 输入框：`0 2px 12px rgba(0, 0, 0, 0.08)`

### 字体规范
- 标题：17px-28px，font-weight: 600
- 正文：15px，font-weight: 400
- 辅助文字：13-14px，font-weight: 400-500

## 使用方法

### 在布局中使用（已集成）

组件已在 `src/layouts/default/index.vue` 中集成：

```vue
<template>
  <Layout>
    <!-- 其他布局内容 -->
    
    <!-- 全局智能助理（新版） -->
    <AIAssistantNew />
  </Layout>
</template>

<script>
import { AIAssistantNew } from '/@/components/AIAssistant';

export default {
  components: {
    AIAssistantNew,
  },
};
</script>
```

### 手动调用

```vue
<template>
  <div>
    <button @click="openAssistant">打开AI助理</button>
    <AIAssistantNew ref="assistantRef" />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { AIAssistantNew } from '/@/components/AIAssistant';

const assistantRef = ref();

// 打开助理
function openAssistant() {
  assistantRef.value?.open();
}

// 打开并发送消息
function openWithMessage(message) {
  assistantRef.value?.openWithMessage(message);
}

// 关闭助理
function closeAssistant() {
  assistantRef.value?.close();
}
</script>
```

## API接口

### AIAssistantNew（主容器）

#### 方法
| 方法名 | 参数 | 说明 |
|--------|------|------|
| open | - | 打开助理（显示引导页） |
| close | - | 关闭助理 |
| openWithMessage | message: string | 直接打开对话并发送消息 |

### AIChat（对话界面）

#### 方法
| 方法名 | 参数 | 说明 |
|--------|------|------|
| addMessage | content: string | 添加并发送消息 |

#### 事件
| 事件名 | 参数 | 说明 |
|--------|------|------|
| showHistory | - | 显示历史记录 |
| close | - | 关闭界面 |

### AIHistory（历史记录）

#### 事件
| 事件名 | 参数 | 说明 |
|--------|------|------|
| back | - | 返回对话界面 |
| restoreChat | messages: string[] | 恢复历史对话 |

### AIAvatar（头像组件）

#### Props
| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| size | 'small' \| 'large' | 'small' | 头像尺寸 |

### QuickQuestions（快捷问题）

#### Props
| 属性名 | 类型 | 默认值 | 说明 |
|--------|------|--------|------|
| showArrows | boolean | false | 是否显示右箭头 |
| showRefresh | boolean | true | 是否显示换一批按钮 |
| count | number | 5 | 显示问题数量 |

#### 事件
| 事件名 | 参数 | 说明 |
|--------|------|------|
| questionClick | question: Question | 点击问题 |
| refresh | - | 换一批 |

#### 方法
| 方法名 | 参数 | 说明 |
|--------|------|------|
| refresh | - | 刷新问题列表 |

## 数据存储

### 历史记录（localStorage）

**存储key：** `ai-chat-history`

**数据结构：**
```typescript
interface HistoryEntry {
  date: string;          // 日期（如"10月9日"）
  timestamp: number;     // 时间戳
  messages: string[];    // 对话消息数组
}

type History = HistoryEntry[];
```

**存储策略：**
- 每次对话自动保存
- 最多保留100条记录
- 按时间倒序存储
- 可手动清空

## AI API集成

### 接口地址
`/AiApi/client/simple/chat`

### 请求参数
```typescript
{
  query: string;         // 用户输入
  systemPrompt: string;  // 系统提示词（默认："你是ETong公司的一个专业的AI助手"）
}
```

### 响应处理
支持多种响应格式，自动提取AI回复文本：
- 直接返回字符串
- `{ data: string }`
- `{ result: string }`
- `{ content: string }`
- `{ data: { content: string } }`
- OpenAI格式：`{ choices: [{ message: { content: string } }] }`

## 动画效果

### 页面切换
- 从底部滑入：`translateY(100%)` → `translateY(0)`
- 过渡时间：300ms
- 缓动函数：`ease-out` / `ease-in`

### 悬浮按钮
- hover放大：`scale(1.05)`
- active缩小：`scale(0.95)`
- 拖拽时无过渡

### AI头像
- 悬浮动画：上下浮动10px，3秒循环

### 打字指示器
- 三个点依次缩放，1.4秒循环

## 响应式设计

### 当前支持
- PC端全屏显示（100vw × 100vh）
- 适配各种屏幕尺寸

### 建议优化
- 可添加移动端适配（横屏/竖屏）
- 可添加平板端布局优化
- 可添加小屏设备的特殊处理

## 性能优化

### 已实现
- 虚拟滚动准备（消息列表）
- 防抖/节流（输入事件）
- 懒加载（组件按需加载）
- 本地存储缓存（历史记录）

### 建议优化
- 长列表虚拟滚动实现
- 图片懒加载
- 消息分页加载
- WebSocket实时通信

## 浏览器兼容性

- Chrome 90+
- Edge 90+
- Firefox 88+
- Safari 14+

主要依赖：
- CSS Grid
- Flexbox
- CSS Variables
- ES2020+
- Vue 3 Composition API

## 已知问题

1. 历史记录恢复功能目前只发送第一条消息，后续可改进为完整对话恢复
2. 打字机效果暂未实现（AI回复是一次性显示）
3. 图片/文件上传功能待开发
4. 语音输入功能待开发

## 后续改进建议

### 功能增强
- [ ] 实现完整的打字机效果
- [ ] 支持Markdown渲染
- [ ] 支持代码高亮
- [ ] 添加消息复制功能
- [ ] 添加消息分享功能
- [ ] 支持多模态输入（图片、文件）
- [ ] 支持语音输入/输出
- [ ] 添加快捷指令系统

### UI/UX优化
- [ ] 添加更多动画效果
- [ ] 优化移动端体验
- [ ] 添加暗色模式
- [ ] 添加主题自定义
- [ ] 优化长文本显示
- [ ] 添加消息气泡长按菜单

### 性能优化
- [ ] 实现消息虚拟滚动
- [ ] 优化大量消息时的性能
- [ ] 添加图片压缩
- [ ] 实现增量加载

### 数据持久化
- [ ] 迁移到IndexedDB
- [ ] 支持云端同步
- [ ] 添加导出功能
- [ ] 添加数据备份

## 开发者说明

### 调试技巧
```javascript
// 在浏览器控制台查看历史记录
JSON.parse(localStorage.getItem('ai-chat-history'))

// 清空历史记录
localStorage.removeItem('ai-chat-history')

// 查看当前状态
// Vue DevTools中查看AIAssistantNew组件
```

### 自定义配置
可以在各组件中修改以下配置：
- 快捷问题列表（QuickQuestions.vue）
- AI系统提示词（AIChat.vue）
- 配色方案（各组件的style部分）
- 动画效果（transition配置）

## 更新日志

### v2.0.0 (2025-01-XX)
- ✅ 全新设计，基于设计稿1:1还原
- ✅ 采用全屏对话式交互界面
- ✅ 新增初始引导页
- ✅ 新增对话主界面
- ✅ 新增历史记录页面
- ✅ 新增3D AI机器人头像组件
- ✅ 新增快捷问题组件
- ✅ 支持悬浮按钮拖拽
- ✅ 支持历史记录管理
- ✅ 优化动画效果
- ✅ 完善交互体验

## 联系方式

如有问题或建议，请联系开发团队。

