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
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem, FormSchema } from '/@/components/Table';
  import { usePopup } from '/@/components/Popup';
  import { getDispatchListApi, deleteDispatchApi, archiveDispatchApi } from '/@/api/system/dispatch';
  import Form from './Form.vue';
  import View from './View.vue';

  defineOptions({ name: 'DispatchManagement' });

  const [registerForm, { openPopup: openFormPopup }] = usePopup();
  const [registerView, { openPopup: openViewPopup }] = usePopup();

  const selectedRowKeys = ref<string[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);

  const columns: BasicColumn[] = [
    { title: '公文标题', dataIndex: 'title', ellipsis: true },
    { title: '起草时间', dataIndex: 'draftTime', width: 150 },
    { title: '文号', dataIndex: 'docNo', width: 150 },
    { title: '缓急程度', dataIndex: 'urgency', width: 100 },
    { title: '拟稿部门', dataIndex: 'draftDept', width: 120 },
    { title: '拟稿人', dataIndex: 'draftUser', width: 100 },
    { title: '公文状态', dataIndex: 'status', width: 100 },
    { title: '流程状态', dataIndex: 'flowStatus', width: 100 },
    { title: '流程节点', dataIndex: 'flowNode', width: 120 },
    { title: '是否归档', dataIndex: 'archived', width: 100 },
  ];

  const searchFormSchema: FormSchema[] = [
    { field: 'title', label: '公告标题', component: 'Input', colProps: { span: 6 } },
    { field: 'draftTime', label: '起草时间', component: 'RangePicker', colProps: { span: 6 } },
    { field: 'docNo', label: '文号', component: 'Input', colProps: { span: 6 } },
    { field: 'draftDept', label: '拟稿部门', component: 'Input', colProps: { span: 6 } },
    { field: 'draftUser', label: '拟稿人', component: 'Input', colProps: { span: 6 } },
    { field: 'urgency', label: '缓急程度', component: 'Select', colProps: { span: 6 } },
    { field: 'status', label: '公文状态', component: 'Select', colProps: { span: 6 } },
    { field: 'flowStatus', label: '流程状态', component: 'Select', colProps: { span: 6 } },
    { field: 'archived', label: '是否归档', component: 'Select', colProps: { span: 6 } },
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
      width: 220,
      title: '操作',
      dataIndex: 'action',
    },
  });

  function getTableActions(record): ActionItem[] {
    return [
      {
        label: '流程信息',
        onClick: () => {},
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