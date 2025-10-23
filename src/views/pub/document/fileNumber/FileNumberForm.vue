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

      <!-- 文件字格式配置 -->
      <div class="format-config-section">
        <div class="section-title">文件字格式</div>
        <div class="format-config-content">
          <!-- 是否使用年度 -->
          <div class="form-row">
            <label class="form-label required">是否使用年度：</label>
            <div class="radio-group">
              <Radio v-model:checked="formatConfig.useYear" :value="true" :disabled="isView">是</Radio>
              <Radio v-model:checked="formatConfig.useYear" :value="false" :disabled="isView">否</Radio>
            </div>

            <label class="form-label required inline-label">位数：</label>
            <Input v-model:value="formatConfig.yearDigits" class="small-input" :disabled="isView || !formatConfig.useYear" placeholder="4" />

            <label class="form-label required inline-label">流水号：</label>
            <Input v-model:value="formatConfig.serialDigits" class="small-input" :disabled="isView" placeholder="3" />
          </div>

          <!-- 流水号格式 -->
          <div class="form-row">
            <label class="form-label required">流水号格式：</label>
            <div class="format-inputs">
              <Input v-model:value="formatConfig.prefix" class="format-input" :disabled="isView" placeholder="前缀" />
              <span class="format-separator">+ 年份 +</span>
              <Input v-model:value="formatConfig.middle" class="format-input" :disabled="isView" placeholder="中间" />
              <span class="format-separator">+ 序号 +</span>
              <Input v-model:value="formatConfig.suffix" class="format-input" :disabled="isView" placeholder="后缀" />
            </div>
          </div>

          <!-- 格式预览 -->
          <div class="form-row">
            <label class="form-label">格式预览：</label>
            <div class="format-preview">
              {{ formatPreview }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, unref, nextTick, reactive, watch } from 'vue';
  import { Radio, Input } from 'ant-design-vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import type { FileNumberRecord, FileNumberFormData } from './types';
  import { createFileNumberApi, updateFileNumberApi } from '/@/api/pub/document/fileNumber';

  const emit = defineEmits(['refresh', 'register']);

  const { createMessage } = useMessage();

  const isEdit = ref(false);
  const isView = ref(false);
  const currentRecord = ref<FileNumberRecord | null>(null);

  // 文件字格式配置
  const formatConfig = reactive({
    useYear: true,
    yearDigits: '4',
    serialDigits: '3',
    prefix: '国发',
    middle: '',
    suffix: '号',
  });

  // 格式预览
  const formatPreview = computed(() => {
    const year = formatConfig.useYear ? '(2025)' : '';
    const serial = '01';
    return `${formatConfig.prefix}${year ? ' ' + year : ''}${formatConfig.middle ? ' ' + formatConfig.middle : ''} ${serial}${formatConfig.suffix}`;
  });

  // 表单配置
  const formSchema: FormSchema[] = [
    {
      field: 'name',
      label: '文件字名称',
      component: 'Input',
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请输入文件字名称',
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'scope',
      label: '应用范围',
      component: 'Select',
      required: true,
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请选择应用范围',
        options: [
          { label: '行政发文', value: '行政发文' },
          { label: '党委发文', value: '党委发文' },
          { label: '行政办公', value: '行政办公' },
        ],
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'department',
      label: '使用部门',
      component: 'Select',
      required: true,
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请选择使用部门',
        options: [
          { label: '信息部', value: '信息部' },
          { label: '行政部', value: '行政部' },
          { label: '财务部', value: '财务部' },
          { label: '人事部', value: '人事部' },
        ],
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'status',
      label: '是否有效',
      component: 'RadioGroup',
      required: true,
      colProps: { span: 24 },
      componentProps: {
        options: [
          { label: '启用', value: '启用' },
          { label: '禁用', value: '禁用' },
        ],
        disabled: computed(() => isView.value),
      },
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

    setModalProps({
      confirmLoading: false,
      okButtonProps: { disabled: isView.value },
    });

    if (data?.record) {
      await nextTick();
      setFieldsValue({
        scope: data.record.scope,
        name: data.record.name,
        department: data.record.department,
        status: data.record.status,
      });

      // 设置格式配置
      if (data.record.formatConfig) {
        Object.assign(formatConfig, data.record.formatConfig);
      }
    } else {
      // 新建时的默认值
      setFieldsValue({
        status: '启用',
      });
      // 重置格式配置
      Object.assign(formatConfig, {
        useYear: true,
        yearDigits: '4',
        serialDigits: '3',
        prefix: '国发',
        middle: '',
        suffix: '号',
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
        scope: values.scope,
        name: values.name,
        department: values.department,
        serialFormat: formatPreview.value,
        formatCode: formatPreview.value,
        status: values.status,
        formatConfig: { ...formatConfig },
      };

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
