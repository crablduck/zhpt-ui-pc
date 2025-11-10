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
          <a-select-option value="0">永久制</a-select-option>
          <a-select-option value="30">30年</a-select-option>
          <a-select-option value="10">10年</a-select-option>
          <a-select-option value="5">5年</a-select-option>
          <a-select-option value="3">3年</a-select-option>
        </a-select>
      </a-form-item>
    </a-form>
  </BasicModal>

  <!-- 归档目录选择弹窗 -->
  <ArchiveDirectorySelectModal
    :doc-type="docType"
    @register="registerDirectoryModal"
    @select="handleDirectorySelect" />
</template>

<script lang="ts" setup>
  import { reactive, ref, watch } from 'vue';
  import { BasicModal, useModalInner, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';

  interface FormState {
    isArchive: boolean;
    archiveDirectory: string;
    archivePeriod: string;
  }

  const emit = defineEmits(['register', 'confirm']);
  const { createMessage } = useMessage();

  const formState = reactive<FormState>({
    isArchive: true,
    archiveDirectory: '',
    archivePeriod: '',
  });

  const selectedDirectoryId = ref('');
  const selectedDirectoryParentId = ref('');
  type DocType = 'DISPATCH' | 'RECEIVE';

  const props = defineProps<{
    docType?: DocType;
  }>();

  const docType = ref<DocType>(props.docType ?? 'DISPATCH'); // 文档类型：发文/收文

  watch(
    () => props.docType,
    value => {
      if (value) {
        docType.value = value;
      }
    },
  );

  const [registerModal, { closeModal, setModalProps }] = useModalInner((data) => {
    // 重置表单
    formState.isArchive = true;
    formState.archiveDirectory = '';
    formState.archivePeriod = '';
    selectedDirectoryId.value = '';
    selectedDirectoryParentId.value = '';

    // 如果有初始数据，填充表单
    if (data) {
      formState.isArchive = data.isArchive !== undefined ? data.isArchive : true;
      formState.archiveDirectory = data.archiveDirectory || '';
      formState.archivePeriod = data.archivePeriod || '';
      selectedDirectoryId.value = data.archiveDirectoryId || '';
      selectedDirectoryParentId.value = data.archiveDirectoryParentId || '';

      // 根据优先级确定文档类型：data.docType > props.docType > flowKey 推断 > 默认 DISPATCH
      if (data.docType) {
        docType.value = data.docType;
      } else if (props.docType) {
        docType.value = props.docType;
      } else if (data.flowKey) {
        const flowKey = String(data.flowKey);
        if (/receipt|receive/i.test(flowKey)) {
          docType.value = 'RECEIVE';
        } else if (/dispatch|issue|send/i.test(flowKey)) {
          docType.value = 'DISPATCH';
        } else {
          docType.value = 'DISPATCH';
        }
      } else {
        docType.value = 'DISPATCH';
      }
    }
  });

  const [registerDirectoryModal, { openModal: openDirectoryModal }] = useModal();

  function handleSelectDirectory() {
    // 打开归档目录选择弹窗，传递文档类型和当前选择的ID及其父ID
    openDirectoryModal(true, {
      selectedId: selectedDirectoryId.value,
      selectedParentId: selectedDirectoryParentId.value,
      type: docType.value,
    });
  }

  function handleDirectorySelect(data: any) {
    // 选择归档目录后的回调
    formState.archiveDirectory = data.path;
    selectedDirectoryId.value = data.id;
    selectedDirectoryParentId.value = data.parentId || '';
  }

  function handleSubmit() {
    // 验证
    if (formState.isArchive && !formState.archiveDirectory) {
      createMessage.warning('请选择归档目录');
      return;
    }

    if (formState.isArchive && !formState.archivePeriod) {
      createMessage.warning('请选择归档期限');
      return;
    }

    setModalProps({ confirmLoading: true });

    // 触发确认事件
    emit('confirm', {
      isArchive: formState.isArchive,
      archiveDirectory: formState.archiveDirectory,
      archiveDirectoryId: selectedDirectoryId.value,
      archiveDirectoryParentId: selectedDirectoryParentId.value,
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

