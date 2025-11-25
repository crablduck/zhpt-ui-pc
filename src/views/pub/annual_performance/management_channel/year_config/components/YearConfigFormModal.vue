<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    :title="modalTitle"
    width="700px"
    @ok="handleSubmit">
    <a-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      :label-col="{ span: 6 }"
      :wrapper-col="{ span: 16 }">
      <a-form-item label="可上报年度" name="year">
        <a-select
          v-model:value="formData.year"
          :disabled="isDetail"
          style="width: 100%"
          placeholder="请选择年度"
          :options="yearOptions"
          :field-names="{ label: 'fullName', value: 'id' }">
        </a-select>
      </a-form-item>

      <a-form-item label="个人上报起止时间" name="reportDeadlineRange">
        <a-space>
          <DatePicker
            v-model:value="formData.reportStartTime"
            :disabled="isDetail"
            format="YYYY/MM/DD"
            placeholder="开始时间" />
          <span>至</span>
          <DatePicker
            v-model:value="formData.reportEndTime"
            :disabled="isDetail"
            format="YYYY/MM/DD"
            placeholder="结束时间" />
        </a-space>
      </a-form-item>

      <a-form-item label="人事科审核时间" name="auditTime">
        <DatePicker
          v-model:value="formData.auditTime"
          :disabled="isDetail"
          format="YYYY/MM/DD"
          style="width: 100%"
          placeholder="请选择审核时间" />
      </a-form-item>

      <a-form-item label="状态" name="status">
        <a-radio-group v-model:value="formData.status" :disabled="isDetail">
          <a-radio value="启用">启用</a-radio>
          <a-radio value="禁用">禁用</a-radio>
        </a-radio-group>
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message, DatePicker } from 'ant-design-vue';
  import dayjs, { Dayjs } from 'dayjs';

  defineOptions({ name: 'YearConfigFormModal' });

  const emit = defineEmits(['register', 'success']);

  const formRef = ref();
  const isEdit = ref(false);
  const isDetail = ref(false);

  const modalTitle = computed(() => {
    if (isDetail.value) return '年度设置详情';
    return isEdit.value ? '编辑年度设置' : '新增年度设置';
  });

  // 年度选项（当前年+未来10年）
  const currentYear = new Date().getFullYear();
  const yearOptions = Array.from({ length: 11 }, (_, i) => ({
    fullName: String(currentYear + i),
    id: currentYear + i,
  }));

  const formData = reactive<{
    id: string;
    year: number | undefined;
    status: string;
    reportStartTime: Dayjs | null;
    reportEndTime: Dayjs | null;
    auditTime: Dayjs | null;
  }>({
    id: '',
    year: undefined,
    status: '启用',
    reportStartTime: null,
    reportEndTime: null,
    auditTime: null,
  });

  const formRules = {
    year: [{ required: true, message: '请输入年度', trigger: 'blur' }],
    status: [{ required: true, message: '请选择状态', trigger: 'change' }],
    reportDeadlineRange: [{ required: true, message: '请选择个人上报截止时间', trigger: 'change' }],
    auditTime: [{ required: true, message: '请选择人事科审核时间', trigger: 'change' }],
  };

  const [registerModal, { closeModal }] = useModalInner((data) => {
    console.log('表单弹窗数据:', data);
    isEdit.value = !!data.record;
    isDetail.value = !!data.isDetail;

    // 重置表单
    formRef.value?.resetFields();

    if (data.record) {
      // 编辑/详情模式
      const record = data.record;
      formData.id = record.id;
      formData.year = record.year;
      formData.status = record.status;

      // 解析日期范围字符串
      if (record.reportDeadline) {
        const dates = record.reportDeadline.split(' 至 ');
        if (dates.length === 2) {
          formData.reportStartTime = dayjs(dates[0]);
          formData.reportEndTime = dayjs(dates[1]);
        }
      }

      // 解析审核时间
      if (record.auditTime) {
        formData.auditTime = dayjs(record.auditTime);
      }
    } else {
      // 新增模式
      formData.id = '';
      formData.year = undefined;
      formData.status = '启用';
      formData.reportStartTime = null;
      formData.reportEndTime = null;
      formData.auditTime = null;
    }
  });

  async function handleSubmit() {
    if (isDetail.value) {
      closeModal();
      return;
    }

    try {
      await formRef.value.validate();

      // 组合日期范围
      let reportDeadline = '';
      if (formData.reportStartTime && formData.reportEndTime) {
        reportDeadline = `${formData.reportStartTime.format('YYYY-MM-DD')} 至 ${formData.reportEndTime.format('YYYY-MM-DD')}`;
      }

      const submitData = {
        id: formData.id,
        year: formData.year,
        status: formData.status,
        reportDeadline,
        auditTime: formData.auditTime ? formData.auditTime.format('YYYY-MM-DD') : '',
      };

      console.log('提交数据:', submitData);

      // TODO: 调用接口保存
      message.success(isEdit.value ? '编辑成功' : '新增成功');
      closeModal();
      emit('success');
    } catch (error) {
      console.error('表单验证失败:', error);
    }
  }
</script>
