<template>
  <BasicPopup
    v-bind="$attrs"
    @register="registerPopup"
    :title="getTitle"
    :width="800"
    showOkBtn
    @ok="handleSubmit"
  >
    <BasicForm @register="registerForm" />
  </BasicPopup>
</template>

<script lang="ts" setup>
import { computed, unref, ref } from 'vue';
import { BasicPopup, usePopupInner } from '/@/components/Popup';
import { BasicForm, useForm } from '/@/components/Form';
import { useMessage } from '/@/hooks/web/useMessage';
import { saveTemplateApi, getTemplateDetailApi } from '/@/api/system/template';

defineOptions({ name: 'TemplateForm' });

const emit = defineEmits(['success', 'register']);
const { createMessage } = useMessage();

const isUpdate = ref(false);
const rowId = ref('');

// 表单配置
const [registerForm, { setFieldsValue, updateSchema, resetFields, validate }] = useForm({
  labelWidth: 120,
  schemas: [
    {
      field: 'moduleCode',
      label: '模块代码',
      component: 'Input',
      required: true,
      componentProps: {
        placeholder: '请输入模块代码',
      },
    },
    {
      field: 'moduleName',
      label: '模块名称',
      component: 'Input',
      required: true,
      componentProps: {
        placeholder: '请输入模块名称',
      },
    },
    {
      field: 'hasValidityPeriod',
      label: '是否设置有限期',
      component: 'Radio',
      required: true,
      componentProps: {
        options: [
          { id: true, fullName: '是' },
          { id: false, fullName: '否' },
        ],
      },
    },
    {
      field: 'canModifyPublishTime',
      label: '发布时间是否可修改',
      component: 'Radio',
      required: true,
      componentProps: {
        options: [
          { id: true, fullName: '是' },
          { id: false, fullName: '否' },
        ],
      },
    },
    {
      field: 'hasPushMessage',
      label: '是否发送推送消息',
      component: 'Radio',
      required: true,
      componentProps: {
        options: [
          { id: true, fullName: '是' },
          { id: false, fullName: '否' },
        ],
      },
    },
    {
      field: 'hasSms',
      label: '是否设置发短信',
      component: 'Radio',
      required: true,
      componentProps: {
        options: [
          { id: true, fullName: '是' },
          { id: false, fullName: '否' },
        ],
      },
    },
    {
      field: 'hasWorkflow',
      label: '是否启用流程',
      component: 'Radio',
      required: true,
      componentProps: {
        options: [
          { id: true, fullName: '是' },
          { id: false, fullName: '否' },
        ],
      },
    },
    {
      field: 'workflowName',
      label: '流程名称',
      component: 'Select',
      componentProps: {
        placeholder: '请选择流程名称',
        allowClear: true,
        options: [
          { id: 'approval', fullName: '审批流程' },
          { id: 'publish', fullName: '发布流程' },
          { id: 'review', fullName: '审核流程' },
        ],
      },
      ifShow: ({ values }) => !!values.hasWorkflow,
    },
  ],
  showActionButtonGroup: false,
  actionColOptions: {
    span: 23,
  },
});

const [registerPopup, { setPopupProps, closePopup }] = usePopupInner(async (data) => {
  resetFields();
  setPopupProps({ confirmLoading: false });
  isUpdate.value = !!data?.isUpdate;

  if (unref(isUpdate)) {
    rowId.value = data.record.id;
    setFieldsValue({
      ...data.record,
    });
  } else {
    // 新建时设置默认值
    setFieldsValue({
      hasValidityPeriod: true,
      hasSms: false,
      canModifyPublishTime: true,
      hasPushMessage: true,
      hasWorkflow: false,
    });
  }
});


const getTitle = computed(() => (!unref(isUpdate) ? '新建模板' : '编辑模板'));

async function handleSubmit() {
  try {
    const values = await validate();
    setPopupProps({ confirmLoading: true });
    
    const params = {
      ...values,
      id: unref(isUpdate) ? rowId.value : undefined,
    };

    await saveTemplateApi(params);
    createMessage.success(unref(isUpdate) ? '编辑成功' : '新建成功');
    closePopup();
    emit('success');
  } catch (error) {
    createMessage.error('操作失败');
  } finally {
    setPopupProps({ confirmLoading: false });
  }
}
</script>
