<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #toolbar>
          <a-button type="primary" @click="handleAdd">
            新增
          </a-button>
        </template>
        <template #bodyCell="{ column, record }">
          <!-- 状态列 -->
          <template v-if="column.key === 'status'">
            <a-tag :color="record.status === '启用' ? 'success' : 'error'">
              {{ record.status }}
            </a-tag>
          </template>
          <!-- 操作列 -->
          <template v-else-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>

    <!-- 表单弹窗 -->
    <YearConfigFormModal @register="registerFormModal" @success="reload" />
  </div>
</template>

<script lang="ts" setup>
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { useModal } from '/@/components/Modal';
  import YearConfigFormModal from './components/YearConfigFormModal.vue';

  defineOptions({ name: 'YearConfigIndex' });

  // 注册表单弹窗
  const [registerFormModal, { openModal: openFormModal }] = useModal();

  // 表格列定义
  const columns: BasicColumn[] = [
    {
      title: '年度',
      dataIndex: 'year',
      width: 100,
      align: 'center',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      align: 'center',
    },
    {
      title: '个人上报截止时间',
      dataIndex: 'reportDeadline',
      width: 200,
      align: 'center',
    },
    {
      title: '人事科审核时间',
      dataIndex: 'auditTime',
      width: 150,
      align: 'center',
    },
    {
      title: '单后修改人员',
      dataIndex: 'lastModifier',
      width: 150,
      align: 'center',
    },
    {
      title: '单后修改时间',
      dataIndex: 'lastModifyTime',
      width: 180,
      align: 'center',
    },
  ];

  // 注册表格
  const [registerTable, { reload }] = useTable({
    api: async () => {
      // TODO: 替换为实际接口
      return Promise.resolve({
        code: 200,
        msg: 'success',
        data: {
          list: [
            {
              id: '1',
              year: 2025,
              status: '启用',
              reportDeadline: '2025-01-07 至 2025-01-19',
              auditTime: '2025-03-03',
              lastModifier: 'XXX',
              lastModifyTime: '2025-01-14 10:09:49',
            },
            {
              id: '2',
              year: 2024,
              status: '停用',
              reportDeadline: '2024-01-07 至 2024-01-19',
              auditTime: '2024-03-03',
              lastModifier: 'XXX',
              lastModifyTime: '2024-01-14 10:09:49',
            },
            {
              id: '3',
              year: 2023,
              status: '停用',
              reportDeadline: '2023-01-07 至 2023-01-19',
              auditTime: '2023-03-03',
              lastModifier: 'XXX',
              lastModifyTime: '2023-01-14 10:09:49',
            },
          ],
          total: 3,
        },
      });
    },
    columns,
    showIndexColumn: false,
    bordered: true,
    showTableSetting: true,
    pagination: true,
    immediate: true,
    actionColumn: {
      width: 120,
      title: '操作',
      dataIndex: 'action',
      fixed: 'right',
    },
  });

  // 获取操作列配置
  function getTableActions(record: any): ActionItem[] {
    return [
      {
        label: '详情',
        onClick: () => handleDetail(record),
      },
      {
        label: '编辑',
        onClick: () => handleEdit(record),
      },
    ];
  }

  // 新增
  function handleAdd() {
    openFormModal(true, {});
  }

  // 详情
  function handleDetail(record: any) {
    openFormModal(true, { record, isDetail: true });
  }

  // 编辑
  function handleEdit(record: any) {
    openFormModal(true, { record });
  }
</script>

<style lang="less" scoped>
  // 使用全局样式
</style>
