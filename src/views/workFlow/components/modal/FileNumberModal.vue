<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="文件编号"
    :width="500"
    @ok="handleSubmit"
    @cancel="handleCancel">
    <a-form :model="formState" :label-col="{ style: { width: '100px' } }">
      <a-form-item label="文件字" name="docType">
        <a-select v-model:value="formState.docType" placeholder="请选择文件字">
          <a-select-option value="党办发">党办发</a-select-option>
          <a-select-option value="党委发">党委发</a-select-option>
          <a-select-option value="行政发">行政发</a-select-option>
          <a-select-option value="办公室">办公室</a-select-option>
        </a-select>
      </a-form-item>

      <a-form-item label="年份" name="year">
        <a-input v-model:value="formState.year" placeholder="请输入年份" />
      </a-form-item>

      <a-form-item label="序号" name="serialNumber">
        <a-input v-model:value="formState.serialNumber" placeholder="请输入序号" />
      </a-form-item>

      <a-form-item label="文号" name="docNumber">
        <a-input v-model:value="formState.docNumber" placeholder="请输入文号" />
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';

  interface FormState {
    docType: string;
    year: string;
    serialNumber: string;
    docNumber: string;
  }

  const emit = defineEmits(['register', 'confirm']);

  const formState = reactive<FormState>({
    docType: '',
    year: '',
    serialNumber: '',
    docNumber: '',
  });

  const [registerModal, { closeModal, setModalProps }] = useModalInner((data) => {
    // 重置表单
    formState.docType = '';
    formState.year = '';
    formState.serialNumber = '';
    formState.docNumber = '';

    // 如果有初始数据，填充表单
    if (data) {
      formState.docType = data.docType || '';
      formState.year = data.year || '';
      formState.serialNumber = data.serialNumber || '';
      formState.docNumber = data.docNumber || '';
    }
  });

  function handleSubmit() {
    // 简单验证
    if (!formState.docType) {
      return;
    }

    setModalProps({ confirmLoading: true });

    // 触发确认事件
    emit('confirm', { ...formState });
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

