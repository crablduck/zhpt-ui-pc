<template>
  <BasicPopup
    v-bind="$attrs"
    @register="registerPopup"
    :title="popupTitle"
    width="90%"
    destroyOnClose
    :showCancelBtn="true"
    :showOkBtn="true"
    :showBackIcon="true"
    @ok="handleOk">
    <Form ref="formRef" />
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import Form from './Form.vue';

  defineOptions({ name: 'PlanConfigFormPopup' });

  const emit = defineEmits(['register', 'success']);

  const formRef = ref();
  const isEdit = ref(false);

  const popupTitle = computed(() => {
    return isEdit.value ? '编辑考评方案配置' : '新增考评专用科室';
  });

  const [registerPopup, { closePopup }] = usePopupInner((data) => {
    // 接收传入的数据
    const record = data?.record || null;
    const activeTab = data?.activeTab || 'members';
    isEdit.value = !!record;
    console.log('表单弹窗数据:', data, record);

    // 初始化表单，并切换到指定 Tab
    formRef.value?.init(record, activeTab);
  });

  // 确定按钮
  async function handleOk() {
    const success = await formRef.value?.handleSubmit();
    if (success) {
      closePopup();
      emit('success');
    }
  }

  defineExpose({ formRef });
</script>
