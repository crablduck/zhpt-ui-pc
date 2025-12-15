<template>
  <div class="approval-panel" v-if="isVisible">
    <!-- 审批意见输入区域（仅在需要时显示） -->
    <div class="approval-panel__form" v-if="shouldShowOpinionForm">
      <div class="approval-panel__opinion">
        <div class="opinion-header">
          <span class="opinion-label">审批意见：</span>
          <!-- <a-button size="small" @click="handleSaveOpinion">临时保存意见</a-button> -->
        </div>
        <a-textarea v-model:value="formData.handleOpinion" placeholder="请输入审批意见" :rows="2" class="opinion-textarea" />
      </div>
      <div class="approval-panel__quick-words">
        <span class="quick-words-label">常用意见：</span>
        <a-button v-for="word in quickWords" :key="word" size="small" @click="insertQuickWord(word)">
          {{ word }}
        </a-button>
        <CommonWordsPopover ref="commonWordsPopoverRef" @confirm="insertQuickWord" />
      </div>
    </div>

    <!-- 底部按钮区域 -->
    <div class="approval-panel__actions">
      <a-button @click="handleCancel" :disabled="isLoading">取消</a-button>
      <a-button class="ant-btn-warning" @click="handleReject" :loading="rejectLoading" :disabled="isLoading" v-if="shouldShowRejectBtn">
        {{ rejectBtnText }}
      </a-button>
      <a-button type="primary" @click="handleApprove" :loading="approveLoading" :disabled="isLoading" v-if="shouldShowApproveBtn">
        {{ approveBtnText }}
      </a-button>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { reactive, ref, computed } from 'vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import CommonWordsPopover from '/@/views/workFlow/components/modal/CommonWordsPopover.vue';

  interface Props {
    visible?: boolean;
    loading?: boolean;
    showOpinionForm?: boolean;
    showRejectBtn?: boolean;
    showApproveBtn?: boolean;
    properties?: {
      hasOpinion?: boolean;
      hasSign?: boolean;
      rejectBtnText?: string;
      auditBtnText?: string;
    };
  }

  const props = withDefaults(defineProps<Props>(), {
    visible: false,
    loading: false,
    showOpinionForm: true,
    showRejectBtn: true,
    showApproveBtn: true,
    properties: () => ({}),
  });

  const emit = defineEmits<{
    (e: 'cancel'): void;
    (e: 'reject', data: any): void;
    (e: 'approve', data: any): void;
    (e: 'saveOpinion', opinion: string): void;
  }>();

  const { createMessage } = useMessage();

  const commonWordsPopoverRef = ref();
  const approveLoading = ref(false);
  const rejectLoading = ref(false);

  const formData = reactive({
    handleOpinion: '',
    fileList: [] as any[],
  });

  // 快捷常用意见（固定的几个）
  const quickWords = ['已审核', '同意', '已安排办理', '已阅'];

  // 计算属性 - 使用不同的名称避免与 props 冲突
  const isVisible = computed(() => props.visible);
  const isLoading = computed(() => props.loading);
  const shouldShowOpinionForm = computed(() => props.showOpinionForm);
  const shouldShowRejectBtn = computed(() => props.showRejectBtn);
  const shouldShowApproveBtn = computed(() => props.showApproveBtn);
  const rejectBtnText = computed(() => props.properties?.rejectBtnText || '退回');
  const approveBtnText = computed(() => props.properties?.auditBtnText || '通过');

  // 插入常用意见到输入框
  function insertQuickWord(word: string) {
    formData.handleOpinion = word;
  }

  // 临时保存意见
  function handleSaveOpinion() {
    emit('saveOpinion', formData.handleOpinion);
    createMessage.success('意见已临时保存');
  }

  // 取消
  function handleCancel() {
    commonWordsPopoverRef.value?.closePopover();
    emit('cancel');
  }

  // 退回
  function handleReject() {
    commonWordsPopoverRef.value?.closePopover();
    emit('reject', { ...formData });
  }

  // 通过
  function handleApprove() {
    commonWordsPopoverRef.value?.closePopover();
    emit('approve', { ...formData });
  }

  // 重置表单
  function resetForm() {
    formData.handleOpinion = '';
    formData.fileList = [];
  }

  // 获取表单数据
  function getFormData() {
    return { ...formData };
  }

  // 设置表单数据
  function setFormData(data: Partial<typeof formData>) {
    Object.assign(formData, data);
  }

  defineExpose({
    resetForm,
    getFormData,
    setFormData,
    formData,
  });
</script>

<style lang="less" scoped>
  .approval-panel {
    border-top: 1px solid #e8e8e8;
    background: #fafafa;
    padding: 12px 20px;
    flex-shrink: 0;

    &__form {
      margin-bottom: 12px;
    }

    &__opinion {
      margin-bottom: 8px;

      .opinion-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: 6px;

        .opinion-label {
          font-weight: 500;
          color: #333;
        }
      }

      .opinion-textarea {
        width: 100%;
      }
    }

    &__quick-words {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;

      .quick-words-label {
        color: #666;
        flex-shrink: 0;
      }

      .ant-btn {
        border-radius: 4px;
      }
    }

    &__actions {
      display: flex;
      justify-content: center;
      gap: 16px;

      .ant-btn {
        min-width: 80px;
        height: 36px;
        font-size: 14px;
      }

      .ant-btn-warning {
        background: #faad14;
        border-color: #faad14;
        color: #fff;

        &:hover {
          background: #ffc53d;
          border-color: #ffc53d;
        }

        &:active {
          background: #d48806;
          border-color: #d48806;
        }

        &[disabled] {
          background: #f5f5f5;
          border-color: #d9d9d9;
          color: rgba(0, 0, 0, 0.25);
        }
      }
    }
  }
</style>
