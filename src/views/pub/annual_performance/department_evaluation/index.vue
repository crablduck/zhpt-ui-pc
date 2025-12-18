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
  import { ref, onMounted, computed, nextTick } from 'vue';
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

  // 判断是否显示人事科审核的特殊列
  const isPersonnelAudit = ref(false);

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
        label: String(item.assessmentYear),
        value: item.assessmentYear,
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

  // 基础列定义
  const baseColumns: BasicColumn[] = [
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
  ];

  // 动态表格列定义
  const columns = computed<BasicColumn[]>(() => {
    const cols: BasicColumn[] = [...baseColumns];

    if (isPersonnelAudit.value) {
      // 人事科审核模式：在参评人数前添加科室人数
      cols.push({
        title: '科室人数',
        dataIndex: 'deptUserNumber',
        key: 'deptUserNumber',
        width: 100,
        align: 'center',
      });
      cols.push({
        title: '参评人数',
        dataIndex: 'participantCount',
        key: 'participantCount',
        width: 100,
        align: 'center',
      });
      // 不定等级人数和不参评人数（替代已上报、未上报、已评价、未评价的位置）
      cols.push({
        title: '不定等级人数',
        dataIndex: 'notEqualUserCount',
        key: 'notEqualUserCount',
        width: 120,
        align: 'center',
      });
      cols.push({
        title: '不参评人数',
        dataIndex: 'notJoinUserCount',
        key: 'notJoinUserCount',
        width: 100,
        align: 'center',
      });
    } else {
      // 普通模式：原有列
      cols.push({
        title: '参评人数',
        dataIndex: 'participantCount',
        key: 'participantCount',
        width: 100,
        align: 'center',
      });
      cols.push({
        title: '已上报人数',
        dataIndex: 'reportedCount',
        key: 'reportedCount',
        width: 100,
        align: 'center',
      });
      cols.push({
        title: '未上报人数',
        dataIndex: 'unreportedCount',
        key: 'unreportedCount',
        width: 100,
        align: 'center',
      });
      cols.push({
        title: '已评价人数',
        dataIndex: 'evaluatedCount',
        key: 'evaluatedCount',
        width: 100,
        align: 'center',
      });
      cols.push({
        title: '未评价人数',
        dataIndex: 'unevaluatedCount',
        key: 'unevaluatedCount',
        width: 100,
        align: 'center',
      });
    }

    // 计划优秀人数（两种模式都有）
    cols.push({
      title: '计划优秀人数',
      dataIndex: 'plannedExcellentCount',
      key: 'plannedExcellentCount',
      width: 120,
      align: 'center',
    });

    // 已评优秀人数（两种模式都有）
    cols.push({
      title: '已评优秀人数',
      dataIndex: 'evaluatedExcellentCount',
      key: 'evaluatedExcellentCount',
      width: 120,
      align: 'center',
    });

    // 人事科审核模式：在已评优秀人数后添加不合格人数
    if (isPersonnelAudit.value) {
      cols.push({
        title: '不合格人数',
        dataIndex: 'unqualifiedUserCount',
        key: 'unqualifiedUserCount',
        width: 120,
        align: 'center',
      });
    }

    return cols;
  });

  // 处理审批状态映射
  const getAuditStatusText = (auditStatus: number | null | undefined): string => {
    if (auditStatus === 0) return '待审批';
    if (auditStatus === 1) return '已通过';
    if (auditStatus === 2) return '已退回';
    return '待处理';
  };

  // 注册表格
  const [registerTable, { reload, setColumns: setTableColumns }] = useTable({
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
      // 判断第一项的 currentNode 是否包含 '人事科审核'
      if (dataList && dataList.length > 0) {
        const firstItem = dataList[0];
        const firstCurrentNode = getAuditStatusText(firstItem.auditStatus);
        isPersonnelAudit.value = firstCurrentNode.includes('人事科审核');
      } else {
        isPersonnelAudit.value = false;
      }

      // 更新表格列（响应式更新）
      nextTick(() => {
        setTableColumns(columns.value);
      });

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
        // 人事科审核模式新增字段
        deptUserNumber: item.deptUserNumber || 0, // 文档字段：deptUserNumber
        notEqualUserCount: item.notEqualUserCount || 0, // 文档字段：notEqualUserCount
        notJoinUserCount: item.notJoinUserCount || 0, // 文档字段：notJoinUserCount
        unqualifiedUserCount: item.unqualifiedUserCount || 0, // 文档字段：unqualifiedUserCount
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
