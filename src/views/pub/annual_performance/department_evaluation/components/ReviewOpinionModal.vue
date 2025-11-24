<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="审核意见" width="80%">
    <div class="review-opinion-wrapper">
      <RecordSummary :id="flowId" :summaryType="summaryType" ref="recordSummaryRef" />
    </div>
    <template #footer>
      <a-button @click="handleClose">关闭</a-button>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, nextTick } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import RecordSummary from '/@/views/workFlow/components/RecordSummary.vue';

  defineOptions({ name: 'ReviewOpinionModal' });

  const emit = defineEmits(['register']);

  const flowId = ref('');
  const summaryType = ref(0);
  const recordSummaryRef = ref();

  const [registerModal, { closeModal }] = useModalInner((data) => {
    // 接收传入的数据
    const record = data?.record || null;
    console.log('审核意见弹窗数据:', data);

    // TODO: 根据实际业务逻辑获取流程ID
    // 这里假设record中有flowId字段，实际可能需要通过接口获取
    flowId.value = record?.flowId || record?.id || '';
    summaryType.value = data?.summaryType || 0;

    // 初始化审批汇总数据
    nextTick(() => {
      recordSummaryRef.value?.init();
    });
  });

  function handleClose() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  .review-opinion-wrapper {
    min-height: 400px;
    max-height: 600px;
    overflow: auto;

    // 调整审批汇总组件在弹窗中的样式
    :deep(.record-summary-container) {
      height: auto;
      min-height: 400px;

      .record-summary-list {
        padding: 20px 40px 0;
      }
    }
  }
</style>
