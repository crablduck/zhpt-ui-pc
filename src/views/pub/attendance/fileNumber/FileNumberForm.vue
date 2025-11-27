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
      <BasicForm @register="registerForm">
        <template #flowFormatSlot="{ model }">
          <!-- 使用年度 -->
          <div v-if="useYear" style="display: flex; align-items: center; gap: 8px; width: 100%">
            <a-input
              v-model:value="model.flowFormatPrefix"
              placeholder=""
              :disabled="isView"
              style="width: 100px"
              @input="() => updateFormValues(model)" />
            <span style="white-space: nowrap">+年份+</span>
            <a-input
              v-model:value="model.flowFormatMiddle"
              placeholder=""
              :disabled="isView"
              style="width: 100px"
              @input="() => updateFormValues(model)" />
            <span style="white-space: nowrap">+序号+</span>
            <a-input
              v-model:value="model.flowFormatSuffix"
              placeholder=""
              :disabled="isView"
              style="width: 100px"
              @input="() => updateFormValues(model)" />
          </div>
          <!-- 不使用年度 -->
          <div v-else style="display: flex; align-items: center; gap: 8px; width: 100%">
            <span style="white-space: nowrap">序号+</span>
            <a-input
              v-model:value="model.flowFormatSuffix"
              placeholder=""
              :disabled="isView"
              style="width: 100px"
              @input="() => updateFormValues(model)" />
          </div>
        </template>
        <template #formatPreviewSlot>
          <a-input :value="formatPreview" disabled style="width: 100%" />
        </template>
      </BasicForm>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, nextTick, h } from 'vue';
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

  // 表单值（用于监听变化）
  const formValues = ref<any>({});

  // 是否使用年度
  const useYear = computed(() => {
    return formValues.value.userYear === '1';
  });

  // 格式预览计算
  const formatPreview = computed(() => {
    const keyName = formValues.value.keyName || '文件字';
    const prefix = formValues.value.flowFormatPrefix || '';
    const middle = formValues.value.flowFormatMiddle || '';
    const suffix = formValues.value.flowFormatSuffix || '';
    const year = new Date().getFullYear().toString();
    const seq = '1'.padStart(parseInt(formValues.value.flowSeqDigit) || 3, '0');
    
    let result = '';
    if (useYear.value) {
      // 使用年度: 文件字 + 前缀 + 年份 + 中间 + 序号 + 后缀
      result = `${keyName}${prefix}${year}${middle}${seq}${suffix}`;
    } else {
      // 不使用年度: 文件字 + 序号 + 后缀
      result = `${keyName}${seq}${suffix}`;
    }
    
    console.log('[格式预览] formValues:', formValues.value);
    console.log('[格式预览] 使用年度:', useYear.value);
    console.log('[格式预览] 结果:', result);
    return result;
  });

  // 表单配置
  const formSchema: FormSchema[] = [
    {
      field: 'keyName',
      label: '文件字名称',
      component: 'Input',
      required: true,
      colProps: { span: 12 },
      componentProps: {
        placeholder: '请输入',
        disabled: computed(() => isView.value),
        onChange: (e: any) => {
          nextTick(() => {
            const value = e?.target?.value ?? e;
            formValues.value = { ...formValues.value, keyName: value };
          });
        },
      },
    },
    {
      field: 'docClassType',
      label: '应用范围',
      component: 'Select',
      required: true,
      colProps: { span: 12 },
      componentProps: computed(() => ({
        placeholder: '请选择',
        options: docClassTypeOptions.value,
        fieldNames: { label: 'fullName', value: 'enCode' },
        disabled: isView.value,
      })),
    },
    {
      field: 'status',
      label: '是否有效',
      component: 'Select',
      required: true,
      colProps: { span: 12 },
      componentProps: computed(() => ({
        placeholder: '请选择',
        options: enableOrDisableOptions.value,
        fieldNames: { label: 'fullName', value: 'enCode' },
        disabled: isView.value,
      })),
    },
    {
      field: 'userYear',
      label: '是否使用年度',
      component: 'Select',
      required: true,
      colProps: { span: 12 },
      componentProps: computed(() => ({
        placeholder: '请选择',
        options: enableOrDisableOptions.value,
        fieldNames: { label: 'fullName', value: 'enCode' },
        disabled: isView.value,
        onChange: (value: any) => {
          nextTick(() => {
            formValues.value = { ...formValues.value, userYear: value };
          });
        },
      })),
    },
    {
      field: 'deptId',
      label: '使用部门',
      component: 'DepSelect',
      required: false,
      colProps: { span: 24 },
      componentProps: computed(() => ({
        placeholder: '请选择使用部门',
        disabled: isView.value,
        multiple: true,
        hasSys: false,
        selectType: 'all',
      })),
      renderComponentContent: () => {
        return {
          suffix: () => h('a-button', { type: 'primary', size: 'small', onClick: handleSendDept, style: { marginLeft: '8px' } }, '发送'),
        };
      },
    },
    {
      field: 'flowSeqDigit',
      label: '位数',
      component: 'InputNumber',
      required: true,
      colProps: { span: 12 },
      componentProps: {
        placeholder: '请输入',
        min: 1,
        max: 10,
        disabled: computed(() => isView.value),
        style: 'width: 100%',
        onChange: (value: any) => {
          nextTick(() => {
            formValues.value = { ...formValues.value, flowSeqDigit: value };
          });
        },
      },
    },
    {
      field: 'flowSeq',
      label: '流水号',
      component: 'InputNumber',
      required: true,
      colProps: { span: 12 },
      componentProps: {
        placeholder: '请输入',
        min: 1,
        disabled: computed(() => isView.value),
        style: 'width: 100%',
      },
    },
    {
      field: 'flowFormatPrefix',
      label: '流水号格式',
      component: 'Input',
      required: false,
      colProps: { span: 24 },
      slot: 'flowFormatSlot',
    },
    // 隐藏字段：流水号格式中间部分
    {
      field: 'flowFormatMiddle',
      label: '',
      component: 'Input',
      required: false,
      show: false,
    },
    // 隐藏字段：流水号格式后缀
    {
      field: 'flowFormatSuffix',
      label: '',
      component: 'Input',
      required: false,
      show: false,
    },
    {
      field: 'meetingSummary',
      label: '是否会议纪要',
      component: 'Select',
      required: false,
      colProps: { span: 12 },
      componentProps: computed(() => ({
        placeholder: '请选择',
        options: enableOrDisableOptions.value,
        fieldNames: { label: 'fullName', value: 'enCode' },
        disabled: isView.value,
      })),
    },
    {
      field: 'keySort',
      label: '排序',
      component: 'InputNumber',
      required: false,
      colProps: { span: 12 },
      componentProps: {
        placeholder: '请输入',
        min: 1,
        disabled: computed(() => isView.value),
        style: 'width: 100%',
      },
    },
    {
      field: 'formatPreview',
      label: '格式预览',
      component: 'Input',
      required: false,
      colProps: { span: 24 },
      slot: 'formatPreviewSlot',
    },
  ];

  const [registerForm, { setFieldsValue, validate, resetFields }] = useForm({
    schemas: formSchema,
    labelWidth: 100,
    showActionButtonGroup: false,
  });

  // 更新表单值用于预览
  function updateFormValues(model: any) {
    // 使用 nextTick 避免递归更新
    nextTick(() => {
      formValues.value = { ...formValues.value, ...model };
      console.log('[updateFormValues] 更新后的 formValues:', formValues.value);
    });
  }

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
      // 解析 flowFormat，提取前缀、中间、后缀
      const formatParts = parseFlowFormat(data.record.flowFormat);
      
      // 将 deptId 字符串转换为数组（逗号分隔）
      const deptIdArray = data.record.deptId 
        ? (typeof data.record.deptId === 'string' 
            ? data.record.deptId.split(',').filter(id => id.trim())
            : data.record.deptId)
        : [];
      
      const values = {
        keyName: data.record.keyName,
        docClassType: data.record.docClassType,
        deptId: deptIdArray,
        deptName: data.record.deptName,
        agencyUnit: data.record.agencyUnit,
        keySort: data.record.keySort,
        userYear: data.record.userYear,
        flowSeq: data.record.flowSeq,
        flowSeqDigit: data.record.flowSeqDigit,
        flowFormat: data.record.flowFormat,
        flowFormatPrefix: formatParts.prefix,
        flowFormatMiddle: formatParts.middle,
        flowFormatSuffix: formatParts.suffix,
        meetingSummary: data.record.meetingSummary,
        status: data.record.status,
      };
      setFieldsValue(values);
      formValues.value = { ...values };
    } else {
      // 新建时的默认值
      const values = {
        userYear: '1',
        flowSeq: 1,
        flowSeqDigit: 3,
        flowFormat: '{keyName}{year}{seq}号',
        flowFormatPrefix: '{',
        flowFormatMiddle: '}',
        flowFormatSuffix: '号',
        meetingSummary: '0',
        status: '1',
      };
      setFieldsValue(values);
      formValues.value = { ...values };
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
      
      console.log('[提交表单] 验证后的值:', values);
      console.log('[提交表单] flowFormatPrefix:', values.flowFormatPrefix);
      console.log('[提交表单] flowFormatMiddle:', values.flowFormatMiddle);
      console.log('[提交表单] flowFormatSuffix:', values.flowFormatSuffix);

      // 根据输入的前缀、中间、后缀和是否使用年度构建 flowFormat
      const flowFormat = buildFlowFormat(
        values.flowFormatPrefix || '',
        values.flowFormatMiddle || '',
        values.flowFormatSuffix || '',
        values.userYear
      );
      
      console.log('[提交表单] 构建的 flowFormat:', flowFormat);

      // 将 deptId 数组转换为逗号分隔的字符串
      const deptIdStr = Array.isArray(values.deptId) 
        ? values.deptId.join(',') 
        : (values.deptId || '');
      
      console.log('[提交表单] deptId 原始值:', values.deptId);
      console.log('[提交表单] deptId 转换后:', deptIdStr);

      const formData: FileNumberFormData = {
        keyName: values.keyName,
        docClassType: values.docClassType,
        deptId: deptIdStr,
        deptName: values.deptName,
        agencyUnit: values.agencyUnit,
        keySort: values.keySort,
        status: values.status,
        userYear: values.userYear,
        flowSeq: String(values.flowSeq),
        flowSeqDigit: String(values.flowSeqDigit),
        flowFormat: flowFormat,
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

  // 发送部门信息
  function handleSendDept() {
    createMessage.success('部门信息已发送');
  }

  // 解析 flowFormat 格式字符串
  function parseFlowFormat(flowFormat: string) {
    // 默认格式: {keyName}{year}{seq}号
    // 解析为: prefix + {year} + middle + {seq} + suffix
    const result = {
      prefix: '',
      middle: '',
      suffix: '',
    };

    if (!flowFormat) return result;

    // 移除 {keyName}
    let format = flowFormat.replace('{keyName}', '');
    
    // 提取 {year} 之前的内容作为 prefix
    const yearIndex = format.indexOf('{year}');
    if (yearIndex !== -1) {
      result.prefix = format.substring(0, yearIndex);
      format = format.substring(yearIndex + '{year}'.length);
    }

    // 提取 {seq} 之前的内容作为 middle
    const seqIndex = format.indexOf('{seq}');
    if (seqIndex !== -1) {
      result.middle = format.substring(0, seqIndex);
      result.suffix = format.substring(seqIndex + '{seq}'.length);
    } else {
      result.suffix = format;
    }

    return result;
  }

  // 构建 flowFormat 格式字符串
  function buildFlowFormat(prefix: string, middle: string, suffix: string, userYear: string) {
    if (userYear === '1') {
      // 使用年度
      return `{keyName}${prefix}{year}${middle}{seq}${suffix}`;
    } else {
      // 不使用年度
      return `{keyName}{seq}${suffix}`;
    }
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
