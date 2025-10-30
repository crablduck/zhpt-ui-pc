<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="传阅反馈"
    :width="600"
    @ok="handleSubmit">
    <div class="feedback-modal">
      <a-form :model="formState" :label-col="{ style: { width: '100px' } }">
        <a-form-item label="流程标题">
          <div class="form-text">{{ formState.flowTitle }}</div>
        </a-form-item>
        
        <a-form-item label="传阅意见">
          <div class="form-text">{{ formState.circulationOpinion }}</div>
        </a-form-item>
        
        <a-form-item label="反馈意见" required>
          <a-textarea
            v-model:value="formState.feedbackOpinion"
            :rows="6"
            placeholder="请输入反馈意见"
            :maxlength="500"
            show-count />
        </a-form-item>
      </a-form>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';

  defineOptions({ name: 'FeedbackModal' });

  const emit = defineEmits(['register', 'confirm']);
  const { createMessage } = useMessage();

  const formState = reactive({
    circulationId: '',
    flowTitle: '',
    circulationOpinion: '',
    feedbackOpinion: '',
  });

  const [registerModal, { closeModal }] = useModalInner((data) => {
    // 重置表单
    formState.circulationId = data?.circulationId || '';
    formState.flowTitle = data?.flowTitle || '';
    formState.circulationOpinion = data?.circulationOpinion || '';
    formState.feedbackOpinion = '';
  });

  // 提交
  function handleSubmit() {
    if (!formState.feedbackOpinion.trim()) {
      createMessage.warning('请输入反馈意见');
      return;
    }

    emit('confirm', {
      circulationId: formState.circulationId,
      feedbackOpinion: formState.feedbackOpinion,
    });
    
    closeModal();
  }
</script>

<style lang="less" scoped>
  .feedback-modal {
    padding: 16px 0;
    
    .form-text {
      color: rgba(0, 0, 0, 0.85);
      line-height: 1.5715;
    }
  }
</style>

