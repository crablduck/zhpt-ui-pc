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
  import { ref, onMounted } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { usePopup } from '/@/components/Popup';
  import { useModal } from '/@/components/Modal';
  import { useUserStore } from '/@/store/modules/user';
  import ParticipantListModal from './components/ParticipantListModal.vue';
  import ReviewOpinionModal from './components/ReviewOpinionModal.vue';
  import FormPopup from './FormPopup.vue';
  import { getAssessmentAuditPageList, getAssessmentConfigPageList, type AssessmentAuditListItem } from '/@/api/hr/assessment';

  defineOptions({ name: 'DepartmentEvaluationIndex' });

  const userStore = useUserStore();

  // Popup 注册
  const [registerFormPopup, { openPopup: openFormPopup }] = usePopup();

  // Modal 注册
  const [registerParticipantModal, { openModal: openParticipantModal }] = useModal();
  const [registerReviewOpinionModal, { openModal: openReviewOpinionModal }] = useModal();

  // 年份选项
  const yearOptions = ref<{ label: string; value: number }[]>([]);

  // 加载年份列表
  async function loadYearOptions() {
    try {
      const res = await getAssessmentConfigPageList({ pageSize: 100, currentPage: 1 });
      const list = res?.data?.list || [];
      yearOptions.value = list.map((item: any) => ({
        fullName: String(item.assessmentYear),
        id: item.assessmentYear,
      }));
    } catch (error) {
      console.error('加载年份列表失败:', error);
    }
  }

  // 搜索表单配置
  const searchSchemas: FormSchema[] = [
    {
      field: 'assessmentYear',
      label: '年份',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: yearOptions,
        allowClear: true,
        placeholder: '请选择年份',
      },
    },
    {
      field: 'keyword',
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

  // 处理审批状态映射
  const getAuditStatusText = (auditStatus: number | null | undefined): string => {
    if (auditStatus === 0) return '待审批';
    if (auditStatus === 1) return '已通过';
    if (auditStatus === 2) return '已退回';
    return '待处理';
  };

  // 注册表格
  const [registerTable, { reload }] = useTable({
    api: params => {
      const userInfo = userStore.getUserInfo || {};
      return getAssessmentAuditPageList({
        keyword: params.keyword,
        assessmentYear: params.assessmentYear ? Number(params.assessmentYear) : undefined,
        pageSize: params.pageSize,
        currentPage: params.page,
        sort: params.sortInfo?.order === 'ascend' ? 'ASC' : 'DESC',
        sidx: params.sortInfo?.field,
        auditUser: userInfo.userId || '',
      });
    },
    afterFetch: dataList => {
      // 将后端字段映射为前端字段
      return dataList.map((item: AssessmentAuditListItem) => ({
        id: item.deptPoolId, // 文档字段：deptPoolId
        year: item.assessmentYear || 0, // 文档字段：assessmentYear
        department: item.deptPoolName || '', // 文档字段：deptPoolName
        currentNode: getAuditStatusText(item.auditStatus), // 根据 auditStatus 判断
        participantCount: item.userNumber || 0, // 文档字段：userNumber
        reportedCount: item.reportUserCount || 0, // 文档字段：reportUserCount
        unreportedCount: item.notReportUserCount || 0, // 文档字段：notReportUserCount
        evaluatedCount: item.evaluateUserCount || 0, // 文档字段：evaluateUserCount
        unevaluatedCount: item.notEvaluateUserCount || 0, // 文档字段：notEvaluateUserCount
        plannedExcellentCount: item.planExcellentUserCount || 0, // 文档字段：planExcellentUserCount
        evaluatedExcellentCount: item.excellentUserCount || 0, // 文档字段：excellentUserCount
        // 保留原始数据供后续使用
        _raw: item,
      }));
    },
    columns,
    rowKey: 'id',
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

  onMounted(() => {
    loadYearOptions();
  });
</script>

<style lang="less" scoped>
  // 使用全局样式，不需要额外样式
</style>
