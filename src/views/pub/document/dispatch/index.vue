<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd()">起草公文</a-button>
          <a-button type="primary" ghost preIcon="icon-zhpt icon-zhpt-archive" @click="handleArchive" :disabled="!hasSelected">归档</a-button>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>
    <Form @register="registerForm" @reload="reload" />
    <View @register="registerView" />
    <FlowInfo @register="registerFlowInfo" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem, FormSchema } from '/@/components/Table';
  import { usePopup } from '/@/components/Popup';
  import { getDispatchListApi, deleteDispatchApi, archiveDispatchApi } from '../../../../api/pub/document/dispatch';
  import Form from './Form.vue';
  import View from './View.vue';
  import FlowInfo from './FlowInfo.vue';

  defineOptions({ name: 'DispatchManagement' });

  const [registerForm, { openPopup: openFormPopup }] = usePopup();
  const [registerView, { openPopup: openViewPopup }] = usePopup();
  const [registerFlowInfo, { openPopup: openFlowInfoPopup }] = usePopup();

  const selectedRowKeys = ref<string[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);

  const columns: BasicColumn[] = [
    { title: '公文标题', dataIndex: 'title', ellipsis: true, width: 200 },
    { 
      title: '起草时间', 
      dataIndex: 'draftTime', 
      width: 160,
      customRender: ({ text }) => {
        if (!text) return '-';
        return new Date(text).toLocaleString('zh-CN');
      }
    },
    { title: '文号', dataIndex: 'docNo', width: 140 },
    { 
      title: '缓急程度', 
      dataIndex: 'urgency', 
      width: 90,
      customRender: ({ text }) => {
        const urgencyMap = {
          'urgent': '特急',
          'important': '加急', 
          'normal': '平急',
          'general': '一般'
        };
        return urgencyMap[text] || text;
      }
    },
    { title: '拟稿部门', dataIndex: 'draftDept', width: 110 },
    { title: '拟稿人', dataIndex: 'draftUser', width: 90 },
    { 
      title: '公文状态', 
      dataIndex: 'status', 
      width: 90,
      customRender: ({ text }) => {
        const statusMap = {
          'draft': '草稿',
          'published': '已发布',
          'reviewing': '审核中',
          'rejected': '已退回'
        };
        return statusMap[text] || text;
      }
    },
    { 
      title: '流程状态', 
      dataIndex: 'flowStatus', 
      width: 90,
      customRender: ({ text }) => {
        const flowStatusMap = {
          'pending': '待办',
          'processing': '在办',
          'completed': '已办结',
          'returned': '已退回'
        };
        return flowStatusMap[text] || text;
      }
    },
    { title: '流程节点', dataIndex: 'flowNode', width: 110 },
    { 
      title: '是否归档', 
      dataIndex: 'archived', 
      width: 90,
      customRender: ({ text }) => text ? '已归档' : '未归档'
    },
  ];

  const searchFormSchema: FormSchema[] = [
    { field: 'title', label: '公文标题', component: 'Input', colProps: { span: 6 } },
    { field: 'draftTime', label: '起草时间', component: 'RangePicker', colProps: { span: 6 } },
    { field: 'docNo', label: '文号', component: 'Input', colProps: { span: 6 } },
    { field: 'draftDept', label: '拟稿部门', component: 'Input', colProps: { span: 6 } },
    { field: 'draftUser', label: '拟稿人', component: 'Input', colProps: { span: 6 } },
    { 
      field: 'urgency', 
      label: '缓急程度', 
      component: 'Select', 
      colProps: { span: 6 },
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
      field: 'status', 
      label: '公文状态', 
      component: 'Select', 
      colProps: { span: 6 },
      componentProps: {
        options: [
          { label: '草稿', value: 'draft' },
          { label: '已发布', value: 'published' },
          { label: '审核中', value: 'reviewing' },
          { label: '已退回', value: 'rejected' },
        ],
        placeholder: '请选择公文状态'
      }
    },
    { 
      field: 'flowStatus', 
      label: '流程状态', 
      component: 'Select', 
      colProps: { span: 6 },
      componentProps: {
        options: [
          { label: '待办', value: 'pending' },
          { label: '在办', value: 'processing' },
          { label: '已办结', value: 'completed' },
          { label: '已退回', value: 'returned' },
        ],
        placeholder: '请选择流程状态'
      }
    },
    { 
      field: 'archived', 
      label: '是否归档', 
      component: 'Select', 
      colProps: { span: 6 },
      componentProps: {
        options: [
          { label: '已归档', value: true },
          { label: '未归档', value: false },
        ],
        placeholder: '请选择归档状态'
      }
    },
  ];

  const [registerTable, { reload, getSelectRows, setSelectedRowKeys }] = useTable({
    api: getDispatchListApi,
    columns,
    useSearchForm: true,
    formConfig: {
      schemas: searchFormSchema,
      labelWidth: 80,
    },
    rowSelection: {
      type: 'checkbox',
      onChange: (keys: string[]) => {
        selectedRowKeys.value = keys;
      },
    },
    actionColumn: {
      width: 280,
      title: '操作',
      dataIndex: 'action',
    },
  });

  function getTableActions(record): ActionItem[] {
    return [
      {
        label: '流程信息',
        onClick: () => handleFlowInfo(record),
      },
      {
        label: '查看',
        onClick: () => handleView(record),
      },
      {
        label: '编辑',
        onClick: () => handleEdit(record),
      },
      {
        label: '删除',
        color: 'error',
        popConfirm: {
          title: '是否确认删除',
          confirm: () => handleDelete(record),
        },
      },
    ];
  }

  function handleAdd() {
    openFormPopup(true, { isUpdate: false });
  }

  function handleEdit(record) {
    openFormPopup(true, { record, isUpdate: true });
  }

  function handleView(record) {
    openViewPopup(true, { record });
  }

  function handleFlowInfo(record) {
    openFlowInfoPopup(true, { record });
  }

  async function handleDelete(record) {
    await deleteDispatchApi(record.id);
    reload();
  }
  
  async function handleArchive() {
    await archiveDispatchApi(selectedRowKeys.value);
    setSelectedRowKeys([]);
    reload();
  }
</script>