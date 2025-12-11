# IconCollapse 组件

实现 Ant Design Vue 4.x 的 `collapsible="icon"` 功能，只允许点击图标展开/收起折叠面板。

## 功能

- ✅ 只有点击图标才能展开/收起
- ✅ 点击标题区域不触发展开/收起
- ✅ 完全兼容 Ant Design Vue 3.x
- ✅ 支持所有原生 Collapse 属性和事件

## 使用方法

### 基础用法

```vue
<template>
  <IconCollapse v-model:activeKey="activeKey" accordion ghost expandIconPosition="right">
    <a-collapse-panel key="1" header="面板标题 1">
      <p>面板内容 1</p>
    </a-collapse-panel>
    <a-collapse-panel key="2" header="面板标题 2">
      <p>面板内容 2</p>
    </a-collapse-panel>
  </IconCollapse>
</template>

<script setup>
import { ref } from 'vue';
import { IconCollapse } from '/@/components/Collapse';

const activeKey = ref(['1']);
</script>
```

### 嵌套使用

```vue
<template>
  <IconCollapse v-model:activeKey="outerKey">
    <a-collapse-panel key="outer">
      <template #header>外层面板</template>
      
      <IconCollapse v-model:activeKey="innerKey">
        <a-collapse-panel key="inner1" header="内层面板 1">
          <p>内容 1</p>
        </a-collapse-panel>
        <a-collapse-panel key="inner2" header="内层面板 2">
          <p>内容 2</p>
        </a-collapse-panel>
      </IconCollapse>
    </a-collapse-panel>
  </IconCollapse>
</template>
```

## API

### IconCollapse Props

继承所有 `a-collapse` 的属性：

| 属性 | 说明 | 类型 | 默认值 |
|------|------|------|--------|
| activeKey | 当前激活的面板 | `string \| string[]` | - |
| accordion | 手风琴模式 | `boolean` | `false` |
| bordered | 是否有边框 | `boolean` | `true` |
| expandIconPosition | 图标位置 | `'left' \| 'right'` | `'left'` |
| ghost | 幽灵模式 | `boolean` | `false` |

### IconCollapse Events

| 事件 | 说明 | 回调参数 |
|------|------|----------|
| change | 切换面板时触发 | `(key: string \| string[]) => void` |
| update:activeKey | 激活面板变化时触发 | `(key: string \| string[]) => void` |

### IconCollapsePanel

使用原生 `a-collapse-panel`，无需特殊处理。

## 实现原理

通过 CSS 禁用标题区域的点击事件，只保留图标区域可点击：

```less
.icon-collapsible-collapse {
  // 禁用标题区域点击
  .ant-collapse-header {
    cursor: default !important;
    pointer-events: none;
  }

  // 只允许图标可点击
  .ant-collapse-expand-icon {
    pointer-events: auto;
    cursor: pointer !important;
  }
}
```

## 已应用位置

- `src/components/VisualPortal/Design/components/RightPanel.vue`
- `src/views/system/log/Detail.vue`
- `src/components/Zhpt/InputTable/src/InputTable.vue`
- `src/views/common/dynamicModel/list/detail/Item.vue`

## 注意事项

1. 不要修改 `node_modules` 中的原生组件代码
2. 使用 `IconCollapse` 替代 `a-collapse` 即可
3. `a-collapse-panel` 保持不变
4. 完全兼容现有代码，无需修改其他属性
