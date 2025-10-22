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
import { createBulletinConfigApi, updateBulletinConfigApi, getBulletinConfigInfoApi } from '/@/api/system/bulletinConfig';
import type { BulletinConfigCrForm, BulletinConfigUpForm } from '/@/api/system/bulletinConfig';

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
      field: 'modCode',
      label: '模块代码',
      component: 'Input',
      required: false,
      componentProps: {
        placeholder: '请输入模块代码',
      },
    },
    {
      field: 'modName',
      label: '模块名称',
      component: 'Input',
      required: true,
      componentProps: {
        placeholder: '请输入模块名称',
      },
    },
    {
      field: 'isLimit',
      label: '是否设置有限期',
      component: 'Radio',
      required: true,
      componentProps: {
        options: [
          { id: 1, fullName: '是' },
          { id: 0, fullName: '否' },
        ],
      },
    },
    {
      field: 'isEditTimer',
      label: '发布时间是否可修改',
      component: 'Radio',
      required: true,
      componentProps: {
        options: [
          { id: 1, fullName: '是' },
          { id: 0, fullName: '否' },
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
      field: 'isSms',
      label: '是否设置发短信',
      component: 'Radio',
      required: true,
      componentProps: {
        options: [
          { id: 1, fullName: '是' },
          { id: 0, fullName: '否' },
        ],
      },
    },
    {
      field: 'enableFlow',
      label: '是否启用流程',
      component: 'Radio',
      required: true,
      componentProps: {
        options: [
          { id: 1, fullName: '是' },
          { id: 0, fullName: '否' },
        ],
      },
    },
    {
      field: 'flowTemplateId',
      label: '流程模板',
      component: 'FlowSelector',
      componentProps: {
        placeholder: '请选择流程模板',
        onChange: (value, item) => {
          // 同时设置流程模板ID和名称
          setFieldsValue({
            flowTemplateId: value,
            flowTemplateName: item.fullName,
          });
        },
      },
      ifShow: ({ values }) => values.enableFlow == 1,
    },
    {
      field: 'flowTemplateName',
      label: '流程模板名称',
      component: 'Input',
      ifShow: false, // 隐藏字段，用于存储流程模板名称
    },
    {
      field: 'enabledMark',
      label: '启用状态',
      component: 'Radio',
      required: true,
      componentProps: {
        options: [
          { id: 1, fullName: '启用' },
          { id: 0, fullName: '禁用' },
        ],
      },
    },
    {
      field: 'sortCode',
      label: '排序码',
      component: 'InputNumber',
      componentProps: {
        placeholder: '请输入排序码',
        min: 0,
      },
    },
    {
      field: 'description',
      label: '描述',
      component: 'InputTextArea',
      componentProps: {
        placeholder: '请输入描述',
        rows: 3,
      },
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
    try {
      const detail = await getBulletinConfigInfoApi(data.record.id);
      
      // 检查数据结构，确保正确处理响应格式
      const formData = detail && detail.data ? detail.data : detail;
      
      // 构建要设置到表单的数据对象
      const formValues = {
        ...formData,
        // 确保流程模板名称也能正确设置
        flowTemplateName: formData.flowTemplateName || '',
      };
      
      // 逐个字段设置，确保每个字段都能正确设置
      const fieldsToSet = {};
      Object.keys(formValues).forEach(key => {
        if (formValues[key] !== undefined && formValues[key] !== null) {
          fieldsToSet[key] = formValues[key];
        }
      });
      
      setFieldsValue(fieldsToSet);
    } catch (error) {
      console.error('获取详情数据失败:', error);
      createMessage.error('获取详情数据失败，请重试');
    }
  } else {
    // 新建时设置默认值
    setFieldsValue({
      isLimit: 0,
      isSms: 0,
      isEditTimer: 1,
      hasPushMessage: true,
      enableFlow: 0,
      enabledMark: 1,
      sortCode: 0,
    });
  }
});


const getTitle = computed(() => (!unref(isUpdate) ? '新建模板' : '编辑模板'));

async function handleSubmit() {
  try {
    const values = await validate();
    setPopupProps({ confirmLoading: true });
    
    // 转换布尔值为数字
    const formData = {
      ...values,
      isLimit: values.isLimit === 1 ? 1 : 0,
      isSms: values.isSms === 1 ? 1 : 0,
      isEditTimer: values.isEditTimer === 1 ? 1 : 0,
      enableFlow: values.enableFlow === 1 ? 1 : 0,
      enabledMark: values.enabledMark === 1 ? 1 : 0,
      hasPushMessage: values.hasPushMessage ? true : false,
    };

    if (unref(isUpdate)) {
      const updateData: BulletinConfigUpForm = {
        ...formData,
        modName: formData.modName,
      };
      await updateBulletinConfigApi(rowId.value, updateData);
    } else {
      const createData: BulletinConfigCrForm = {
        ...formData,
        modName: formData.modName,
      };
      await createBulletinConfigApi(createData);
    }
    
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
