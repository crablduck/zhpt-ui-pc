<template>
  <a-collapse-panel v-bind="$attrs">
    <slot></slot>
    <template v-for="(_, name) in $slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData || {}"></slot>
    </template>
  </a-collapse-panel>
</template>

<script lang="ts" setup>
  defineOptions({ name: 'IconCollapsePanel', inheritAttrs: true });
</script>
