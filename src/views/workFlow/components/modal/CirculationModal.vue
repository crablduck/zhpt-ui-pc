<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="传阅"
    :width="600"
    @ok="handleSubmit"
    @cancel="handleCancel">
    <a-form :model="formState" :label-col="{ style: { width: '120px' } }">
      <a-form-item label="传阅人员" name="users" required>
        <ZhptUsersSelect
          v-model:value="formState.userList"
          :multiple="true"
          buttonType="input"
          placeholder="请选择传阅人员"
          modalTitle="选择传阅人员"
          @change="handleUserChange" />
      </a-form-item>

      <a-form-item label="是否需要反馈" name="needFeedback">
        <a-radio-group v-model:value="formState.needFeedback">
          <a-radio :value="true">是</a-radio>
          <a-radio :value="false">否</a-radio>
        </a-radio-group>
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { ZhptUsersSelect } from '/@/components/Zhpt';
  import { useMessage } from '/@/hooks/web/useMessage';

  const { createMessage } = useMessage();

  interface FormState {
    userList: any[];
    needFeedback: boolean;
  }

  const emit = defineEmits(['register', 'confirm']);

  const formState = reactive<FormState>({
    userList: [],
    needFeedback: false,
  });

  const [registerModal, { closeModal, setModalProps }] = useModalInner((data) => {
    // 重置表单
    formState.userList = [];
    formState.needFeedback = false;

    // 如果有初始数据，填充表单
    if (data) {
      formState.userList = data.userList || [];
      formState.needFeedback = data.needFeedback || false;
    }
  });

  function handleUserChange() {
    // 用户选择变化时的回调
    // 可以在这里添加额外的逻辑
  }

  function handleSubmit() {
    // 验证
    if (formState.userList.length === 0) {
      createMessage.warning('请选择传阅人员');
      return;
    }

    setModalProps({ confirmLoading: true });

    // 触发确认事件
    emit('confirm', {
      userList: formState.userList,
      userIds: formState.userList.map(u => u.id || u.userId).filter(Boolean),
      needFeedback: formState.needFeedback,
    });
  }

  function handleCancel() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  :deep(.ant-form-item) {
    margin-bottom: 16px;
  }
</style>

