<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="回退操作" @ok="handleSubmit" :maskClosable="false">
    <a-form ref="formRef" :model="formData" :label-col="{ span: 5 }" :wrapper-col="{ span: 19 }">
      <a-form-item label="回退原因" name="reason" :rules="[{ required: true, message: '请输入回退原因' }]">
        <a-textarea v-model:value="formData.reason" placeholder="请输入回退原因" :rows="4" :maxlength="500" show-count />
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';
  import type { FormInstance } from 'ant-design-vue';
  import { returnAssessmentAudit, type AuditReturnForm } from '/@/api/hr/assessment';

  defineOptions({ name: 'RollbackModal' });

  const emit = defineEmits(['register', 'success']);

  const formRef = ref<FormInstance>();
  const formData = reactive({
    reason: '',
  });

  let currentRecord: any = null;
  let contextData: any = null;

  const [registerModal, { closeModal }] = useModalInner((data) => {
    // 重置表单
    formData.reason = '';
    formRef.value?.clearValidate();
    // 保存当前记录和上下文数据
    currentRecord = data.record;
    contextData = data;
  });

  async function handleSubmit() {
    try {
      await formRef.value?.validate();

      if (!formData.reason || !formData.reason.trim()) {
        message.warning('请输入回退原因');
        return;
      }

      console.log('回退确认:', {
        record: currentRecord,
        reason: formData.reason,
      });

      // 调用回退接口
      const params: AuditReturnForm = {
        deptPoolId: contextData.deptPoolId,
        assessmentYear: contextData.assessmentYear,
        auditRole: contextData.userInfo?.roleName || '考评组', // 根据实际情况设置
        auditUser: contextData.userInfo?.userId || '',
        auditComment: formData.reason,
        returnType: 'single', // 单个人员回退
        assessmentId: currentRecord.assessmentId,
        targetFlowStatus: 0, // 2-退回到科主任审核,0-退回到个人上报
      };

      await returnAssessmentAudit(params);

      message.success('回退操作已提交');
      closeModal();
      emit('success');
    } catch (error) {
      console.error('表单验证失败:', error);
    }
  }
</script>
