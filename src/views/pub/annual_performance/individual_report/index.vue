<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <a-button type="primary" @click="handleReport">
            年度考核上报
          </a-button>
        </template>
        <template #bodyCell="{ column, record }">
          <!-- 操作列 -->
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>

    <!-- 表单弹窗 -->
    <ReportFormModal @register="registerFormModal" @success="reload" />
  </div>
</template>

<script lang="ts" setup>
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { useModal } from '/@/components/Modal';
  import ReportFormModal from './components/ReportFormModal.vue';

  defineOptions({ name: 'IndividualReportIndex' });

  // 注册表单弹窗
  const [registerFormModal, { openModal: openFormModal }] = useModal();

  // 表格列定义
  const columns: BasicColumn[] = [
    {
      title: '年份',
      dataIndex: 'year',
      width: 80,
      align: 'center',
    },
    {
      title: '姓名',
      dataIndex: 'name',
      width: 100,
      align: 'center',
    },
    {
      title: '科室',
      dataIndex: 'department',
      width: 120,
      align: 'center',
    },
    {
      title: '人员性质',
      dataIndex: 'personnelType',
      width: 100,
      align: 'center',
    },
    {
      title: '人员类别',
      dataIndex: 'personnelCategory',
      width: 100,
      align: 'center',
    },
    {
      title: '技术职称',
      dataIndex: 'technicalTitle',
      width: 150,
      align: 'center',
    },
    {
      title: '上报状态',
      dataIndex: 'reportStatus',
      width: 100,
      align: 'center',
    },
    {
      title: '上报时间',
      dataIndex: 'reportTime',
      width: 160,
      align: 'center',
    },
    {
      title: '当前节点',
      dataIndex: 'currentNode',
      width: 120,
      align: 'center',
    },
    {
      title: '审核结果',
      dataIndex: 'reviewResult',
      width: 200,
      align: 'center',
      customRender: ({ text }) => {
        return text || '——';
      },
    },
  ];

  // Mock API 函数
  const mockApi = (params) => {
    console.log('加载个人上报数据', params);
    return Promise.resolve({
      code: 200,
      msg: 'success',
      data: {
        list: [
          {
            id: '1',
            year: 2025,
            name: 'XXX',
            department: 'XXX',
            personnelType: '编内',
            personnelCategory: '医疗',
            technicalTitle: '专技一级（正高）',
            reportStatus: '草稿',
            reportTime: '2025-01-14 10:09:49',
            currentNode: '拟稿',
            reviewResult: '',
          },
          {
            id: '2',
            year: 2024,
            name: 'XXX',
            department: 'XXX',
            personnelType: '编外',
            personnelCategory: '医疗',
            technicalTitle: '专技五级（副高）',
            reportStatus: '草稿',
            reportTime: '2024-01-14 10:09:49',
            currentNode: '科主任审核',
            reviewResult: '年度考评格式不正确，需要完善后提交',
          },
          {
            id: '3',
            year: 2023,
            name: 'XXX',
            department: 'XXX',
            personnelType: '编外',
            personnelCategory: '医疗',
            technicalTitle: '专技六级（副高）',
            reportStatus: '已上报',
            reportTime: '2023-01-14 10:09:49',
            currentNode: '考核组审核',
            reviewResult: '已通过',
          },
        ],
        total: 3,
      },
    });
  };

  // 注册表格
  const [registerTable, { reload }] = useTable({
    api: mockApi,
    columns,
    showIndexColumn: false,
    bordered: true,
    showTableSetting: true,
    immediate: true,
    actionColumn: {
      width: 150,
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

  // 年度考核上报
  function handleReport() {
    console.log('年度考核上报');
    // 打开表单弹窗，新增模式
    openFormModal(true, {});
  }

  // 查看详情
  function handleDetail(record: any) {
    console.log('查看详情:', record);
    // 打开表单弹窗，详情模式
    openFormModal(true, { record, isDetail: true });
  }

  // 编辑
  function handleEdit(record: any) {
    console.log('编辑:', record);
    // 打开表单弹窗，编辑模式
    openFormModal(true, { record });
  }
</script>

<style lang="less" scoped>
  // 使用全局样式
</style>
