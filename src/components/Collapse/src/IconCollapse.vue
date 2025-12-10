<template>
  <a-collapse
    v-bind="$attrs"
    :class="['icon-collapsible-collapse', $attrs.class]"
    @change="handleChange"
  >
    <slot></slot>
  </a-collapse>
</template>

<script lang="ts" setup>
  defineOptions({ name: 'IconCollapse', inheritAttrs: false });

  const emit = defineEmits(['change', 'update:activeKey']);

  function handleChange(key: string | string[]) {
    emit('change', key);
    emit('update:activeKey', key);
  }
</script>

<style lang="less">
  .icon-collapsible-collapse {
    // 禁用标题区域的点击事件
    .ant-collapse-header {
      cursor: default !important;
      pointer-events: none !important;
      
      // 禁用标题内所有元素的点击
      * {
        pointer-events: none !important;
      }
    }

    // 只允许图标区域可点击（需要覆盖上面的规则）
    .ant-collapse-expand-icon,
    .ant-collapse-expand-icon *,
    .ant-collapse-arrow,
    .ant-collapse-arrow * {
      pointer-events: auto !important;
      cursor: pointer !important;
    }

    // 确保图标有足够的点击区域
    .ant-collapse-expand-icon {
      padding: 8px;
      margin: -8px;
    }
  }
</style>
