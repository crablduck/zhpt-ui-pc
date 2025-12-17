<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="不考评人员设置" @ok="handleSubmit" :maskClosable="false">
    <a-form ref="formRef" :model="formData" :label-col="{ span: 5 }" :wrapper-col="{ span: 19 }">
      <a-form-item label="年份" name="assessmentYear">
        <a-input v-model:value="formData.assessmentYear" disabled />
      </a-form-item>
      <a-form-item label="姓名" name="realName">
        <a-input v-model:value="formData.realName" disabled />
      </a-form-item>
      <a-form-item label="不考评类型" name="notJoinType" :rules="[{ required: true, message: '请选择不考评类型' }]">
        <a-select
          v-model:value="formData.notJoinType"
          placeholder="请选择不考评类型"
          :options="notJoinTypeOptions"
          :field-names="{ label: 'label', value: 'value' }" />
      </a-form-item>
      <a-form-item label="原因" name="notJoinReason">
        <a-textarea v-model:value="formData.notJoinReason" placeholder="请输入原因" :rows="4" :maxlength="500" show-count />
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive, onMounted } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';
  import type { FormInstance } from 'ant-design-vue';
  import { excludeUser, type ExcludeUserForm } from '/@/api/hr/assessment';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';

  defineOptions({ name: 'ExcludeUserModal' });

  const emit = defineEmits(['register', 'success']);

  const formRef = ref<FormInstance>();
  const formData = reactive({
    assessmentYear: '',
    realName: '',
    notJoinType: '',
    notJoinReason: '',
  });

  const notJoinTypeOptions = ref<any[]>([]);

  let contextData: any = null;

  // 加载不考评类型字典
  async function loadNotJoinTypeDict() {
    try {
      const res = await getDictionaryDataSelector('NotJoinType');
      notJoinTypeOptions.value =
        res.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];
    } catch (error) {
      console.error('加载不考评类型字典失败:', error);
      notJoinTypeOptions.value = [];
    }
  }

  const [registerModal, { closeModal }] = useModalInner(data => {
    // 重置表单
    formData.assessmentYear = '';
    formData.realName = '';
    formData.notJoinType = '';
    formData.notJoinReason = '';
    formRef.value?.clearValidate();
    // 保存上下文数据
    contextData = data;
    // 设置表单数据
    if (data) {
      formData.assessmentYear = String(data.assessmentYear || '');
      formData.realName = data.realName || '';
    }
  });

  async function handleSubmit() {
    try {
      await formRef.value?.validate();

      if (!formData.notJoinType) {
        message.warning('请选择不考评类型');
        return;
      }

      // 调用接口
      const params: ExcludeUserForm = {
        assessmentYear: contextData.assessmentYear,
        realName: contextData.realName,
        userId: contextData.userId || '',
        notJoinType: formData.notJoinType,
        notJoinReason: formData.notJoinReason || '',
        assessmentId: contextData.assessmentId,
        deptPoolId: contextData.deptPoolId,
      };

      await excludeUser(params);

      message.success('设置成功');
      closeModal();
      emit('success');
    } catch (error) {
      console.error('表单验证失败:', error);
    }
  }

  onMounted(() => {
    loadNotJoinTypeDict();
  });
</script>
