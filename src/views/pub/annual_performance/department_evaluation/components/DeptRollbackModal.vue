<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="回退操作" @ok="handleSubmit" :maskClosable="false">
    <a-form ref="formRef" :model="formData" :label-col="{ span: 5 }" :wrapper-col="{ span: 19 }">
      <a-form-item label="回退意见" name="comment" :rules="[{ required: true, message: '请输入回退意见' }]">
        <a-textarea v-model:value="formData.comment" placeholder="请输入回退意见" :rows="4" :maxlength="500" show-count />
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';
  import type { FormInstance } from 'ant-design-vue';
  import { returnAssessmentAuditDept, type AuditReturnDeptForm } from '/@/api/hr/assessment';

  defineOptions({ name: 'DeptRollbackModal' });

  const emit = defineEmits(['register', 'success']);

  const formRef = ref<FormInstance>();
  const formData = reactive({
    comment: '',
  });

  let contextData: any = null;

  const [registerModal, { closeModal }] = useModalInner((data) => {
    // 重置表单
    formData.comment = '';
    formRef.value?.clearValidate();
    // 保存上下文数据
    contextData = data;
  });

  async function handleSubmit() {
    try {
      await formRef.value?.validate();

      if (!formData.comment || !formData.comment.trim()) {
        message.warning('请输入回退意见');
        return;
      }

      // 调用部门回退接口
      const params: AuditReturnDeptForm = {
        deptPoolId: contextData.deptPoolId,
        assessmentYear: contextData.assessmentYear,
        auditRole: contextData.auditRole,
        auditUser: contextData.auditUser,
        auditComment: formData.comment.trim(),
      };

      await returnAssessmentAuditDept(params);

      message.success('回退操作已提交');
      closeModal();
      emit('success');
    } catch (error) {
      console.error('表单验证失败:', error);
    }
  }
</script>

