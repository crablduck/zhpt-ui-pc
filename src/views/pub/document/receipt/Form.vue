<template>
  <BasicPopup
    v-bind="$attrs"
    @register="registerPopup"
    :title="getTitle"
    :width="1200"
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
  import { getReceiptInfoApi, createReceiptApi, updateReceiptApi } from '../../../../api/pub/document/receipt';

  defineOptions({ name: 'ReceiptForm' });

  const emit = defineEmits(['success', 'register', 'reload']);
  const { createMessage } = useMessage();

  const isUpdate = ref(false);
  const rowId = ref('');

  const formSchemas: FormSchema[] = [
    // 第一行
    { 
      field: 'docNo', 
      label: '收文编号', 
      component: 'Input', 
      required: true,
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入收文编号'
      }
    },
    { 
      field: 'urgency', 
      label: '缓急程度', 
      component: 'Select', 
      required: true,
      colProps: { span: 8 },
      componentProps: {
        options: [
          { label: '特急', value: 'urgent' },
          { label: '加急', value: 'important' },
          { label: '平急', value: 'normal' },
          { label: '一般', value: 'general' },
        ],
        placeholder: '请选择'
      }
    },
    { 
      field: 'securityLevel', 
      label: '密级', 
      component: 'Select',
      colProps: { span: 8 },
      componentProps: {
        options: [
          { label: '无', value: 'none' },
          { label: '秘密', value: 'secret' },
          { label: '机密', value: 'confidential' },
          { label: '绝密', value: 'top_secret' },
        ],
        placeholder: '请选择'
      }
    },

    // 第二行
    { 
      field: 'senderUnit', 
      label: '来文单位', 
      component: 'Select', 
      required: true,
      colProps: { span: 8 },
      componentProps: {
        options: [
          { label: '院内', value: 'internal' },
          { label: '院外', value: 'external' },
        ],
        placeholder: '请选择'
      }
    },
    { 
      field: 'docUnit', 
      label: '文件字号', 
      component: 'Input',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入文件字号'
      }
    },
    { 
      field: 'docType', 
      label: '文种', 
      component: 'Select',
      required: true,
      colProps: { span: 8 },
      componentProps: {
        options: [
          { label: '通知', value: 'notice' },
          { label: '通报', value: 'bulletin' },
          { label: '决定', value: 'decision' },
          { label: '公告', value: 'announcement' },
          { label: '函', value: 'letter' },
          { label: '会议纪要', value: 'minutes' },
          { label: '报告', value: 'report' },
          { label: '请示', value: 'request' },
        ],
        placeholder: '请选择'
      }
    },

    // 第三行
    { 
      field: 'receiveDate', 
      label: '收文日期', 
      component: 'DatePicker',
      colProps: { span: 8 },
      componentProps: {
        showTime: true,
        format: 'YYYY/MM/DD HH:mm:ss',
        placeholder: '请选择收文日期',
        valueFormat: 'YYYY-MM-DD HH:mm:ss'
      }
    },
    { 
      field: 'registrar', 
      label: '登记人', 
      component: 'Input',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '系统管理员',
        disabled: true
      }
    },
    { 
      field: 'handleDeadline', 
      label: '办理期限', 
      component: 'DatePicker',
      colProps: { span: 8 },
      componentProps: {
        showTime: true,
        format: 'YYYY/MM/DD HH:mm:ss',
        placeholder: '请选择办理期限',
        valueFormat: 'YYYY-MM-DD HH:mm:ss'
      }
    },

    // 第四行
    { 
      field: 'docIdentifier', 
      label: '办阅件标识', 
      component: 'Radio',
      required: true,
      colProps: { span: 8 },
      componentProps: {
        options: [
          { id: 'handle', fullName: '办件' },
          { id: 'read', fullName: '阅件' },
        ]
      },
      defaultValue: 'handle'
    },
    { 
      field: 'mainDepartment', 
      label: '主办科室', 
      component: 'Select',
      colProps: { span: 8 },
      componentProps: {
        options: [],
        placeholder: '请选择'
      }
    },
    { 
      field: 'assistDepartment', 
      label: '协办科室', 
      component: 'Select',
      colProps: { span: 8 },
      componentProps: {
        mode: 'multiple',
        options: [],
        placeholder: '请选择'
      }
    },

    // 第五行
    { 
      field: 'docCategory', 
      label: '公文类型', 
      component: 'Select',
      colProps: { span: 8 },
      componentProps: {
        options: [
          { label: '公文', value: 'official' },
          { label: '信函', value: 'letter' },
          { label: '会议纪要', value: 'minutes' },
        ],
        placeholder: '请选择'
      }
    },
    { 
      field: 'docCopies', 
      label: '来文份数', 
      component: 'InputNumber',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入',
        min: 0,
        style: { width: '100%' }
      }
    },
    { 
      field: 'pageCount', 
      label: '页数', 
      component: 'InputNumber',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入',
        min: 0,
        style: { width: '100%' }
      }
    },

    // 来文标题
    { 
      field: 'title', 
      label: '来文标题', 
      component: 'Input', 
      required: true,
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请输入来文标题',
        type: 'textarea',
        rows: 2
      }
    },

    // 摘要
    { 
      field: 'summary', 
      label: '摘要', 
      component: 'Input',
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请输入摘要',
        type: 'textarea',
        rows: 3
      }
    },

    // 正文上传
    { 
      field: 'content', 
      label: '正文', 
      component: 'UploadFile',
      required: true,
      colProps: { span: 24 },
      componentProps: {
        maxCount: 1,
        accept: '.ofd,.pdf,.doc,.docx,.xls,.xlsx',
        buttonText: '正文上传',
        tip: '格式要求:仅支持ofd/pdf/word/xlsx格式文件'
      }
    },

    // 附件上传
    { 
      field: 'attachment', 
      label: '附件', 
      component: 'UploadFile',
      colProps: { span: 24 },
      componentProps: {
        maxCount: 10,
        accept: '*',
        buttonText: '附件上传',
        tip: '格式要求:支持所有类型文件'
      }
    },

    // 第六行
    { 
      field: 'isArchived', 
      label: '是否存档', 
      component: 'Radio',
      colProps: { span: 8 },
      componentProps: {
        options: [
          { id: true, fullName: '是' },
          { id: false, fullName: '否' },
        ]
      },
      defaultValue: false
    },
    { 
      field: 'retentionPeriod', 
      label: '保管期限', 
      component: 'Select',
      colProps: { span: 8 },
      componentProps: {
        options: [
          { label: '永久', value: 'permanent' },
          { label: '30年', value: '30years' },
          { label: '10年', value: '10years' },
        ],
        placeholder: '请选择'
      }
    },
    { 
      field: 'archiveDegree', 
      label: '归档年度', 
      component: 'Select',
      colProps: { span: 8 },
      componentProps: {
        options: [
          { label: '2025', value: '2025' },
          { label: '2024', value: '2024' },
          { label: '2023', value: '2023' },
        ],
        placeholder: '请选择'
      }
    },

    // 第七行
    { 
      field: 'category', 
      label: '所属分类', 
      component: 'Select',
      colProps: { span: 8 },
      componentProps: {
        options: [],
        placeholder: '请选择'
      }
    },
    { 
      field: 'archiveNo', 
      label: '件号', 
      component: 'Input',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入件号'
      }
    },
    { 
      field: 'archivePath', 
      label: '存档目录', 
      component: 'Input',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '公文归档 - 收文  >10月份收文  ...',
        disabled: true
      }
    },
  ];

  const [registerForm, { setFieldsValue, resetFields, validate }] = useForm({
    labelWidth: 100,
    schemas: formSchemas,
    showActionButtonGroup: false,
    baseColProps: { span: 24 },
  });

  const [registerPopup, { setPopupProps, closePopup }] = usePopupInner(async (data) => {
    resetFields();
    setPopupProps({ confirmLoading: false });
    isUpdate.value = !!data?.isUpdate;

    if (unref(isUpdate)) {
      rowId.value = data.record.id;
      const res: any = await getReceiptInfoApi(rowId.value);
      if (res && res.data) {
        setFieldsValue(res.data);
      }
    }
  });

  const getTitle = computed(() => (!unref(isUpdate) ? '收文登记' : '编辑收文'));

  async function handleSubmit() {
    try {
      const values = await validate();
      setPopupProps({ confirmLoading: true });
      if (unref(isUpdate)) {
        await updateReceiptApi(rowId.value, values);
      } else {
        await createReceiptApi(values);
      }
      closePopup();
      emit('reload');
      createMessage.success('操作成功');
    } finally {
      setPopupProps({ confirmLoading: false });
    }
  }
</script>


