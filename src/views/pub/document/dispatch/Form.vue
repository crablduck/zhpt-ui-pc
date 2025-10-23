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
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getDispatchInfoApi, createDispatchApi, updateDispatchApi } from '../../../../api/pub/document/dispatch';

  defineOptions({ name: 'DispatchForm' });

  const emit = defineEmits(['success', 'register']);
  const { createMessage } = useMessage();

  const isUpdate = ref(false);
  const rowId = ref('');

  const formSchemas: FormSchema[] = [
    { 
      field: 'title', 
      label: '公文标题', 
      component: 'Input', 
      required: true,
      componentProps: {
        placeholder: '请输入公文标题'
      }
    },
    { 
      field: 'urgency', 
      label: '缓急程度', 
      component: 'Select', 
      required: true,
      componentProps: {
        options: [
          { label: '特急', value: 'urgent' },
          { label: '加急', value: 'important' },
          { label: '平急', value: 'normal' },
          { label: '一般', value: 'general' },
        ],
        placeholder: '请选择缓急程度'
      }
    },
    { 
      field: 'draftDept', 
      label: '拟稿部门', 
      component: 'Input', 
      required: true,
      componentProps: {
        placeholder: '请输入拟稿部门'
      }
    },
    { 
      field: 'draftUser', 
      label: '拟稿人', 
      component: 'Input', 
      required: true,
      componentProps: {
        placeholder: '请输入拟稿人'
      }
    },
    { 
      field: 'docNo', 
      label: '文号', 
      component: 'Input',
      componentProps: {
        placeholder: '请输入文号'
      }
    },
    { 
      field: 'docType', 
      label: '公文类型', 
      component: 'Select', 
      required: true,
      componentProps: {
        options: [
          { label: '通知', value: 'notice' },
          { label: '通报', value: 'bulletin' },
          { label: '决定', value: 'decision' },
          { label: '公告', value: 'announcement' },
          { label: '通告', value: 'circular' },
          { label: '意见', value: 'opinion' },
          { label: '函', value: 'letter' },
          { label: '会议纪要', value: 'minutes' },
        ],
        placeholder: '请选择公文类型'
      }
    },
    { 
      field: 'content', 
      label: '正文', 
      component: 'Editor', 
      required: true,
      componentProps: {
        placeholder: '请输入公文正文内容'
      }
    },
    { 
      field: 'attachment', 
      label: '附件', 
      component: 'Upload',
      componentProps: {
        maxCount: 10,
        accept: '.doc,.docx,.pdf,.xls,.xlsx,.ppt,.pptx,.txt,.jpg,.jpeg,.png,.gif',
        placeholder: '支持上传多种格式文件，最多10个'
      }
    },
    { 
      field: 'remark', 
      label: '备注', 
      component: 'InputTextArea',
      componentProps: {
        placeholder: '请输入备注信息',
        rows: 3
      }
    },
  ];

  const [registerForm, { setFieldsValue, resetFields, validate }] = useForm({
    labelWidth: 120,
    schemas: formSchemas,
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
      const res = await getDispatchInfoApi(rowId.value);
      setFieldsValue(res.data);
    }
  });

  const getTitle = computed(() => (!unref(isUpdate) ? '起草公文' : '编辑公文'));

  async function handleSubmit() {
    try {
      const values = await validate();
      setPopupProps({ confirmLoading: true });
      if (unref(isUpdate)) {
        await updateDispatchApi(rowId.value, values);
      } else {
        await createDispatchApi(values);
      }
      closePopup();
      emit('success');
      createMessage.success('操作成功');
    } finally {
      setPopupProps({ confirmLoading: false });
    }
  }
</script>