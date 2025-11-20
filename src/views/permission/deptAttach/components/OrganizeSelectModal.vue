<template>
  <BasicModal @register="registerModal" title="选择科室" :width="500" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <KnowledgeOrgTree @select="handleOrgSelect" />
    </div>

    <template #footer>
      <div class="modal-footer">
        <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
        <a-button type="primary" @click="handleConfirm" class="confirm-btn" :disabled="!selectedOrganize">确定</a-button>
      </div>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import KnowledgeOrgTree from '/@/components/Zhpt/Organize/src/KnowledgeOrgTree.vue';

  const emit = defineEmits<{
    select: [organize: any];
  }>();

  const [registerModal, { openModal, closeModal }] = useModal();

  // 选中的组织
  const selectedOrganize = ref<any>(null);

  // 打开弹窗
  function open() {
    selectedOrganize.value = null;
    openModal(true);
  }

  // 处理组织选择
  function handleOrgSelect(selectedKeys: string[], node: any) {
    if (selectedKeys.length > 0 && node) {
      selectedOrganize.value = node;
    }
  }

  // 确认选择
  function handleConfirm() {
    if (selectedOrganize.value) {
      emit('select', selectedOrganize.value);
      closeModal();
    }
  }

  // 取消
  function handleCancel() {
    closeModal();
  }

  // 暴露方法
  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .modal-content {
    padding: 20px;
    height: 400px;
    overflow: auto;
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 24px;
    border-top: 1px solid #f0f0f0;

    .cancel-btn {
      background: #fff;
      border-color: #d9d9d9;
      color: #666;
    }

    .confirm-btn {
      background: #1890ff;
      border-color: #1890ff;
      color: #fff;
    }
  }
</style>
