<template>
  <BasicPopup
    v-bind="$attrs"
    @register="registerPopup"
    title="考核办理"
    width="95%"
    destroyOnClose
    :showCancelBtn="false"
    :showBackIcon="true">
    <Form ref="formRef" />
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

  defineExpose({ formRef });
</script>
