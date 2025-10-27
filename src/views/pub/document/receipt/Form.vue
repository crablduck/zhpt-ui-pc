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
  import { upload } from '../../../../api/common';
  import { getDictionaryDataSelector } from '../../../../api/systemData/dictionary';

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
      label: '紧急程度', 
      component: 'ApiSelect', 
      required: true,
      colProps: { span: 8 },
      componentProps: {
        api: () => getDictionaryDataSelector('OADocUrgent'),
        labelField: 'fullName',
        valueField: 'id',
        placeholder: '请选择紧急程度'
      }
    },
    { 
      field: 'securityLevel', 
      label: '秘级', 
      component: 'ApiSelect',
      colProps: { span: 8 },
      componentProps: {
        api: () => getDictionaryDataSelector('OaDocSecurity'),
        labelField: 'fullName',
        valueField: 'id',
        placeholder: '请选择秘级'
      }
    },

    // 第二行
    { 
      field: 'senderUnit', 
      label: '来文单位', 
      component: 'Input', 
      required: true,
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入来文单位'
      }
    },
    { 
      field: 'senderUnitContact', 
      label: '来文单位联系人', 
      component: 'Input',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入来文单位联系人'
      }
    },
    { 
      field: 'docUnit', 
      label: '文字号', 
      component: 'Input',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入文字号'
      }
    },

    // 第三行
    { 
      field: 'docType', 
      label: '公文类型', 
      component: 'ApiSelect',
      required: true,
      colProps: { span: 8 },
      componentProps: {
        api: () => getDictionaryDataSelector('OaDocType'),
        labelField: 'fullName',
        valueField: 'id',
        placeholder: '请选择公文类型'
      }
    },

    { 
      field: 'docCopies', 
      label: '打印份数', 
      component: 'InputNumber',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入打印份数',
        min: 0,
        style: { width: '100%' }
      }
    },

    // 第四行
    { 
      field: 'receiveDate', 
      label: '收文时间', 
      component: 'DatePicker',
      colProps: { span: 8 },
      componentProps: {
        showTime: true,
        format: 'YYYY-MM-DD HH:mm:ss',
        placeholder: '请选择收文时间',
        valueFormat: 'YYYY-MM-DD HH:mm:ss'
      }
    },
    { 
      field: 'registrar', 
      label: '登记人', 
      component: 'Input',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '自动获取当前用户',
        disabled: true
      }
    },
    { 
      field: 'registTime', 
      label: '登记时间', 
      component: 'DatePicker',
      colProps: { span: 8 },
      componentProps: {
        showTime: true,
        format: 'YYYY-MM-DD HH:mm:ss',
        placeholder: '自动获取当前时间',
        valueFormat: 'YYYY-MM-DD HH:mm:ss',
        disabled: true
      }
    },

    // 第五行
    { 
      field: 'registrarDept', 
      label: '登记部门', 
      component: 'ApiTreeSelect',
      colProps: { span: 8 },
      componentProps: {
        api: () => Promise.resolve([]), // TODO: 接入部门选择器
        placeholder: '请选择登记部门'
      }
    },
    { 
      field: 'dutyDept', 
      label: '责任科室', 
      component: 'ApiTreeSelect',
      colProps: { span: 8 },
      componentProps: {
        api: () => Promise.resolve([]), // TODO: 接入部门选择器
        placeholder: '请选择责任科室'
      }
    },
    { 
      field: 'handleDeadline', 
      label: '办理期限', 
      component: 'DatePicker',
      colProps: { span: 8 },
      componentProps: {
        showTime: true,
        format: 'YYYY-MM-DD HH:mm:ss',
        placeholder: '请选择办理期限',
        valueFormat: 'YYYY-MM-DD HH:mm:ss'
      }
    },

    // 第六行
    { 
      field: 'docIdentifier', 
      label: '文件标识', 
      component: 'Radio',
      colProps: { span: 8 },
      componentProps: {
        options: [
          { label: '办件', value: '办件' },
          { label: '阅件', value: '阅件' },
        ]
      },
      defaultValue: '办件'
    },
    { 
      field: 'mainDepartment', 
      label: '主办科室', 
      component: 'ApiTreeSelect',
      colProps: { span: 8 },
      componentProps: {
        api: () => Promise.resolve([]), // TODO: 接入部门选择器
        placeholder: '请选择主办科室'
      }
    },
    { 
      field: 'assistDepartment', 
      label: '协办科室', 
      component: 'ApiTreeSelect',
      colProps: { span: 8 },
      componentProps: {
        multiple: true,
        api: () => Promise.resolve([]), // TODO: 接入部门选择器
        placeholder: '请选择协办科室'
      }
    },

    // 第七行
    { 
      field: 'docCategory', 
      label: '公文分类', 
      component: 'ApiSelect',
      colProps: { span: 8 },
      componentProps: {
        api: () => Promise.resolve([
          { label: '行政发文', value: '行政发文' },
          { label: '党委发文', value: '党委发文' },
          { label: '行政办公室', value: '行政办公室' },
        ]),
        placeholder: '请选择公文分类'
      }
    },
    { 
      field: 'pageCount', 
      label: '总页数', 
      component: 'InputNumber',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入总页数',
        min: 0,
        style: { width: '100%' }
      }
    },
    { 
      field: 'accomplishTiming', 
      label: '完成时限', 
      component: 'Input',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入完成时限'
      }
    },

    // 公文标题
    { 
      field: 'title', 
      label: '公文标题', 
      component: 'Input', 
      required: true,
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请输入公文标题',
        type: 'textarea',
        rows: 2
      }
    },

    // 备注
    { 
      field: 'remark', 
      label: '备注', 
      component: 'Input',
      colProps: { span: 24 },
      componentProps: {
        placeholder: '请输入备注',
        type: 'textarea',
        rows: 3
      }
    },

    // 正文上传
    { 
      field: 'content', 
      label: '公文正文', 
      component: 'Upload',
      required: true,
      colProps: { span: 24 },
      componentProps: {
        maxCount: 1,
        accept: '.ofd,.pdf,.doc,.docx',
        api: upload,
        buttonText: '正文上传',
        helpText: '格式要求:仅支持ofd/pdf/word格式文件'
      }
    },

    // 附件上传
    { 
      field: 'attachment', 
      label: '公文附件', 
      component: 'Upload',
      colProps: { span: 24 },
      componentProps: {
        maxCount: 10,
        accept: '*',
        api: upload,
        buttonText: '附件上传',
        helpText: '格式要求:支持所有类型文件'
      }
    },

    // 第八行 - 归档相关
    { 
      field: 'isArchived', 
      label: '存档状态', 
      component: 'Radio',
      colProps: { span: 8 },
      componentProps: {
        options: [
          { label: '要存档', value: 1 },
          { label: '不存档', value: 2 },
        ]
      },
      defaultValue: 2
    },
    { 
      field: 'retentionPeriod', 
      label: '保管期限', 
      component: 'ApiSelect',
      colProps: { span: 8 },
      componentProps: {
        api: () => Promise.resolve([]), // TODO: 接入字典接口
        placeholder: '请选择保管期限'
      }
    },
    { 
      field: 'bjStatus', 
      label: '办结状态', 
      component: 'Radio',
      colProps: { span: 8 },
      componentProps: {
        options: [
          { label: '完结', value: 1 },
          { label: '未完结', value: 2 },
        ]
      },
      defaultValue: 2
    },

    // 第九行
    { 
      field: 'category', 
      label: '所属分类', 
      component: 'ApiTreeSelect',
      colProps: { span: 8 },
      componentProps: {
        api: () => Promise.resolve([]), // TODO: 接入分类选择器
        placeholder: '请选择所属分类'
      }
    },
    { 
      field: 'archiveNo', 
      label: '全宗号', 
      component: 'Input',
      colProps: { span: 8 },
      componentProps: {
        placeholder: '请输入全宗号'
      }
    },
    { 
      field: 'archiveDegree', 
      label: '归档年度', 
      component: 'ApiSelect',
      colProps: { span: 8 },
      componentProps: {
        api: () => {
          const currentYear = new Date().getFullYear();
          const years = [];
          for (let i = 0; i < 10; i++) {
            const year = (currentYear - i).toString();
            years.push({ label: year, value: year });
          }
          return Promise.resolve(years);
        },
        placeholder: '请选择归档年度'
      }
    },

    // 第十行
    { 
      field: 'archivePath', 
      label: '存档目录', 
      component: 'ApiTreeSelect',
      colProps: { span: 24 },
      componentProps: {
        api: () => Promise.resolve([]), // TODO: 接入存档目录选择器
        placeholder: '请选择存档目录'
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


