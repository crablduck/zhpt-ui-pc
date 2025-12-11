# IconCollapse 组件更新日志

## 2024-12-10 - 初始版本

### 创建原因
Ant Design Vue 3.x 不支持 `collapsible="icon"` 属性（该功能在 4.x 中才支持），为了实现"只点击图标才能展开/收起折叠面板"的功能，创建了此自定义组件。

### 实现方式
通过 CSS 的 `pointer-events` 属性控制点击区域：
- 禁用标题区域的点击事件
- 只保留图标区域可点击
- 完全兼容原生 `a-collapse` 的所有属性和事件

### 已更新的文件

#### 1. 核心组件
- ✅ `src/components/VisualPortal/Design/components/RightPanel.vue`
  - 门户设计器右侧属性面板
  - 使用场景：控件属性配置

#### 2. 系统日志
- ✅ `src/views/system/log/Detail.vue`
  - 日志详情页
  - 使用场景：请求地址、请求方法、请求参数、返回结果展示

#### 3. 表格组件
- ✅ `src/components/Zhpt/InputTable/src/InputTable.vue`
  - 输入表格组件（列表布局模式）
  - 使用场景：子表单数据展示和编辑

#### 4. 动态模型
- ✅ `src/views/common/dynamicModel/list/detail/Item.vue`
  - 动态模型详情项组件
  - 使用场景：折叠面板类型字段、子表单列表布局

#### 5. 表单生成器
- ✅ `src/components/FormGenerator/src/DraggableItem.vue`
  - 表单设计器拖拽项（TSX）
  - 使用场景：折叠面板组件的设计时渲染

- ✅ `src/components/FormGenerator/src/components/Parser.vue`
  - 表单解析器（TSX）
  - 使用场景：折叠面板组件的运行时渲染

### 技术细节

#### CSS 实现
```less
:deep(.icon-collapsible-collapse) {
  .ant-collapse-header {
    cursor: default !important;
    pointer-events: none;
  }
  
  .ant-collapse-expand-icon {
    pointer-events: auto;
    cursor: pointer !important;
  }
  
  .ant-collapse-arrow {
    pointer-events: auto;
    padding: 8px;
    margin: -8px;
  }
}
```

#### 组件注册
```typescript
// src/components/Collapse/index.ts
import IconCollapse from './src/IconCollapse.vue';
import IconCollapsePanel from './src/IconCollapsePanel.vue';

export { IconCollapse, IconCollapsePanel };
```

### 使用方法

#### 标准模板语法
```vue
<template>
  <IconCollapse v-model:activeKey="activeKey" accordion ghost expandIconPosition="right">
    <a-collapse-panel key="1" header="标题">
      <p>内容</p>
    </a-collapse-panel>
  </IconCollapse>
</template>

<script setup>
import { IconCollapse } from '/@/components/Collapse';
</script>
```

#### TSX/JSX 语法
```tsx
import { IconCollapse } from '/@/components/Collapse';

// 在 render 函数中
<IconCollapse ghost={true} expandIconPosition="right" v-model:activeKey={activeKey}>
  <a-collapse-panel key="1" header="标题">
    内容
  </a-collapse-panel>
</IconCollapse>
```

### 优势

1. **无需升级** - 不需要升级到 Ant Design Vue 4.x
2. **无侵入性** - 不修改 node_modules 中的原生组件
3. **完全兼容** - 支持所有原生 Collapse 的属性和事件
4. **易于维护** - 代码集中在自定义组件中
5. **可复用** - 全局可用，统一管理

### 注意事项

1. 只替换需要"仅图标可点击"功能的 `<a-collapse>`
2. `<a-collapse-panel>` 保持不变，继续使用原生组件
3. 如果未来升级到 Ant Design Vue 4.x，可以直接替换回原生组件

### 验证状态

✅ 所有 `collapsible="icon"` 已移除  
✅ 所有需要的地方已替换为 `IconCollapse`  
✅ 组件导入已正确添加  
✅ 支持标准模板和 TSX 两种语法
