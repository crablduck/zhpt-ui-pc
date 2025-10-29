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

      <!-- 文件上传/预览 -->
      <div class="upload-wrapper">
        <div class="upload-label">模板文件：<span class="required" v-if="!isView">*</span></div>
        <div class="upload-container">
          <FileManager
            v-model:value="attachmentList"
            type="annex"
            :limit="1"
            :maxSize="10"
            accept=".doc,.docx,.pdf"
            buttonText="上传文件"
            tipText="支持 Word、PDF 格式，文件大小不超过10MB，仅支持上传1个文件"
            :showPreview="true"
            :showDownload="true"
            :showDelete="!isView"
            :showUploadButton="!isView"
            :enableOfficePreview="true"
            :disabled="isView"
          />
        </div>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, nextTick } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { FileManager } from '/@/components/FileManager';
  import { useMessage } from '/@/hooks/web/useMessage';
  import type { TemplateRecord } from './types';
  import { DOC_CLASS_TYPE_DICT_CODE, ENABLE_OR_DISABLE_DICT_CODE, TEMPLATE_TYPE_DICT_CODE } from './types';
  import { createRedTempApi, updateRedTempApi, getRedTempDetailApi } from '/@/api/pub/document/redTemp';
  import { useBaseStore } from '/@/store/modules/base';

  const emit = defineEmits(['refresh', 'register']);

  const { createMessage } = useMessage();
  const baseStore = useBaseStore();

  const isEdit = ref(false);
  const isView = ref(false);
  const attachmentList = ref<any[]>([]); // 使用 FileManager 的附件列表
  const currentRecord = ref<TemplateRecord | null>(null);

  // 模板类型选项（从字典获取）
  const templateTypeOptions = ref<any[]>([]);
  // 应用范围选项（从字典获取）
  const docClassTypeOptions = ref<any[]>([]);
  // 是否有效选项（从字典获取）
  const enableOrDisableOptions = ref<any[]>([]);

  // 表单配置
  const formSchema: FormSchema[] = [
    {
      field: 'headerName',
      label: '模板名称',
      component: 'Input',
      required: true,
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请输入模板名称',
        disabled: computed(() => isView.value),
      },
    },
    {
      field: 'tempType',
      label: '模板类型',
      component: 'Select',
      required: true,
      colProps: { span: 24 },
      componentProps: computed(() => ({
        placeholder: '请选择模板类型',
        options: templateTypeOptions.value,
        fieldNames: { label: 'fullName', value: 'enCode' },
        disabled: isView.value,
      })),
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
    attachmentList.value = []; // 重置附件列表

    isEdit.value = data?.isEdit || false;
    isView.value = data?.isView || false;
    currentRecord.value = data?.record || null;

    // 加载字典数据
    await loadDictionaryData();

    setModalProps({
      confirmLoading: false,
      okButtonProps: { disabled: isView.value },
    });

    // 如果是编辑或查看模式，调用详情接口获取完整数据
    if (data?.record?.id) {
      try {
        setModalProps({ loading: true });
        
        // 调用详情接口
        const respond = await getRedTempDetailApi(data.record.id);
        const detailData = respond?.data;
        
        if (detailData) {
          currentRecord.value = detailData as unknown as TemplateRecord;
          
          await nextTick();
          
          // 设置表单值
          setFieldsValue({
            headerName: detailData.headerName,
            tempType: detailData.tempType || '1', // 默认为红头模板
            docClassType: detailData.docClassType,
            status: detailData.status,
          });

          // 如果有附件对象，构建 FileManager 需要的数据格式
          if (detailData.attachmentObj) {
            const attachment = detailData.attachmentObj;
            attachmentList.value = [{
              fileId: attachment.id,
              name: attachment.originalFilename || attachment.fileName,
              fileName: attachment.originalFilename || attachment.fileName,
              fileExtension: attachment.ext?.toLowerCase() || '',
              fileSize: attachment.size,
              filePath: attachment.path ? `${attachment.path}${attachment.fileName}` : '',
              url: '',
            }];
          }
        }
      } catch (error) {
        console.error('获取详情失败:', error);
        createMessage.error('获取详情失败');
      } finally {
        setModalProps({ loading: false });
      }
    } else {
      // 新建时的默认值
      setFieldsValue({});
    }
  });

  const getTitle = computed(() => {
    if (isView.value) return '查看红头模板';
    return isEdit.value ? '编辑红头模板' : '新建红头模板';
  });

  // 提交表单
  async function handleSubmit() {
    if (isView.value) {
      closeModal();
      return;
    }

    try {
      const values = await validate();

      // 验证文件是否已上传（仅新建时必须，编辑时可选）
      if (!isEdit.value && attachmentList.value.length === 0) {
        createMessage.warning('请先上传红头模板文件');
        return;
      }

      // 构建提交数据
      const formData: any = {
        headerName: values.headerName,
        tempType: values.tempType,
        docClassType: values.docClassType,
        status: values.status,
      };

      // 添加文件ID（如果有上传文件）
      if (attachmentList.value.length > 0) {
        formData.attachId = attachmentList.value[0].fileId;
      }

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
      // 加载模板类型字典
      const templateTypeList = await baseStore.getDictionaryData(TEMPLATE_TYPE_DICT_CODE);
      templateTypeOptions.value = Array.isArray(templateTypeList) ? templateTypeList : [];

      // 加载应用范围字典
      const typeList = await baseStore.getDictionaryData(DOC_CLASS_TYPE_DICT_CODE);
      docClassTypeOptions.value = Array.isArray(typeList) ? typeList : [];

      // 加载是否有效字典
      const statusList = await baseStore.getDictionaryData(ENABLE_OR_DISABLE_DICT_CODE);
      enableOrDisableOptions.value = Array.isArray(statusList) ? statusList : [];
    } catch (error) {
      console.error('字典加载失败:', error);
    }
  }
</script>

<style lang="less" scoped>
  .template-form-wrapper {
    padding: 16px 0;
  }

  .upload-wrapper {
    margin-top: 16px;
  }

  .upload-label {
    margin-bottom: 8px;
    font-weight: 500;
    color: rgba(0, 0, 0, 0.85);

    .required {
      color: #ff4d4f;
      margin-left: 4px;
    }
  }
</style>
