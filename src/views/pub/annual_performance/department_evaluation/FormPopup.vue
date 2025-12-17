<template>
  <BasicPopup
    v-bind="$attrs"
    @register="registerPopup"
    title="考核办理"
    width="95%"
    destroyOnClose
    :showCancelBtn="false"
    :showBackIcon="true">
    <Form ref="formRef" @success="handleSuccess" @cancel="handleCancel" />
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import Form from './Form.vue';

  defineOptions({ name: 'DepartmentEvaluationFormPopup' });

  const emit = defineEmits(['register', 'success']);

  const formRef = ref();

  const [registerPopup, { closePopup }] = usePopupInner((data) => {
    // 接收传入的数据
    const record = data?.record || null;
    console.log('办理弹窗数据:', data, record);

    // 根据record初始化Form组件
    if (formRef.value && record) {
      formRef.value.init(record);
    }
  });

  // 处理提交成功
  function handleSuccess() {
    console.log('提交成功，关闭弹窗并刷新列表');
    closePopup();
    emit('success');
  }

  // 处理取消
  function handleCancel() {
    console.log('取消操作，关闭弹窗');
    closePopup();
  }

  defineExpose({ formRef });
</script>
