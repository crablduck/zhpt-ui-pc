<template>
  <div class="ai-avatar" :class="sizeClass">
    <img 
      src="/@/assets/AI-icons/logo.png" 
      class="avatar-image" 
      alt="AI助理" />
  </div>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';

  interface Props {
    size?: 'small' | 'large';
  }

  const props = withDefaults(defineProps<Props>(), {
    size: 'small',
  });

  const sizeClass = computed(() => `size-${props.size}`);
</script>

<style lang="less" scoped>
  .ai-avatar {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    
    &.size-small {
      width: 60px;
      height: 60px;
      
      .avatar-image {
        width: 60px;
        height: 60px;
      }
    }
    
    &.size-large {
      width: 146px;
      height: 156px;
      
      .avatar-image {
        width: 146px;
        height: 156px;
      }
    }
    
    .avatar-image {
      object-fit: contain;
      display: block;
    }
  }
</style>

