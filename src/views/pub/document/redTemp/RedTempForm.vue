<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    :title="getTitle"
    :width="1000"
    :min-height="600"
    @ok="handleSubmit"
    @cancel="handleCancel"
    :ok-text="isView ? '关闭' : '确定'"
    :show-cancel-btn="!isView"
  >
    <div class="template-form-wrapper">
      <BasicForm @register="registerForm" />
      
      <!-- 富文本编辑器 -->
      <div class="editor-wrapper" v-if="!isView">
        <div class="editor-label">模板内容：</div>
        <div class="editor-container">
          <ZhptEditor
            v-model:value="redTempContent"
            :height="400"
            @change="handleContentChange"
          />
        </div>
      </div>

      <!-- 预览模式 -->
      <div class="preview-wrapper" v-else>
        <div class="preview-label">模板内容：</div>
        <div class="preview-container" v-html="redTempContent"></div>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, unref, nextTick } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { Tinymce as ZhptEditor } from '/@/components/Tinymce';
  import { useMessage } from '/@/hooks/web/useMessage';
  import type { RedTempRecord, RedTempFormData } from './types';
  import { createRedTempApi, updateRedTempApi } from '/@/api/pub/document/redTemp';

  const emit = defineEmits(['refresh', 'register']);

  const { createMessage } = useMessage();
  
  const isEdit = ref(false);
  const isView = ref(false);
  const redTempContent = ref('');
  const currentRecord = ref<RedTempRecord | null>(null);

  // 表单配置
  const formSchema: FormSchema[] = [
    {
      field: 'scope',
      label: '应用范围',
      component: 'Select',
      required: true,
      colProps: { span: 12 },
      componentProps: {
        placeholder: '请选择应用范围',
        options: [
          { label: '行政公文', value: '行政公文' },
          { label: '党委公文', value: '党委公文' },
          { label: '行政办公', value: '行政办公' },
        ],
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'name',
      label: '模板名称',
      component: 'Input',
      required: true,
      colProps: { span: 12 },
      componentProps: {
        placeholder: '请输入模板名称',
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'status',
      label: '状态',
      component: 'RadioGroup',
      required: true,
      colProps: { span: 12 },
      componentProps: {
        options: [
          { label: '启用', value: '启用' },
          { label: '禁用', value: '禁用' },
        ],
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'description',
      label: '描述',
      component: 'InputTextArea',
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请输入模板描述',
        rows: 3,
        disabled: computed(() => isView.value),
      },
    },
  ];



  const [registerForm, { setFieldsValue, validate, resetFields }] = useForm({
    schemas: formSchema,
    labelWidth: 100,
    showActionButtonGroup: false,
  });

  const [registerModal, { setModalProps, closeModal }] = useModalInner(async (data) => {
    resetFields();
    redTempContent.value = '';
    
    isEdit.value = data?.isEdit || false;
    isView.value = data?.isView || false;
    currentRecord.value = data?.record || null;

    setModalProps({ 
      confirmLoading: false,
      okButtonProps: { disabled: isView.value }
    });

    if (data?.record) {
      await nextTick();
      setFieldsValue({
        scope: data.record.scope,
        name: data.record.name,
        status: data.record.status,
        description: data.record.description,
      });
      redTempContent.value = data.record.content || '';
    } else {
      // 新建时的默认值
      setFieldsValue({
        status: '启用',
      });
    }
  });

  const getTitle = computed(() => {
    if (isView.value) return '查看红头模板';
    return isEdit.value ? '编辑红头模板' : '新建红头模板';
  });

  // 内容变化处理
  function handleContentChange(content: string) {
    redTempContent.value = content;
  }

  // 提交表单
  async function handleSubmit() {
    if (isView.value) {
      closeModal();
      return;
    }

    try {
      const values = await validate();
      
      if (!redTempContent.value.trim()) {
        createMessage.warning('请输入模板内容');
        return;
      }

      const formData: RedTempFormData = {
        ...values,
        content: redTempContent.value,
      };

      setModalProps({ confirmLoading: true });

      if (isEdit.value && currentRecord.value) {
        await updateRedTempApi(currentRecord.value.id, formData);
        createMessage.success('更新成功');
      } else {
        await createRedTempApi(formData);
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
  .template-form-wrapper {
    padding: 16px 0;
  }

  .editor-wrapper,
  .preview-wrapper {
    margin-top: 16px;
  }

  .editor-label,
  .preview-label {
    margin-bottom: 8px;
    font-weight: 500;
    color: rgba(0, 0, 0, 0.85);
  }

  .editor-container {
    border: 1px solid #d9d9d9;
    border-radius: 6px;
    overflow: hidden;
  }

  .preview-container {
    min-height: 400px;
    padding: 16px;
    border: 1px solid #d9d9d9;
    border-radius: 6px;
    background-color: #fafafa;
    
    :deep(p) {
      margin-bottom: 16px;
      line-height: 1.6;
    }
    
    :deep(h1, h2, h3, h4, h5, h6) {
      margin-bottom: 12px;
      font-weight: 600;
    }
    
    :deep(ul, ol) {
      margin-bottom: 16px;
      padding-left: 24px;
    }
    
    :deep(table) {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 16px;
      
      th, td {
        border: 1px solid #d9d9d9;
        padding: 8px 12px;
        text-align: left;
      }
      
      th {
        background-color: #f5f5f5;
        font-weight: 600;
      }
    }
  }
</style>