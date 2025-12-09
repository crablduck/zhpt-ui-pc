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
      <a-form-item label="可上报年度" name="assessmentYear">
        <a-select
          v-model:value="formData.assessmentYear"
          :disabled="isDetail"
          style="width: 100%"
          placeholder="请选择年度"
          :options="yearOptions"
          :field-names="{ label: 'fullName', value: 'id' }">
        </a-select>
      </a-form-item>

      <a-form-item label="个人上报起止时间">
        <a-space>
          <a-form-item name="startTime" :rules="[{ required: true, message: '请选择开始时间', trigger: 'change' }]" style="margin-bottom: 0">
            <DatePicker
              v-model:value="formData.startTime"
              :disabled="isDetail"
              format="YYYY/MM/DD"
              placeholder="开始时间" />
          </a-form-item>
          <span>至</span>
          <a-form-item name="endTime" :rules="[{ required: true, message: '请选择结束时间', trigger: 'change' }]" style="margin-bottom: 0">
            <DatePicker
              v-model:value="formData.endTime"
              :disabled="isDetail"
              format="YYYY/MM/DD"
              placeholder="结束时间" />
          </a-form-item>
        </a-space>
      </a-form-item>

      <a-form-item label="人事科审核时间" name="auditDate">
        <DatePicker
          v-model:value="formData.auditDate"
          :disabled="isDetail"
          format="YYYY/MM/DD"
          style="width: 100%"
          placeholder="请选择审核时间" />
      </a-form-item>

      <a-form-item label="状态" name="status">
        <a-radio-group v-model:value="formData.status" :disabled="isDetail">
          <a-radio :value="1">启用</a-radio>
          <a-radio :value="0">禁用</a-radio>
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
  import { getAssessmentConfigDetail, createAssessmentConfig, updateAssessmentConfig } from '/@/api/hr/assessment';

  defineOptions({ name: 'YearConfigFormModal' });

  const emit = defineEmits(['register', 'success']);

  const formRef = ref();
  const isEdit = ref(false);
  const isDetail = ref(false);
  const existingYears = ref<number[]>([]);

  const modalTitle = computed(() => {
    if (isDetail.value) return '年度设置详情';
    return isEdit.value ? '编辑年度设置' : '新增年度设置';
  });

  // 年度选项（当前年+未来10年，排除已存在的年份）
  const currentYear = new Date().getFullYear();
  const yearOptions = computed(() => {
    const allYears = Array.from({ length: 11 }, (_, i) => ({
      fullName: String(currentYear + i),
      id: currentYear + i,
    }));
    // 新增模式下排除已存在的年份
    if (!isEdit.value) {
      return allYears.filter((item) => !existingYears.value.includes(item.id));
    }
    return allYears;
  });

  const formData = reactive<{
    id: string;
    assessmentYear: string | undefined;
    status: number;
    startTime: Dayjs | undefined;
    endTime: Dayjs | undefined;
    auditDate: Dayjs | undefined;
  }>({
    id: '',
    assessmentYear: undefined,
    status: 1,
    startTime: undefined,
    endTime: undefined,
    auditDate: undefined,
  });

  const formRules = {
    assessmentYear: [{ required: true, message: '请输入年度', trigger: 'blur' }],
    status: [{ required: true, message: '请选择状态', trigger: 'change' }],
    auditDate: [{ required: true, message: '请选择人事科审核时间', trigger: 'change' }],
  };

  const [registerModal, { closeModal, setModalProps }] = useModalInner(async (data) => {
    console.log('表单弹窗数据:', data);
    isEdit.value = !!data.record;
    isDetail.value = !!data.isDetail;
    existingYears.value = data.existingYears || [];

    // 重置表单
    formRef.value?.resetFields();

    if (data.record) {
      // 编辑/详情模式 - 获取详情
      try {
        setModalProps({ loading: true });
        const res = await getAssessmentConfigDetail(data.record.id);
        const detail = res.data;
        
        formData.id = detail.id;
        formData.assessmentYear = String(detail.assessmentYear);
        formData.status = detail.status;
        formData.startTime = detail.startTime ? dayjs(detail.startTime) : undefined;
        formData.endTime = detail.endTime ? dayjs(detail.endTime) : undefined;
        formData.auditDate = detail.remark ? dayjs(detail.remark) : undefined;
      } catch (error) {
        console.error('获取详情失败:', error);
        message.error('获取详情失败');
      } finally {
        setModalProps({ loading: false });
      }
    } else {
      // 新增模式
      formData.id = '';
      formData.assessmentYear = undefined;
      formData.status = 1;
      formData.startTime = undefined;
      formData.endTime = undefined;
      formData.auditDate = undefined;
    }
  });

  async function handleSubmit() {
    if (isDetail.value) {
      closeModal();
      return;
    }

    try {
      await formRef.value.validate();

      // 新增模式下检查年度是否已存在
      if (!isEdit.value && formData.assessmentYear) {
        const year = Number(formData.assessmentYear);
        if (existingYears.value.includes(year)) {
          message.warning(`${year}年度配置已存在，无法重复新增`);
          return;
        }
      }

      const submitData = {
        assessmentYear: String(formData.assessmentYear),
        startTime: formData.startTime ? formData.startTime.valueOf() : undefined,
        endTime: formData.endTime ? formData.endTime.valueOf() : undefined,
        auditDate: formData.auditDate ? formData.auditDate.valueOf() : undefined,
        status: formData.status,
      };

      console.log('提交数据:', submitData);

      setModalProps({ confirmLoading: true });
      
      if (isEdit.value) {
        await updateAssessmentConfig(formData.id, submitData);
        message.success('编辑成功');
      } else {
        await createAssessmentConfig(submitData);
        message.success('新增成功');
      }
      
      closeModal();
      emit('success');
    } catch (error) {
      console.error('保存失败:', error);
    } finally {
      setModalProps({ confirmLoading: false });
    }
  }
</script>
