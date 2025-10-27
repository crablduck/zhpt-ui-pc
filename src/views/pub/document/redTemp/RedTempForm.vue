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
    :show-cancel-btn="!isView">
    <div class="template-form-wrapper">
      <BasicForm @register="registerForm" />

      <!-- 文件上传 -->
      <div class="upload-wrapper" v-if="!isView">
        <div class="upload-label">红头模板：<span class="required">*</span></div>
        <div class="upload-container">
          <Upload
            v-model:file-list="fileList"
            :before-upload="beforeUpload"
            @remove="handleRemove"
            :accept="'.doc,.docx,.pdf'"
            :max-count="1"
            :disabled="uploading">
            <Button type="primary" preIcon="ant-design:upload-outlined" :loading="uploading">
              {{ uploading ? '上传中...' : '文件上传' }}
            </Button>
          </Upload>
          <div class="upload-tip">支持格式：.doc、.docx、.pdf，文件大小不超过10MB</div>
        </div>
      </div>

      <!-- 预览模式（暂时隐藏，因为API不返回文件信息） -->
      <!-- <div class="preview-wrapper" v-else>
        <div class="preview-label">红头模板：</div>
        <div class="preview-container">
          <div v-if="currentRecord?.templateFile" class="file-info">
            <Icon icon="ant-design:file-outlined" />
            <span>{{ currentRecord.templateFile.name }}</span>
            <Button type="link" size="small" @click="handleDownload">下载</Button>
          </div>
          <div v-else class="no-file">暂无文件</div>
        </div>
      </div> -->
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, nextTick } from 'vue';
  import { Upload, Button } from 'ant-design-vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import type { RedTempRecord } from './types';
  import { DOC_CLASS_TYPE_DICT_CODE, ENABLE_OR_DISABLE_DICT_CODE } from './types';
  import { createRedTempApi, updateRedTempApi } from '/@/api/pub/document/redTemp';
  import { useBaseStore } from '/@/store/modules/base';
  import { upload } from '/@/api/common';

  const emit = defineEmits(['refresh', 'register']);

  const { createMessage } = useMessage();
  const baseStore = useBaseStore();

  const isEdit = ref(false);
  const isView = ref(false);
  const fileList = ref([]);
  const currentRecord = ref<RedTempRecord | null>(null);
  const uploadedFileId = ref<string>(''); // 保存上传后的文件ID
  const uploading = ref(false); // 上传状态

  // 应用范围选项（从字典获取）
  const docClassTypeOptions = ref<any[]>([]);
  // 是否有效选项（从字典获取）
  const enableOrDisableOptions = ref<any[]>([]);

  // 表单配置
  const formSchema: FormSchema[] = [
    {
      field: 'headerName',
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
    fileList.value = [];
    uploadedFileId.value = ''; // 重置文件ID
    uploading.value = false; // 重置上传状态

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
        headerName: data.record.headerName,
        docClassType: data.record.docClassType,
        status: data.record.status,
      });

      // 如果有文件信息，设置到文件列表（注：API可能不返回文件信息，需要后端支持）
      // if (data.record.templateFile) {
      //   fileList.value = [{
      //     uid: '1',
      //     name: data.record.templateFile.name,
      //     status: 'done',
      //     url: data.record.templateFile.url,
      //   }];
      // }
    } else {
      // 新建时的默认值
      setFieldsValue({});
    }
  });

  const getTitle = computed(() => {
    if (isView.value) return '查看红头模板';
    return isEdit.value ? '编辑红头模板' : '新建红头模板';
  });

  // 文件上传前处理
  async function beforeUpload(file) {
    // 验证文件类型
    const isValidType = ['application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/pdf'].includes(
      file.type,
    );
    if (!isValidType) {
      createMessage.error('只能上传 DOC/DOCX/PDF 格式的文件！');
      return false;
    }

    // 验证文件大小
    const isLt10M = file.size / 1024 / 1024 < 10;
    if (!isLt10M) {
      createMessage.error('文件大小不能超过 10MB！');
      return false;
    }

    // 开始上传
    uploading.value = true;
    try {
      const uploadRes = await upload(file);

      if (!uploadRes.data) {
        throw new Error('文件上传失败');
      }

      // 保存文件ID
      const { fileId, fileName } = uploadRes.data;
      uploadedFileId.value = fileId;

      createMessage.success(`文件 ${fileName || file.name} 上传成功`);
      console.log('文件上传成功，fileId:', fileId);
    } catch (error) {
      console.error('文件上传失败:', error);
      createMessage.error('文件上传失败，请重试');
      // 清空文件列表
      fileList.value = [];
      return Upload.LIST_IGNORE; // 阻止文件添加到列表
    } finally {
      uploading.value = false;
    }

    return false; // 阻止 Upload 组件的默认上传行为
  }

  // 文件移除处理
  function handleRemove() {
    fileList.value = [];
    uploadedFileId.value = ''; // 清空文件ID
  }

  // 提交表单
  async function handleSubmit() {
    if (isView.value) {
      closeModal();
      return;
    }

    try {
      const values = await validate();

      // 验证文件是否已上传（仅新建时必须，编辑时可选）
      if (!isEdit.value && !uploadedFileId.value) {
        createMessage.warning('请先上传红头模板文件');
        return;
      }

      // 构建提交数据
      const formData: any = {
        headerName: values.headerName,
        docClassType: values.docClassType,
        status: values.status,
      };

      // 添加文件ID（如果有上传文件）
      if (uploadedFileId.value) {
        formData.attachId = uploadedFileId.value;
      }

      console.log('提交的表单数据:', formData);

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

  // 加载字典数据
  async function loadDictionaryData() {
    try {
      // 加载应用范围字典
      const typeList = await baseStore.getDictionaryData(DOC_CLASS_TYPE_DICT_CODE);
      docClassTypeOptions.value = Array.isArray(typeList) ? typeList : [];
      console.log('[红头模板表单] 应用范围字典加载成功:', docClassTypeOptions.value);

      // 加载是否有效字典
      const statusList = await baseStore.getDictionaryData(ENABLE_OR_DISABLE_DICT_CODE);
      enableOrDisableOptions.value = Array.isArray(statusList) ? statusList : [];
      console.log('[红头模板表单] 是否有效字典加载成功:', enableOrDisableOptions.value);
    } catch (error) {
      console.error('[红头模板表单] 字典加载失败:', error);
    }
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
