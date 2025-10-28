<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="归档"
    :width="600"
    @ok="handleSubmit"
    @cancel="handleCancel">
    <a-form :model="formState" :label-col="{ style: { width: '120px' } }">
      <a-form-item label="是否归档" name="isArchive">
        <a-radio-group v-model:value="formState.isArchive">
          <a-radio :value="true">是</a-radio>
          <a-radio :value="false">否</a-radio>
        </a-radio-group>
      </a-form-item>

      <a-form-item label="归档目录" name="archiveDirectory">
        <a-input
          v-model:value="formState.archiveDirectory"
          placeholder="请选择归档目录"
          readonly
          @click="handleSelectDirectory">
          <template #suffix>
            <span class="select-icon">...</span>
          </template>
        </a-input>
      </a-form-item>

      <a-form-item label="归档期限" name="archivePeriod">
        <a-select v-model:value="formState.archivePeriod" placeholder="请选择归档期限">
          <a-select-option value="permanent">永久制</a-select-option>
          <a-select-option value="30years">30年</a-select-option>
          <a-select-option value="10years">10年</a-select-option>
          <a-select-option value="5years">5年</a-select-option>
          <a-select-option value="3years">3年</a-select-option>
        </a-select>
      </a-form-item>
    </a-form>

    <!-- 归档目录选择弹窗（暂时未实现，可以后续集成） -->
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';

  interface FormState {
    isArchive: boolean;
    archiveDirectory: string;
    archivePeriod: string;
  }

  const emit = defineEmits(['register', 'confirm']);

  const formState = reactive<FormState>({
    isArchive: true,
    archiveDirectory: '',
    archivePeriod: '',
  });

  const [registerModal, { closeModal, setModalProps }] = useModalInner((data) => {
    // 重置表单
    formState.isArchive = true;
    formState.archiveDirectory = '';
    formState.archivePeriod = '';

    // 如果有初始数据，填充表单
    if (data) {
      formState.isArchive = data.isArchive !== undefined ? data.isArchive : true;
      formState.archiveDirectory = data.archiveDirectory || '';
      formState.archivePeriod = data.archivePeriod || '';
    }
  });

  function handleSelectDirectory() {
    // TODO: 打开归档目录选择弹窗
    // 暂时使用简单的示例数据
    message.info('归档目录选择功能待集成');
    // 示例：设置一个默认值
    // formState.archiveDirectory = '公文归档 > 发文 > 10月份发文';
  }

  function handleSubmit() {
    // 验证
    if (formState.isArchive && !formState.archiveDirectory) {
      message.warning('请选择归档目录');
      return;
    }

    if (formState.isArchive && !formState.archivePeriod) {
      message.warning('请选择归档期限');
      return;
    }

    setModalProps({ confirmLoading: true });

    // 触发确认事件
    emit('confirm', {
      isArchive: formState.isArchive,
      archiveDirectory: formState.archiveDirectory,
      archivePeriod: formState.archivePeriod,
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

  :deep(.ant-input) {
    cursor: pointer;
  }

  .select-icon {
    color: rgba(0, 0, 0, 0.45);
    cursor: pointer;
    user-select: none;
  }
</style>

