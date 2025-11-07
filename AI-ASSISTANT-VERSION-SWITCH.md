# AI智能助理版本切换指南

## 概述

项目中现在支持两个版本的AI智能助理，可以通过配置轻松切换：

- **旧版（old）**：悬浮面板式，包含"AI文档助手"和"AI智能助理"两个标签页
- **新版（new）**：右侧弹窗式，全新UI设计，包含引导页、对话页和历史记录页

## 如何切换版本

### 方法1：修改配置文件（推荐）

编辑 `src/settings/projectSetting.ts` 文件：

```typescript
// AI智能助理版本: 'old' | 'new'
// 'old': 使用旧版AI助理（悬浮面板，带AI文档助手和AI智能助理两个标签页）
// 'new': 使用新版AI助理（右侧弹窗，新UI设计）
aiAssistantVersion: 'old',  // 改为 'new' 即可切换到新版
```

**切换到新版：**
```typescript
aiAssistantVersion: 'new',
```

**切换回旧版：**
```typescript
aiAssistantVersion: 'old',
```

### 方法2：通过代码动态切换

如果需要运行时动态切换，可以使用：

```typescript
import { useRootSetting } from '/@/hooks/setting/useRootSetting';

const { setRootSetting } = useRootSetting();

// 切换到新版
setRootSetting({ aiAssistantVersion: 'new' });

// 切换到旧版
setRootSetting({ aiAssistantVersion: 'old' });
```

## 版本对比

### 旧版特性
- ✅ 右侧悬浮面板（380px宽）
- ✅ 两个标签页：
  - AI文档助手：提供摘要、扩写、润色、纠错功能
  - AI智能助理：对话式交互
- ✅ 可拖拽悬浮按钮
- ✅ 与Foxit编辑器联动

### 新版特性
- ✅ 右侧弹窗（360px×780px）
- ✅ 三个页面：
  - 引导页：AI头像 + 快捷问题
  - 对话页："猜您想问"卡片 + 对话流
  - 历史记录页：按日期分组
- ✅ 全新UI设计（基于设计稿1:1还原）
- ✅ 背景图支持
- ✅ 新图标资源

## 技术实现

### 配置文件

**配置定义**：`src/settings/projectSetting.ts`
```typescript
aiAssistantVersion: 'old',
```

**类型定义**：`types/config.d.ts`
```typescript
aiAssistantVersion?: 'old' | 'new';
```

### Hook扩展

**文件**：`src/hooks/setting/useRootSetting.ts`
```typescript
const getAiAssistantVersion = computed(() => 
  appStore.getProjectConfig.aiAssistantVersion || 'old'
);
```

### 布局集成

**文件**：`src/layouts/default/index.vue`
```typescript
// 导入两个版本
import AIAssistant from '/@/components/AIAssistant/src/AIAssistant.vue';
import { AIAssistantNew } from '/@/components/AIAssistant';

// 根据配置动态选择
const { getAiAssistantVersion } = useRootSetting();
const aiAssistantComponent = computed(() => {
  const version = unref(getAiAssistantVersion);
  return version === 'new' ? 'AIAssistantNew' : 'AIAssistant';
});

// 动态组件渲染
<component :is="aiAssistantComponent" />
```

## 文件清单

### 新增文件
- `src/settings/projectSetting.ts` - 添加配置项
- `types/config.d.ts` - 添加类型定义
- `src/hooks/setting/useRootSetting.ts` - 添加getter
- `src/layouts/default/index.vue` - 实现动态切换

### 新版组件文件
```
src/components/AIAssistant/
├── src/
│   ├── AIAssistantNew.vue        # 新版主容器
│   ├── AIWelcome.vue             # 引导页
│   ├── AIChat.vue                # 对话页
│   ├── AIHistory.vue             # 历史记录页
│   └── components/
│       ├── AIAvatar.vue          # AI头像
│       └── QuickQuestions.vue    # 快捷问题
```

### 旧版组件文件
```
src/components/AIAssistant/
├── src/
│   ├── AIAssistant.vue           # 旧版主容器
│   ├── AIChatAssistant.vue       # 旧版聊天
│   └── AIDocumentAssistant.vue   # 旧版文档助手
```

## 注意事项

### 1. 清除缓存
修改配置后需要清除浏览器缓存，或硬刷新页面（Ctrl+F5）

### 2. 兼容性
- 两个版本共存，互不影响
- API接口复用，数据格式兼容
- 历史记录存储key相同（`ai-chat-history`）

### 3. 图标资源
新版使用了新的图标资源，确保以下文件存在：
```
src/assets/AI-icons/
├── logo.png
├── history.png
├── guess.png
├── change.png
├── change-blue.png
├── change_green.png
├── submit.png
├── fire1.png
├── fire2.png
├── fire3.png
├── background1.png
└── background2.png
```

### 4. 默认值
如果未配置 `aiAssistantVersion`，默认使用旧版（`'old'`）

## 调试方法

### 查看当前版本
在浏览器控制台：
```javascript
// 查看当前配置
import { useRootSetting } from '/@/hooks/setting/useRootSetting';
const { getAiAssistantVersion } = useRootSetting();
console.log(getAiAssistantVersion.value); // 'old' 或 'new'
```

### 动态切换测试
```javascript
import { useRootSetting } from '/@/hooks/setting/useRootSetting';
const { setRootSetting } = useRootSetting();

// 测试切换到新版
setRootSetting({ aiAssistantVersion: 'new' });
// 刷新页面查看效果

// 测试切换回旧版
setRootSetting({ aiAssistantVersion: 'old' });
// 刷新页面查看效果
```

## 常见问题

### Q1: 切换后没有效果？
A: 请清除浏览器缓存或硬刷新页面（Ctrl+F5）

### Q2: 报错找不到组件？
A: 确保两个版本的组件文件都存在，检查导入路径是否正确

### Q3: 新版图标不显示？
A: 检查 `src/assets/AI-icons/` 目录下的图标文件是否完整

### Q4: 如何永久切换？
A: 修改 `src/settings/projectSetting.ts` 中的配置项即可

### Q5: 可以同时显示两个版本吗？
A: 不可以，同一时间只能使用一个版本

## 未来计划

- [ ] 支持用户自定义切换（添加设置按钮）
- [ ] 数据迁移工具（如果数据格式不同）
- [ ] 版本对比工具
- [ ] A/B测试支持

## 相关文档

- [新版AI助理文档](./src/components/AIAssistant/README-NEW.md)
- [旧版AI助理文档](./src/components/AIAssistant/README.md)
- [完整更新报告](./AI-ASSISTANT-UPDATE.md)
- [图标使用指南](./src/components/AIAssistant/ICONS-USAGE.md)

---

**最后更新**: 2025-01-XX
**默认版本**: 旧版（old）
**推荐版本**: 根据实际需求选择

