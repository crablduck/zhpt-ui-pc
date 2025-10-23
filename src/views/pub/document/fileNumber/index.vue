<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <div class="table-header-wrapper">
            <!-- 操作按钮 -->
            <div class="action-buttons">
              <Button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd"> 新建文件字 </Button>
            </div>
          </div>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <a @click="handleView(record)" class="file-number-link">{{ record.name }}</a>
          </template>
          <template v-if="column.key === 'status'">
            <Tag :color="getStatusColor(record.status)">
              {{ record.status }}
            </Tag>
          </template>
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>

    <!-- 文件字设置编辑弹窗 -->
    <FileNumberForm @register="registerFileNumberForm" @refresh="reload" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';
  import { Tag, Button } from 'ant-design-vue';
  import { BasicTable, useTable, TableAction, ActionItem, FormSchema } from '/@/components/Table';
  import type { BasicColumn } from '/@/components/Table';
  import { useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import FileNumberForm from './FileNumberForm.vue';
  import type { FileNumberRecord } from './types';
  import { getFileNumberListApi, deleteFileNumberApi, toggleFileNumberStatusApi } from '/@/api/pub/document/fileNumber';

  defineOptions({ name: 'FileNumberManagement' });

  const { createMessage, createConfirm } = useMessage();

  // 表格列配置
  const columns: BasicColumn[] = [
    { title: '应用范围', dataIndex: 'scope', width: 120 },
    { title: '文件字名称', dataIndex: 'name', key: 'name', ellipsis: true, width: 150 },
    { title: '使用部门', dataIndex: 'department', width: 120 },
    { title: '流水号格式', dataIndex: 'serialFormat', ellipsis: true, width: 200 },
    { title: '格式条号', dataIndex: 'formatCode', width: 150 },
    { title: '更新人', dataIndex: 'updater', width: 120 },
    { title: '更新时间', dataIndex: 'updateTime', width: 180, format: 'date|YYYY-MM-DD HH:mm:ss' },
    { title: '状态', dataIndex: 'status', key: 'status', width: 100, align: 'center' },
  ];

  // 搜索表单配置
  const searchFormSchema: FormSchema[] = [
    {
      field: 'scope',
      label: '应用范围',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请选择应用范围',
        allowClear: true,
        options: [
          { label: '行政发文', value: '行政发文' },
          { label: '党委发文', value: '党委发文' },
          { label: '行政办公', value: '行政办公' },
        ],
      },
    },
    {
      field: 'name',
      label: '名称',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入文件字名称',
      },
    },
    {
      field: 'updater',
      label: '更新人',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入更新人',
      },
    },
    {
      field: 'updateTime',
      label: '更新时间',
      component: 'RangePicker',
      colProps: { span: 6 },
      componentProps: {
        placeholder: ['开始时间', '结束时间'],
        showTime: true,
        format: 'YYYY-MM-DD HH:mm:ss',
      },
    },
    {
      field: 'status',
      label: '状态',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请选择状态',
        allowClear: true,
        options: [
          { label: '启用', value: '启用' },
          { label: '禁用', value: '禁用' },
        ],
      },
    },
  ];

  // 表格配置
  const [registerTable, { reload }] = useTable({
    api: getFileNumberListApi,
    columns,
    useSearchForm: true,
    formConfig: {
      schemas: searchFormSchema,
      labelWidth: 80,
    },
    showTableSetting: true,
    tableSetting: { fullScreen: true },
    showIndexColumn: false,
    rowKey: 'id',
    actionColumn: {
      width: 200,
      title: '操作',
      dataIndex: 'action',
    },
    pagination: {
      current: 1,
      pageSize: 10,
      showSizeChanger: true,
      showQuickJumper: true,
      showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
    },
  });

  // 弹窗配置
  const [registerFileNumberForm, { openModal: openFileNumberFormModal }] = useModal();

  // 获取表格操作按钮
  function getTableActions(record: FileNumberRecord): ActionItem[] {
    const actions: ActionItem[] = [
      {
        label: record.status === '启用' ? '禁用' : '启用',
        color: record.status === '启用' ? 'warning' : 'success',
        onClick: () => handleToggleStatus(record),
      },
      {
        label: '编辑',
        onClick: () => handleEdit(record),
      },
      {
        label: '删除',
        color: 'error',
        popConfirm: {
          title: '确定要删除这个文件字设置吗？',
          confirm: () => handleDelete(record),
        },
      },
    ];

    return actions;
  }

  // 状态颜色映射
  function getStatusColor(status: string): string {
    const colorMap = {
      启用: 'green',
      禁用: 'red',
    };
    return colorMap[status] || 'default';
  }

  // 新建文件字设置
  function handleAdd() {
    openFileNumberFormModal(true, { isEdit: false });
  }

  // 编辑文件字设置
  function handleEdit(record: FileNumberRecord) {
    openFileNumberFormModal(true, { isEdit: true, record });
  }

  // 查看文件字设置
  function handleView(record: FileNumberRecord) {
    openFileNumberFormModal(true, { isEdit: false, record, isView: true });
  }

  // 切换状态
  async function handleToggleStatus(record: FileNumberRecord) {
    try {
      const newStatus = record.status === '启用' ? '禁用' : '启用';
      await toggleFileNumberStatusApi(record.id, newStatus);
      createMessage.success(`${newStatus}成功`);
      reload();
    } catch (error) {
      console.error('切换状态失败:', error);
      createMessage.error('操作失败，请重试');
    }
  }

  // 删除文件字设置
  async function handleDelete(record: FileNumberRecord) {
    try {
      await deleteFileNumberApi(record.id);
      createMessage.success('删除成功');
      reload();
    } catch (error) {
      console.error('删除失败:', error);
      createMessage.error('删除失败，请重试');
    }
  }
</script>

<style lang="less" scoped>
  .zhpt-content-wrapper {
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .zhpt-content-wrapper-content {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .table-header-wrapper {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 100%;
    gap: 16px;

    .action-buttons {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
    }
  }

  .file-number-link {
    color: #1890ff;
    cursor: pointer;
    text-decoration: none;

    &:hover {
      color: #40a9ff;
      text-decoration: underline;
    }
  }

  :deep(.ant-table-wrapper) {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  :deep(.ant-table-container) {
    flex: 1;
    overflow: auto;
    min-height: 0;
  }

  :deep(.ant-pagination) {
    margin: 16px 0;
    padding: 0 16px;
    flex-shrink: 0;
  }
</style>