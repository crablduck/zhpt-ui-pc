<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #bodyCell="{ column, record }">
          <!-- 参评人数 - 可点击 -->
          <template v-if="column.key === 'participantCount'">
            <a @click="handleParticipantClick(record)">{{ record.participantCount }}</a>
          </template>
          <!-- 操作列 -->
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>

    <!-- 办理表单弹窗 -->
    <FormPopup @register="registerFormPopup" @success="reload" />

    <!-- 参评人数弹窗 -->
    <ParticipantListModal @register="registerParticipantModal" />

    <!-- 审核意见弹窗 -->
    <ReviewOpinionModal @register="registerReviewOpinionModal" />
  </div>
</template>

<script lang="ts" setup>
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { usePopup } from '/@/components/Popup';
  import { useModal } from '/@/components/Modal';
  import ParticipantListModal from './components/ParticipantListModal.vue';
  import ReviewOpinionModal from './components/ReviewOpinionModal.vue';
  import FormPopup from './FormPopup.vue';

  defineOptions({ name: 'DepartmentEvaluationIndex' });

  // Popup 注册
  const [registerFormPopup, { openPopup: openFormPopup }] = usePopup();

  // Modal 注册
  const [registerParticipantModal, { openModal: openParticipantModal }] = useModal();
  const [registerReviewOpinionModal, { openModal: openReviewOpinionModal }] = useModal();

  // 搜索表单配置
  const searchSchemas: FormSchema[] = [
    {
      field: 'year',
      label: '年份',
      component: 'Input',
      colProps: { span: 6 },
    },
    {
      field: 'department',
      label: '科室',
      component: 'Input',
      colProps: { span: 6 },
    },
  ];

  // 表格列定义
  const columns: BasicColumn[] = [
    {
      title: '年份',
      dataIndex: 'year',
      key: 'year',
      width: 80,
      align: 'center',
    },
    {
      title: '考评科室',
      dataIndex: 'department',
      key: 'department',
      width: 120,
      align: 'center',
    },
    {
      title: '当前节点',
      dataIndex: 'currentNode',
      key: 'currentNode',
      width: 120,
      align: 'center',
    },
    {
      title: '参评人数',
      dataIndex: 'participantCount',
      key: 'participantCount',
      width: 100,
      align: 'center',
    },
    {
      title: '已上报人数',
      dataIndex: 'reportedCount',
      key: 'reportedCount',
      width: 100,
      align: 'center',
    },
    {
      title: '未上报人数',
      dataIndex: 'unreportedCount',
      key: 'unreportedCount',
      width: 100,
      align: 'center',
    },
    {
      title: '已评价人数',
      dataIndex: 'evaluatedCount',
      key: 'evaluatedCount',
      width: 100,
      align: 'center',
    },
    {
      title: '未评价人数',
      dataIndex: 'unevaluatedCount',
      key: 'unevaluatedCount',
      width: 100,
      align: 'center',
    },
    {
      title: '计划优秀人数',
      dataIndex: 'plannedExcellentCount',
      key: 'plannedExcellentCount',
      width: 120,
      align: 'center',
    },
    {
      title: '已评优秀人数',
      dataIndex: 'evaluatedExcellentCount',
      key: 'evaluatedExcellentCount',
      width: 120,
      align: 'center',
    },
  ];

  // Mock API 函数
  const mockApi = (params) => {
    // TODO: 替换为实际接口
    console.log('加载数据', params);
    // 模拟接口返回，需要返回完整的响应格式
    return Promise.resolve({
      code: 200,
      msg: 'success',
      data: {
        list: [
          {
            id: '1',
            year: 2025,
            department: 'XXX',
            currentNode: '考评小组审核',
            participantCount: 50,
            reportedCount: 50,
            unreportedCount: 0,
            evaluatedCount: 35,
            unevaluatedCount: 15,
            plannedExcellentCount: 10,
            evaluatedExcellentCount: 10,
          },
          {
            id: '2',
            year: 2025,
            department: 'XXX',
            currentNode: '科主任审核',
            participantCount: 100,
            reportedCount: 100,
            unreportedCount: 0,
            evaluatedCount: 100,
            unevaluatedCount: 0,
            plannedExcellentCount: 15,
            evaluatedExcellentCount: 12,
          },
          {
            id: '3',
            year: 2025,
            department: 'XXX',
            currentNode: '人事科审核',
            participantCount: 20,
            reportedCount: 10,
            unreportedCount: 10,
            evaluatedCount: 0,
            unevaluatedCount: 10,
            plannedExcellentCount: 5,
            evaluatedExcellentCount: 0,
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
    formConfig: {
      labelWidth: 80,
      schemas: searchSchemas,
      autoSubmitOnEnter: true,
    },
    useSearchForm: true,
    showIndexColumn: false,
    bordered: true,
    showTableSetting: true,
    immediate: true,
    actionColumn: {
      width: 180,
      title: '操作',
      dataIndex: 'action',
      fixed: 'right',
    },
  });

  // 获取操作列配置
  function getTableActions(record: any): ActionItem[] {
    return [
      {
        label: '办理',
        onClick: () => handleProcess(record),
      },
      {
        label: '审核意见',
        onClick: () => handleReviewOpinion(record),
      },
    ];
  }

  // 办理 - 打开弹窗
  function handleProcess(record: any) {
    console.log('办理:', record);
    openFormPopup(true, { record });
  }

  // 参评人数点击 - 弹窗
  function handleParticipantClick(record: any) {
    console.log('参评人数点击:', record);
    openParticipantModal(true, { record });
  }

  // 审核意见点击 - 弹窗
  function handleReviewOpinion(record: any) {
    console.log('审核意见点击:', record);
    openReviewOpinionModal(true, {
      record,
      summaryType: 0,
    });
  }

</script>

<style lang="less" scoped>
  // 使用全局样式，不需要额外样式
</style>
