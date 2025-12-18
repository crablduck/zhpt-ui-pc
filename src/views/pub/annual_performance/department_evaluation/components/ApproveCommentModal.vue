<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="审批意见"
    @ok="handleOk"
    :maskClosable="false">
    <a-form :model="formData" layout="vertical">
      <a-form-item
        label="审批意见"
        :validateStatus="errorMessage ? 'error' : ''"
        :help="errorMessage || ''">
        <a-textarea
          v-model:value="formData.comment"
          :rows="4"
          placeholder="请输入审批意见"
          :maxlength="500"
          show-count />
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';

  defineOptions({ name: 'ApproveCommentModal' });

  const emit = defineEmits<{
    (e: 'register', ...args: any[]): void;
    (e: 'success', comment: string): void;
  }>();

  const formData = reactive({
    comment: '',
  });

  const errorMessage = ref('');

  const [registerModal, { closeModal }] = useModalInner(() => {
    // 每次打开时重置
    formData.comment = '';
    errorMessage.value = '';
  });

  function handleOk() {
    const value = (formData.comment || '').trim();
    if (!value) {
      errorMessage.value = '请输入审批意见';
      return;
    }
    errorMessage.value = '';
    emit('success', value);
    closeModal();
  }
</script>


