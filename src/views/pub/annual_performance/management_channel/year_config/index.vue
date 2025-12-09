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
            <a-tag :color="record.status === 1 ? 'success' : 'error'">
              {{ record.statusName }}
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
  import { message } from 'ant-design-vue';
  import dayjs from 'dayjs';
  import YearConfigFormModal from './components/YearConfigFormModal.vue';
  import { getAssessmentConfigPageList, deleteAssessmentConfig } from '/@/api/hr/assessment';

  defineOptions({ name: 'YearConfigIndex' });

  // 注册表单弹窗
  const [registerFormModal, { openModal: openFormModal }] = useModal();

  // 表格列定义
  const columns: BasicColumn[] = [
    {
      title: '年度',
      dataIndex: 'assessmentYear',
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
      title: '个人上报起止时间',
      dataIndex: 'reportTime',
      width: 250,
      align: 'center',
    },
    {
      title: '人事科审核时间',
      dataIndex: 'auditDate',
      width: 200,
      align: 'center',
    },
    {
      title: '最后修改人员',
      dataIndex: 'modifyUserName',
      width: 150,
      align: 'center',
    },
    {
      title: '最后修改时间',
      dataIndex: 'modifyTime',
      width: 180,
      align: 'center',
    },
  ];

  // 注册表格
  const [registerTable, { reload }] = useTable({
    api: (params) => {
      return getAssessmentConfigPageList({
        currentPage: params.page,
        pageSize: params.pageSize,
        sort: params.sortInfo?.order === 'ascend' ? 'ASC' : 'DESC',
        sidx: params.sortInfo?.field || 'modifyTime',
      });
    },
    afterFetch: (dataList) => {
      return dataList.map(item => ({
        ...item,
        statusName: item.statusName || (item.status === 1 ? '启用' : '禁用'),
        reportTime: item.startTime && item.endTime 
          ? `${dayjs(item.startTime).format('YYYY-MM-DD')} 至 ${dayjs(item.endTime).format('YYYY-MM-DD')}` 
          : '',
        modifyTime: item.modifyTime ? dayjs(item.modifyTime).format('YYYY-MM-DD HH:mm:ss') : '',
      }));
    },
    columns,
    rowKey: 'id',
    showIndexColumn: false,
    bordered: true,
    showTableSetting: true,
    pagination: true,
    immediate: true,
    actionColumn: {
      width: 160,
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
      {
        label: '删除',
        color: 'error',
        popConfirm: {
          title: '确定删除该年度配置吗?',
          confirm: () => handleDelete(record),
        },
      },
    ];
  }

  // 新增
  async function handleAdd() {
    // 获取已存在的年份列表
    try {
      const res = await getAssessmentConfigPageList({ pageSize: 100, currentPage: 1 });
      const existingYears = (res?.data?.list || []).map((item: any) => item.assessmentYear);
      openFormModal(true, { existingYears });
    } catch (error) {
      openFormModal(true, { existingYears: [] });
    }
  }

  // 详情
  function handleDetail(record: any) {
    openFormModal(true, { record, isDetail: true });
  }

  // 编辑
  function handleEdit(record: any) {
    openFormModal(true, { record });
  }

  // 删除
  async function handleDelete(record: any) {
    // 检查状态是否为禁用
    if (record.status === 1) {
      message.warning('该年度配置处于启用状态，请先禁用后再删除');
      return;
    }
    try {
      await deleteAssessmentConfig(record.id);
      message.success('删除成功');
      reload();
    } catch (error) {
      console.error('删除失败:', error);
    }
  }
</script>

<style lang="less" scoped>
  // 使用全局样式
</style>
