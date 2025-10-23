<template>
  <BasicModal @register="registerModal" title="选择发布科室" :width="500" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <KnowledgeOrgTree @select="handleOrgSelect" />
    </div>

    <template #footer>
      <div class="modal-footer">
        <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
        <a-button type="primary" @click="handleConfirm" class="confirm-btn" :disabled="!selectedDept">确定</a-button>
      </div>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import KnowledgeOrgTree from '/@/components/Zhpt/Organize/src/KnowledgeOrgTree.vue';

  const emit = defineEmits<{
    select: [dept: any];
  }>();

  const [registerModal, { openModal, closeModal }] = useModal();

  // 选中的科室
  const selectedDept = ref<any>(null);

  // 打开弹窗
  function open() {
    selectedDept.value = null;
    openModal(true);
  }

  // 处理科室选择
  function handleOrgSelect(selectedKeys: string[], node: any) {
    if (selectedKeys.length > 0 && node) {
      selectedDept.value = node;
    }
  }

  // 确认选择
  function handleConfirm() {
    if (selectedDept.value) {
      emit('select', selectedDept.value);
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
