<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="考核上报"
    width="520px"
    :showOkBtn="true"
    :showCancelBtn="true"
    @ok="handleOk"
    @cancel="handleCancel">
    <a-form :model="formModel" :label-col="{ span: 6 }" :wrapper-col="{ span: 16 }" :colon="false">
      <a-row :gutter="16">
        <a-col :span="24">
          <a-form-item label="年份">
            <a-input v-model:value="formModel.assessmentYear" disabled />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item label="姓 名">
            <a-input v-model:value="formModel.realName" disabled />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item label="考评科室">
            <a-input v-model:value="formModel.deptName" disabled />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item label="人员性质">
            <a-select
              v-model:value="formModel.userPro"
              :options="userProOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
              allow-clear
              placeholder="请选择人员性质" />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item label="人员类别">
            <a-select
              v-model:value="formModel.userType"
              :options="userTypeOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
              allow-clear
              placeholder="请选择人员类别" />
          </a-form-item>
        </a-col>
        <a-col :span="24">
          <a-form-item label="技术职级">
            <a-select
              v-model:value="formModel.titlesLevel"
              :options="titlesLevelOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
              allow-clear
              placeholder="请选择技术职级" />
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { message } from 'ant-design-vue';

  const emit = defineEmits(['register', 'confirm']);

  const originRecord = ref<any>({});

  const formModel = reactive({
    assessmentYear: new Date().getFullYear(),
    realName: '',
    deptName: '',
    userPro: undefined as any,
    userType: undefined as any,
    titlesLevel: undefined as any,
  });

  const userProOptions = ref<any[]>([]);
  const userTypeOptions = ref<any[]>([]);
  // 技术职级字典：JobGradeCode
  const titlesLevelOptions = ref<any[]>([]);

  async function loadDictionaries() {
    try {
      const [userProRes, userTypeRes, titlesLevelRes] = await Promise.all([
        getDictionaryDataSelector('PersonnelType').catch(() => ({ data: [] })),
        getDictionaryDataSelector('PersonnelCategory').catch(() => ({ data: [] })),
        getDictionaryDataSelector('JobGradeCode').catch(() => ({ data: [] })),
      ]);

      const proList = (userProRes as any)?.data?.list || (userProRes as any)?.data || [];
      const typeList = (userTypeRes as any)?.data?.list || (userTypeRes as any)?.data || [];
      const levelList = (titlesLevelRes as any)?.data?.list || (titlesLevelRes as any)?.data || [];

      userProOptions.value = proList;
      userTypeOptions.value = typeList;
      titlesLevelOptions.value = levelList;
    } catch (error) {
      console.error('加载人员字典失败(初始化弹窗):', error);
    }
  }

  const [registerModal, { closeModal }] = useModalInner(async (data?: any) => {
    // 加载字典
    if (!userProOptions.value.length || !userTypeOptions.value.length || !titlesLevelOptions.value.length) {
      await loadDictionaries();
    }

    const record = data?.record || {};
    originRecord.value = { ...record };

    formModel.assessmentYear = new Date().getFullYear();
    formModel.realName = record.realName || record.name || '';
    formModel.deptName = record.deptName || record.department || '';
    formModel.userPro = record.userPro ?? undefined;
    formModel.userType = record.userType ?? undefined;
    formModel.titlesLevel = record.titlesLevel ?? undefined;
  });

  function handleOk() {
    // 必填校验
    if (!formModel.realName) {
      message.warning('姓名不能为空');
      return;
    }
    if (!formModel.deptName) {
      message.warning('考评科室不能为空');
      return;
    }
    if (!formModel.userPro) {
      message.warning('请选择人员性质');
      return;
    }
    if (!formModel.userType) {
      message.warning('请选择人员类别');
      return;
    }
    if (!formModel.titlesLevel) {
      message.warning('请选择技术职级');
      return;
    }

    const result = {
      ...originRecord.value,
      assessmentYear: formModel.assessmentYear,
      userPro: formModel.userPro,
      userType: formModel.userType,
      titlesLevel: formModel.titlesLevel,
    };
    emit('confirm', result);
    closeModal();
  }

  function handleCancel() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  .readonly-text {
    padding: 4px 0;
    min-height: 32px;
    border-bottom: 1px dashed #d9d9d9;
  }
</style>
