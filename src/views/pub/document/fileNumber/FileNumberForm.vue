<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    :title="getTitle"
    :width="800"
    :min-height="500"
    @ok="handleSubmit"
    @cancel="handleCancel"
    :ok-text="isView ? '关闭' : '确定'"
    :show-cancel-btn="!isView">
    <div class="file-number-form-wrapper">
      <BasicForm @register="registerForm" />
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, unref, nextTick, reactive, watch } from 'vue';
  import { Radio, Input, InputNumber } from 'ant-design-vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import type { FileNumberRecord, FileNumberFormData } from './types';
  import { DOC_CLASS_TYPE_DICT_CODE, ENABLE_OR_DISABLE_DICT_CODE } from './types';
  import { createFileNumberApi, updateFileNumberApi } from '/@/api/pub/document/fileNumber';
  import { useBaseStore } from '/@/store/modules/base';

  const emit = defineEmits(['refresh', 'register']);

  const { createMessage } = useMessage();
  const baseStore = useBaseStore();

  const isEdit = ref(false);
  const isView = ref(false);
  const currentRecord = ref<FileNumberRecord | null>(null);

  // 字典选项
  const docClassTypeOptions = ref<any[]>([]);
  const enableOrDisableOptions = ref<any[]>([]);

  // 表单配置
  const formSchema: FormSchema[] = [
    {
      field: 'keyName',
      label: '文件字名称',
      component: 'Input',
      required: true,
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请输入文件字名称',
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'docClassType',
      label: '应用范围',
      component: 'Select',
      required: true,
      colProps: { span: 24 },
      componentProps: computed(() => ({
        placeholder: '请选择应用范围',
        options: docClassTypeOptions.value,
        fieldNames: { label: 'fullName', value: 'enCode' },
        disabled: isView.value,
      })),
    },
    {
      field: 'deptId',
      label: '使用部门',
      component: 'Select',
      required: true,
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请选择使用部门',
        options: [
          { label: '信息部', value: 'info_dept' },
          { label: '行政部', value: 'admin_dept' },
          { label: '财务部', value: 'finance_dept' },
          { label: '人事部', value: 'hr_dept' },
        ],
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'userYear',
      label: '是否使用年度',
      component: 'RadioGroup',
      required: true,
      colProps: { span: 24 },
      componentProps: {
        options: [
          { label: '是', value: '1' },
          { label: '否', value: '0' },
        ],
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'flowSeq',
      label: '流水号起始值',
      component: 'InputNumber',
      required: true,
      colProps: { span: 12 },
      componentProps: {
        placeholder: '请输入流水号起始值',
        min: 1,
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'flowSeqDigit',
      label: '流水号位数',
      component: 'InputNumber',
      required: true,
      colProps: { span: 12 },
      componentProps: {
        placeholder: '请输入流水号位数',
        min: 1,
        max: 10,
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'flowFormat',
      label: '流水号格式',
      component: 'Input',
      required: true,
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请输入流水号格式，如：{keyName}{year}{seq}号',
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'meetingSummary',
      label: '是否会议纪要',
      component: 'RadioGroup',
      required: false,
      colProps: { span: 24 },
      componentProps: {
        options: [
          { label: '是', value: '1' },
          { label: '否', value: '0' },
        ],
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'status',
      label: '是否有效',
      component: 'Select',
      required: true,
      colProps: { span: 24 },
      componentProps: computed(() => ({
        placeholder: '请选择是否有效',
        options: enableOrDisableOptions.value,
        fieldNames: { label: 'fullName', value: 'enCode' },
        disabled: isView.value,
      })),
    },
  ];

  const [registerForm, { setFieldsValue, validate, resetFields }] = useForm({
    schemas: formSchema,
    labelWidth: 100,
    showActionButtonGroup: false,
  });

  const [registerModal, { setModalProps, closeModal }] = useModalInner(async data => {
    resetFields();

    isEdit.value = data?.isEdit || false;
    isView.value = data?.isView || false;
    currentRecord.value = data?.record || null;

    // 加载字典数据
    await loadDictionaryData();

    setModalProps({
      confirmLoading: false,
      okButtonProps: { disabled: isView.value },
    });

    if (data?.record) {
      await nextTick();
      setFieldsValue({
        keyName: data.record.keyName,
        docClassType: data.record.docClassType,
        deptId: data.record.deptId,
        userYear: data.record.userYear,
        flowSeq: data.record.flowSeq,
        flowSeqDigit: data.record.flowSeqDigit,
        flowFormat: data.record.flowFormat,
        meetingSummary: data.record.meetingSummary,
        status: data.record.status,
      });
    } else {
      // 新建时的默认值
      setFieldsValue({
        userYear: '1',
        flowSeq: 1,
        flowSeqDigit: 3,
        flowFormat: '{keyName}{year}{seq}号',
        meetingSummary: '0',
        status: 1,
      });
    }
  });

  const getTitle = computed(() => {
    if (isView.value) return '查看文件字设置';
    return isEdit.value ? '编辑文件字设置' : '新建文件字设置';
  });

  // 提交表单
  async function handleSubmit() {
    if (isView.value) {
      closeModal();
      return;
    }

    try {
      const values = await validate();

      const formData: FileNumberFormData = {
        keyName: values.keyName,
        docClassType: values.docClassType,
        deptId: values.deptId,
        status: values.status,
        userYear: values.userYear,
        flowSeq: String(values.flowSeq),
        flowSeqDigit: String(values.flowSeqDigit),
        flowFormat: values.flowFormat,
        meetingSummary: values.meetingSummary || '0',
      };

      // 如果是编辑，添加ID
      if (isEdit.value && currentRecord.value) {
        formData.id = currentRecord.value.id;
      }

      setModalProps({ confirmLoading: true });

      if (isEdit.value && currentRecord.value) {
        await updateFileNumberApi(currentRecord.value.id, formData);
        createMessage.success('更新成功');
      } else {
        await createFileNumberApi(formData);
        createMessage.success('创建成功');
      }

      closeModal();
      emit('refresh');
    } catch (error) {
      console.error('提交失败:', error);
      createMessage.error('操作失败，请重试');
    } finally {
      setModalProps({ confirmLoading: false });
    }
  }

  // 取消
  function handleCancel() {
    closeModal();
  }

  // 加载字典数据
  async function loadDictionaryData() {
    try {
      // 加载应用范围字典
      const typeList = await baseStore.getDictionaryData(DOC_CLASS_TYPE_DICT_CODE);
      docClassTypeOptions.value = Array.isArray(typeList) ? typeList : [];
      console.log('[文件字表单] 应用范围字典加载成功:', docClassTypeOptions.value);

      // 加载是否有效字典
      const statusList = await baseStore.getDictionaryData(ENABLE_OR_DISABLE_DICT_CODE);
      enableOrDisableOptions.value = Array.isArray(statusList) ? statusList : [];
      console.log('[文件字表单] 是否有效字典加载成功:', enableOrDisableOptions.value);
    } catch (error) {
      console.error('[文件字表单] 字典加载失败:', error);
    }
  }
</script>

<style lang="less" scoped>
  .file-number-form-wrapper {
    padding: 16px 0;
  }

  .format-config-section {
    margin-top: 24px;
    border: 1px solid #d9d9d9;
    border-radius: 6px;
    padding: 16px;
    background-color: #fafafa;

    .section-title {
      font-size: 14px;
      font-weight: 500;
      color: rgba(0, 0, 0, 0.85);
      margin-bottom: 16px;
    }

    .format-config-content {
      .form-row {
        display: flex;
        align-items: center;
        margin-bottom: 16px;
        flex-wrap: wrap;
        gap: 8px;

        &:last-child {
          margin-bottom: 0;
        }

        .form-label {
          min-width: 120px;
          color: rgba(0, 0, 0, 0.85);
          font-size: 14px;

          &.required::before {
            content: '*';
            color: #ff4d4f;
            margin-right: 4px;
          }

          &.inline-label {
            min-width: auto;
            margin-left: 16px;
          }
        }

        .radio-group {
          display: flex;
          gap: 16px;
        }

        .small-input {
          width: 80px;
        }

        .format-inputs {
          display: flex;
          align-items: center;
          gap: 8px;
          flex-wrap: wrap;

          .format-input {
            width: 100px;
          }

          .format-separator {
            color: #666;
            font-size: 14px;
            white-space: nowrap;
          }
        }

        .format-preview {
          padding: 8px 12px;
          background-color: #f0f0f0;
          border: 1px solid #d9d9d9;
          border-radius: 4px;
          color: #333;
          font-family: monospace;
          min-width: 200px;
        }
      }
    }
  }

  @media (max-width: 768px) {
    .format-config-content {
      .form-row {
        flex-direction: column;
        align-items: flex-start;

        .form-label {
          min-width: auto;
          margin-bottom: 8px;

          &.inline-label {
            margin-left: 0;
            margin-top: 8px;
          }
        }

        .format-inputs {
          width: 100%;

          .format-input {
            flex: 1;
            min-width: 80px;
          }
        }
      }
    }
  }
</style>
