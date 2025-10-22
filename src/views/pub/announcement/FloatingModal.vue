<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="设为漂浮公告"
    :width="600"
    @ok="handleSubmit"
  >
    <a-form :label-col="{ style: { width: '120px' } }">
      <div class="confirm-text">
        确定将{{ formState.title }}设为漂浮公告?
      </div>
      
      <a-form-item label="漂浮公告有效期：">
        <ZhptDatePicker
          v-model:value="formState.floatingDeadline"
          format="YYYY/MM/DD H:mm:ss"
          placeholder="请选择有效期"
          style="width: 100%;"
        />
      </a-form-item>
      
      <a-form-item label="当前漂浮公告：">
        <a-input v-model:value="formState.currentFloatingTitle" disabled />
      </a-form-item>
      
      <div class="warning-text">
        注：漂浮公告用于在信息门户中展示，仅支持设置一条
      </div>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, onMounted } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { ZhptDatePicker } from '/@/components/Zhpt';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getCurrentFloatingAnnouncementApi, setFloatingAnnouncementApi } from '../../../api/pub/announcement/announcement';

  defineOptions({ name: 'AnnouncementFloatingModal' });

  const emit = defineEmits(['success', 'register']);
  const { createMessage } = useMessage();

  interface FormState {
    id: string;
    title: string;
    floatingDeadline: string;
    currentFloatingTitle: string;
    currentFloatingId: string;
  }

  const formState = reactive<FormState>({
    id: '',
    title: 'XXX',
    floatingDeadline: '',
    currentFloatingTitle: '',
    currentFloatingId: '',
  });

  const [registerModal, { closeModal }] = useModalInner(async (data) => {
    formState.id = data.id || '';
    formState.title = data.title || 'XXX';
    formState.floatingDeadline = data.floatingDeadline || '';
    
    // 获取当前漂浮公告
    try {
      const res = await getCurrentFloatingAnnouncementApi(formState.id);
      if (res.data && res.data.subject) {
        formState.currentFloatingTitle = res.data.subject;
        formState.currentFloatingId = res.data.id || '';
        formState.floatingDeadline = res.data.floatExpireDate || '';
      } else {
        formState.currentFloatingTitle = '暂无漂浮公告';
        formState.currentFloatingId = '';
        formState.floatingDeadline = '';
      }
    } catch (error) {
      console.error('获取当前漂浮公告失败:', error);
      formState.currentFloatingTitle = '获取失败';
      formState.currentFloatingId = '';
      formState.floatingDeadline = '';
    }
  });

  async function handleSubmit() {
    if (!formState.floatingDeadline) {
      createMessage.warning('请选择漂浮公告有效期');
      return;
    }

    try {
      // 确保floatExpireDate是Date类型
      const expireDate = new Date(formState.floatingDeadline);
      
      // 调用设置漂浮公告API
      const res = await setFloatingAnnouncementApi(formState.id, {
        isFloat: 1,
        floatExpireDate: formState.floatingDeadline
      });
      
      createMessage.success(res.msg || '设置漂浮公告成功');
      closeModal();
      emit('success');
    } catch (error) {
      createMessage.error('设置漂浮公告失败');
    }
  }
</script>

<style scoped>
  .confirm-text {
    font-size: 16px;
    margin-bottom: 20px;
    text-align: center;
  }
  
  .warning-text {
    color: #ff4d4f;
    margin-top: 16px;
    padding: 8px 12px;
    border-radius: 2px;
  }
</style>