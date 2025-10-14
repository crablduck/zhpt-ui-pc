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
  import { reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { ZhptDatePicker } from '/@/components/Zhpt';
  import { useMessage } from '/@/hooks/web/useMessage';

  defineOptions({ name: 'AnnouncementFloatingModal' });

  const emit = defineEmits(['success', 'register']);
  const { createMessage } = useMessage();

  interface FormState {
    id: string;
    title: string;
    floatingDeadline: string;
    currentFloatingTitle: string;
  }

  const formState = reactive<FormState>({
    id: '',
    title: 'XXX',
    floatingDeadline: '',
    currentFloatingTitle: '',
  });

  const [registerModal, { closeModal }] = useModalInner((data) => {
    formState.id = data.id || '';
    formState.title = data.title || 'XXX';
    formState.floatingDeadline = data.floatingDeadline || '';
    // 模拟当前漂浮公告数据
    formState.currentFloatingTitle = '院办关于收发室取件相关事宜的通知';
  });

  async function handleSubmit() {
    if (!formState.floatingDeadline) {
      createMessage.warning('请选择漂浮公告有效期');
      return;
    }

    // 这里调用设为漂浮公告API
    // await setFloatingAnnouncementApi({
    //   id: formState.id,
    //   floatingDeadline: formState.floatingDeadline
    // });

    createMessage.success('设为漂浮公告成功');
    closeModal();
    emit('success');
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