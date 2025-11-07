# AI图标使用指南

## 图标资源位置

所有AI智能助理图标存放在：`src/assets/AI-icons/`

## 图标清单

| 图标文件 | 用途 | 尺寸 | 使用位置 |
|---------|------|------|---------|
| logo.png | AI机器人主logo | 60px / 200px | 悬浮按钮、引导页、对话头像 |
| history.png | 历史记录 | 20px | 对话界面顶部导航左侧 |
| guess.png | 猜您想问 | 24px | "猜您想问"卡片标题 |
| change.png | 换一批 | 16-18px | 快捷问题换一批按钮 |
| fire1.png | 火焰图标1 | 18px | 快捷问题前缀（样式1） |
| fire2.png | 火焰图标2 | 18px | 快捷问题前缀（样式2） |
| fire3.png | 火焰图标3 | 18px | 快捷问题前缀（样式3） |

## 使用方法

### 在Vue组件中引用

#### 方式1：直接使用路径（推荐）
```vue
<template>
  <img src="/@/assets/AI-icons/logo.png" alt="AI助理" />
</template>
```

#### 方式2：动态绑定
```vue
<template>
  <img :src="`/@/assets/AI-icons/${iconName}.png`" alt="" />
</template>

<script setup>
const iconName = 'logo';
</script>
```

### 图标样式控制

#### CSS样式示例
```less
.icon {
  width: 20px;
  height: 20px;
  object-fit: contain;  // 保持图标比例
  flex-shrink: 0;       // 防止图标被压缩
}
```

#### 响应式尺寸
```less
.icon {
  &.small { width: 16px; height: 16px; }
  &.medium { width: 24px; height: 24px; }
  &.large { width: 32px; height: 32px; }
}
```

## 火焰图标循环使用

快捷问题中的火焰图标会循环使用三种样式：

```typescript
// 获取火焰图标编号（1、2、3循环）
function getFireIcon(index: number): number {
  return (index % 3) + 1;
}

// 使用示例
<img :src="`/@/assets/AI-icons/fire${getFireIcon(index)}.png`" />
```

**效果**：
- 第1个问题 → fire1.png
- 第2个问题 → fire2.png
- 第3个问题 → fire3.png
- 第4个问题 → fire1.png（重新循环）
- ...以此类推

## 添加新图标

### 步骤1：添加图标文件
将新图标放入 `src/assets/AI-icons/` 目录

### 步骤2：在组件中使用
```vue
<img src="/@/assets/AI-icons/your-new-icon.png" alt="描述" />
```

### 步骤3：添加样式
```less
.your-icon {
  width: 24px;
  height: 24px;
  object-fit: contain;
}
```

## 图标规范

### 文件格式
- **格式**：PNG（推荐）或SVG
- **透明度**：支持透明背景
- **色彩模式**：RGB或RGBA

### 尺寸规范
| 用途 | 推荐尺寸 | 最小尺寸 |
|------|---------|---------|
| 小图标 | 48x48px | 32x32px |
| 中图标 | 96x96px | 64x64px |
| 大图标 | 256x256px | 128x128px |
| Logo | 512x512px | 256x256px |

### 命名规范
- 使用小写字母和连字符
- 描述性命名：如 `history.png`、`change.png`
- 有系列的图标：使用数字后缀，如 `fire1.png`、`fire2.png`

### 优化建议
- 压缩PNG文件（保持质量的同时减小体积）
- 移除不必要的元数据
- 使用适当的分辨率（不要过大）

## 常见问题

### Q1: 图标显示模糊怎么办？
A: 确保提供的图标尺寸至少是显示尺寸的2倍（用于Retina屏幕）

### Q2: 图标颜色可以修改吗？
A: PNG图标颜色固定，如需修改颜色，建议使用SVG格式或提供多个颜色版本

### Q3: 如何确保图标加载失败时有备用方案？
A: 始终添加有意义的alt属性：
```vue
<img src="/@/assets/AI-icons/logo.png" alt="AI助理" />
```

### Q4: 图标可以添加动画吗？
A: 可以，通过CSS添加：
```less
.icon {
  transition: transform 0.3s ease;
  
  &:hover {
    transform: rotate(180deg);  // 旋转动画
  }
}
```

## 性能优化

### 图标预加载
如需预加载关键图标：
```vue
<link rel="preload" as="image" href="/@/assets/AI-icons/logo.png" />
```

### 懒加载
非关键图标可以懒加载：
```vue
<img 
  src="/@/assets/AI-icons/logo.png" 
  loading="lazy"
  alt="AI助理" />
```

### 图标合并（Sprite）
如有大量小图标，考虑使用CSS Sprite技术合并

## 浏览器兼容性

- ✅ Chrome 90+
- ✅ Edge 90+
- ✅ Firefox 88+
- ✅ Safari 14+
- ✅ 所有现代移动浏览器

## 相关资源

- [图标更新说明](../../AI-ICONS-UPDATE.md)
- [组件文档](./README-NEW.md)
- [完整更新报告](../../AI-ASSISTANT-UPDATE.md)

