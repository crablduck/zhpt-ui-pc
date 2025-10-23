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
      
      <!-- 文件上传 -->
      <div class="upload-wrapper" v-if="!isView">
        <div class="upload-label">红头模板：<span class="required">*</span></div>
        <div class="upload-container">
          <Upload
            v-model:file-list="fileList"
            :before-upload="beforeUpload"
            :remove="handleRemove"
            :accept="'.doc,.docx,.pdf'"
            :max-count="1"
          >
            <Button type="primary" preIcon="ant-design:upload-outlined">
              文件上传
            </Button>
          </Upload>
          <div class="upload-tip">支持格式：.doc、.docx、.pdf，文件大小不超过10MB</div>
        </div>
      </div>

      <!-- 预览模式 -->
      <div class="preview-wrapper" v-else>
        <div class="preview-label">红头模板：</div>
        <div class="preview-container">
          <div v-if="currentRecord?.templateFile" class="file-info">
            <Icon icon="ant-design:file-outlined" />
            <span>{{ currentRecord.templateFile.name }}</span>
            <Button type="link" size="small" @click="handleDownload">下载</Button>
          </div>
          <div v-else class="no-file">暂无文件</div>
        </div>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, unref, nextTick } from 'vue';
  import { Upload, Button } from 'ant-design-vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import type { RedTempRecord, RedTempFormData } from './types';
  import { createRedTempApi, updateRedTempApi } from '/@/api/pub/document/redTemp';

  const emit = defineEmits(['refresh', 'register']);

  const { createMessage } = useMessage();
  
  const isEdit = ref(false);
  const isView = ref(false);
  const fileList = ref([]);
  const currentRecord = ref<RedTempRecord | null>(null);

  // 表单配置
  const formSchema: FormSchema[] = [
    {
      field: 'name',
      label: '红头模板名称',
      component: 'Input',
      required: true,
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请输入红头模板名称',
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

  const [registerModal, { setModalProps, closeModal }] = useModalInner(async (data) => {
    resetFields();
    fileList.value = [];
    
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
      });
      
      // 如果有文件信息，设置到文件列表
      if (data.record.templateFile) {
        fileList.value = [{
          uid: '1',
          name: data.record.templateFile.name,
          status: 'done',
          url: data.record.templateFile.url,
        }];
      }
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

  // 文件上传前处理
  function beforeUpload(file) {
    const isValidType = ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/pdf'].includes(file.type);
    if (!isValidType) {
      createMessage.error('只能上传 DOC/DOCX/PDF 格式的文件！');
      return false;
    }
    
    const isLt10M = file.size / 1024 / 1024 < 10;
    if (!isLt10M) {
      createMessage.error('文件大小不能超过 10MB！');
      return false;
    }
    
    return false; // 阻止自动上传，手动处理
  }

  // 文件移除处理
  function handleRemove() {
    fileList.value = [];
  }

  // 文件下载
  function handleDownload() {
    if (currentRecord.value?.templateFile?.url) {
      window.open(currentRecord.value.templateFile.url, '_blank');
    }
  }

  // 提交表单
  async function handleSubmit() {
    if (isView.value) {
      closeModal();
      return;
    }

    try {
      const values = await validate();
      
      if (!fileList.value.length) {
        createMessage.warning('请上传红头模板文件');
        return;
      }

      const formData: RedTempFormData = {
        ...values,
        templateFile: fileList.value[0],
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

  .upload-wrapper,
  .preview-wrapper {
    margin-top: 16px;
  }

  .upload-label,
  .preview-label {
    margin-bottom: 8px;
    font-weight: 500;
    color: rgba(0, 0, 0, 0.85);
    
    .required {
      color: #ff4d4f;
      margin-left: 4px;
    }
  }

  .upload-container {
    .upload-tip {
      margin-top: 8px;
      color: #666;
      font-size: 12px;
    }
  }

  .preview-container {
    padding: 16px;
    border: 1px solid #d9d9d9;
    border-radius: 6px;
    background-color: #fafafa;
    
    .file-info {
      display: flex;
      align-items: center;
      gap: 8px;
      
      span {
        color: #1890ff;
      }
    }
    
    .no-file {
      color: #999;
      font-style: italic;
    }
  }
</style>