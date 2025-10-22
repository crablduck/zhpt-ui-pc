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
  import { getDispatchInfoApi, createDispatchApi, updateDispatchApi } from '/@/api/system/dispatch';

  defineOptions({ name: 'DispatchForm' });

  const emit = defineEmits(['success', 'register']);
  const { createMessage } = useMessage();

  const isUpdate = ref(false);
  const rowId = ref('');

  const formSchemas: FormSchema[] = [
    { field: 'title', label: '公文标题', component: 'Input', required: true },
    { field: 'urgency', label: '缓急程度', component: 'Select', required: true },
    { field: 'draftDept', label: '拟稿部门', component: 'Input', required: true },
    { field: 'draftUser', label: '拟稿人', component: 'Input', required: true },
    { field: 'docNo', label: '文号', component: 'Input' },
    { field: 'content', label: '正文', component: 'Editor', required: true },
    { field: 'attachment', label: '附件', component: 'Upload' },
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