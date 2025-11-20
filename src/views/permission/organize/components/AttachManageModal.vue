<template>
  <BasicModal @register="registerModal" title="附件管理" :width="1400" :showOkBtn="false" :showCancelBtn="false">
    <div class="attach-manage-content">
      <DeptAttachContent :organize-id="organizeId" :organize-name="organizeName" />
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import DeptAttachContent from '/@/views/permission/deptAttach/components/DeptAttachContent.vue';

  const [registerModal, { openModal }] = useModal();

  const organizeId = ref('');
  const organizeName = ref('');

  function open(id: string, name: string) {
    organizeId.value = id;
    organizeName.value = name;
    openModal(true);
  }

  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .attach-manage-content {
    height: calc(100vh - 200px);
    overflow: hidden;
  }
</style>
