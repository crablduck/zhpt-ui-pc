<template>
  <div :class="prefixCls">
    <div class="login-container">
      <!-- 左侧背景图片区域 -->
      <div class="login-left">
        <!-- 左侧完全由背景图片填充 -->
      </div>
      
      <!-- 右侧登录表单区域 -->
      <div class="login-right">
        <div class="login-form-container">
          <!-- 亿同科技Logo和标题 -->
          <div class="login-header">
            <div class="company-logo">
              <img src="../../../assets/images/zhpt-logo.png" alt="亿同科技" class="logo-img" />
            </div>
            <h2 class="login-title">账户登录</h2>
          </div>
          
          <!-- 登录表单 -->
          <LoginForm />
        </div>
      </div>
    </div>
  </div>
</template>
<script lang="ts" setup>
  import { computed } from 'vue';
  import { AppDarkModeToggle } from '/@/components/Application';
  import LoginFormTitle from './LoginFormTitle.vue';
  import LoginForm from './LoginForm.vue';
  import { useDesign } from '/@/hooks/web/useDesign';
  import { useAppStore } from '/@/store/modules/app';

  defineProps({
    sessionTimeout: {
      type: Boolean,
    },
  });

  const { prefixCls } = useDesign('login-container');
  const appStore = useAppStore();

  const getSysConfig = computed(() => appStore.getSysConfigInfo);
</script>
<style lang="less">
  @import url('./index.less');
</style>
