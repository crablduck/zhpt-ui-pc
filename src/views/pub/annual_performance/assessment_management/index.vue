<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <a-space>
            <a-button type="primary" @click="handleBatchUpdateReport">
              修改上报信息
            </a-button>
            <a-button type="primary" @click="handleBatchUpdateAssessment">
              修改考评信息
            </a-button>
          </a-space>
        </template>
        <template #bodyCell="{ column, record }">
          <!-- 姓名列 - 可点击查看详情 -->
          <template v-if="column.key === 'name'">
            <a @click="handleViewDetail(record)">{{ record.realName }}</a>
          </template>
        </template>
      </BasicTable>
    </div>

    <!-- 修改上报信息弹窗 -->
    <UpdateReportModal @register="registerUpdateReportModal" @success="reload" />

    <!-- 修改考评信息弹窗 -->
    <UpdateAssessmentModal @register="registerUpdateAssessmentModal" @success="reload" />

    <!-- 详情弹窗 -->
    <DetailModal @register="registerDetailModal" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import { message } from 'ant-design-vue';
  import { BasicTable, useTable, BasicColumn } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { useModal } from '/@/components/Modal';
  import { getAuditPersonPageList } from '/@/api/hr/assessment';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import UpdateReportModal from './components/UpdateReportModal.vue';
  import UpdateAssessmentModal from './components/UpdateAssessmentModal.vue';
  import DetailModal from './components/DetailModal.vue';

  defineOptions({ name: 'AssessmentManagementIndex' });

  // Modal 注册
  const [registerUpdateReportModal, { openModal: openUpdateReportModal }] = useModal();
  const [registerUpdateAssessmentModal, { openModal: openUpdateAssessmentModal }] = useModal();
  const [registerDetailModal, { openModal: openDetailModal }] = useModal();

  // 字典选项
  const userProOptions = ref<any[]>([]);
  const userTypeOptions = ref<any[]>([]);
  const scoreLevelOptions = ref<any[]>([]); // 考核结果字典 PerformanceRating
  const assessmentResultOptions = ref([
    { fullName: '全部', id: '' },
    { fullName: '优秀', id: '0' },
    { fullName: '合格', id: '1' },
    { fullName: '基本合格', id: '2' },
    { fullName: '不合格', id: '3' },
  ]);

  const participateOptions = ref([
    { fullName: '全部', id: '' },
    { fullName: '是', id: '1' },
    { fullName: '否', id: '0' },
  ]);

  const assessmentStatusOptions = ref([
    { fullName: '全部', id: '' },
    { fullName: '未上报', id: '0' },
    { fullName: '已上报', id: '1' },
    { fullName: '考评中', id: '2' },
    { fullName: '已归档', id: '4' },
  ]);

  function findDictLabel(list: any[], code: any) {
    if (code === null || code === undefined || code === '') return '';
    const str = String(code);
    const item = list.find((d: any) => String(d.enCode) === str || String(d.id) === str || String(d.value) === str);
    return item?.fullName || str;
  }

  // 搜索表单配置
  const searchSchemas: FormSchema[] = [
    {
      field: 'assessmentYear',
      label: '年份',
      component: 'Input',
      colProps: { span: 6 },
      defaultValue: new Date().getFullYear(),
    },
    {
      field: 'staffNumber',
      label: '工号',
      component: 'Input',
      colProps: { span: 6 },
    },
    {
      field: 'realName',
      label: '姓名',
      component: 'Input',
      colProps: { span: 6 },
    },
    {
      field: 'isJoin',
      label: '是否参加考评',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: participateOptions,
        fieldNames: { label: 'fullName', value: 'id' },
        allowClear: true,
      },
    },
    {
      field: 'flowStatus',
      label: '考评状态',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: assessmentStatusOptions,
        fieldNames: { label: 'fullName', value: 'id' },
        allowClear: true,
      },
    },
    {
      field: 'deptName',
      label: '考评科室',
      component: 'Input',
      colProps: { span: 6 },
    },
    {
      field: 'userPro',
      label: '人员性质',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: userProOptions,
        fieldNames: { label: 'fullName', value: 'enCode' },
        allowClear: true,
      },
    },
    {
      field: 'userType',
      label: '人员类别',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: userTypeOptions,
        fieldNames: { label: 'fullName', value: 'enCode' },
        allowClear: true,
      },
    },
    {
      field: 'appointTitles',
      label: '技术职称',
      component: 'Input',
      colProps: { span: 6 },
    },
  ];

  // 表格列定义
  const columns: BasicColumn[] = [
    {
      title: '序号',
      dataIndex: 'index',
      width: 60,
      align: 'center',
      customRender: ({ index }) => index + 1,
    },
    {
      title: '工号',
      dataIndex: 'staffNumber',
      width: 100,
      align: 'center',
    },
    {
      title: '姓名',
      dataIndex: 'realName',
      key: 'name',
      width: 100,
      align: 'center',
    },
    {
      title: '是否参加考评',
      dataIndex: 'isJoin',
      width: 120,
      align: 'center',
      customRender: ({ text }) => (text === 1 || text === '1' ? '是' : '否'),
    },
    {
      title: '考评状态',
      dataIndex: 'flowStatus',
      width: 100,
      align: 'center',
      customRender: ({ text }) => {
        const statusMap: Record<number, string> = {
          0: '未上报',
          1: '考评组审核中',
          2: '科主任审核中',
          3: '人事科审核中',
          4: '已归档',
          5: '已退回',
        };
        return statusMap[text] || '——';
      },
    },
    {
      title: '考评科室',
      dataIndex: 'deptName',
      width: 120,
      align: 'center',
      customRender: ({ text }) => text || '——',
    },
    {
      title: '考核结果',
      dataIndex: 'scoreLevel',
      width: 150,
      align: 'center',
      customRender: ({ text }) => findDictLabel(scoreLevelOptions.value, text) || '——',
    },
    {
      title: '人员性质',
      dataIndex: 'userPro',
      width: 100,
      align: 'center',
      customRender: ({ text }) => findDictLabel(userProOptions.value, text),
    },
    {
      title: '人员类别',
      dataIndex: 'userType',
      width: 100,
      align: 'center',
      customRender: ({ text }) => findDictLabel(userTypeOptions.value, text),
    },
    {
      title: '技术职称',
      dataIndex: 'appointTitles',
      width: 100,
      align: 'center',
    },
    {
      title: '医德考评得分',
      dataIndex: 'professionalScore',
      width: 120,
      align: 'center',
      customRender: ({ text }) => text || '——',
    },
    {
      title: '业务考评100分',
      dataIndex: 'businessScore',
      width: 130,
      align: 'center',
      customRender: ({ text }) => text || '——',
    },
    {
      title: '总得分',
      dataIndex: 'totalScore',
      width: 100,
      align: 'center',
      customRender: ({ record }) => {
        const businessScore = Number(record.businessScore) || 0;
        const addScore = Number(record.addScore) || 0;
        const total = businessScore + addScore;
        return total > 0 ? total : '——';
      },
    },
  ];

  // 注册表格
  const [registerTable, { reload, getSelectRows }] = useTable({
    api: (params) => {
      return getAuditPersonPageList({
        currentPage: params.page,
        pageSize: params.pageSize,
        keyword: params.keyword,
        assessmentYear: params.assessmentYear ? Number(params.assessmentYear) : undefined,
        userId: params.userId,
        staffNumber: params.staffNumber,
        realName: params.realName,
        isJoin: params.isJoin ? Number(params.isJoin) : undefined,
        flowStatus: params.flowStatus ? Number(params.flowStatus) : undefined,
        scoreLevel: params.scoreLevel,
        userPro: params.userPro,
        userType: params.userType,
        appointTitles: params.appointTitles,
        deptName: params.deptName,
        sort: params.sortInfo?.order === 'ascend' ? 'ASC' : 'DESC',
        sidx: params.sortInfo?.field || 'createTime',
      });
    },
    columns,
    rowKey: 'id',
    formConfig: {
      labelWidth: 120,
      schemas: searchSchemas,
      autoSubmitOnEnter: true,
      resetButtonOptions: {
        text: '重置',
      },
      submitButtonOptions: {
        text: '查询',
      },
    },
    useSearchForm: true,
    showIndexColumn: false,
    bordered: true,
    showTableSetting: true,
    rowSelection: {
      type: 'checkbox',
    },
    immediate: true,
  });

  // 批量修改上报信息
  function handleBatchUpdateReport() {
    const selectedRows = getSelectRows();
    if (!selectedRows || selectedRows.length === 0) {
      return;
    }
    openUpdateReportModal(true, { records: selectedRows });
  }

  // 修改考评信息（仅支持单条，且状态为考评中或已归档）
  function handleBatchUpdateAssessment() {
    const selectedRows = getSelectRows();
    if (!selectedRows || selectedRows.length === 0) {
      message.warning('请选择一条数据');
      return;
    }
    if (selectedRows.length > 1) {
      message.warning('仅支持修改单条数据');
      return;
    }
    const record = selectedRows[0];
    // 只能修改考评状态为考评中(2)或已归档(4)的数据
    if (record.flowStatus !== 2 && record.flowStatus !== 4) {
      message.warning('只能修改考评状态为"考评中"或"已归档"的数据');
      return;
    }
    openUpdateAssessmentModal(true, { records: selectedRows });
  }

  // 查看详情
  function handleViewDetail(record: any) {
    console.log('查看详情:', record);
    openDetailModal(true, { record });
  }

  // 加载字典数据
  async function loadDictionaries() {
    try {
      const [userProRes, userTypeRes, scoreLevelRes] = await Promise.all([
        getDictionaryDataSelector('PersonnelType').catch(() => ({ data: [] })),
        getDictionaryDataSelector('PersonnelCategory').catch(() => ({ data: [] })),
        getDictionaryDataSelector('PerformanceRating').catch(() => ({ data: [] })),
      ]);

      const proList = (userProRes as any)?.data?.list || (userProRes as any)?.data || [];
      const typeList = (userTypeRes as any)?.data?.list || (userTypeRes as any)?.data || [];
      const scoreLevelList = (scoreLevelRes as any)?.data?.list || (scoreLevelRes as any)?.data || [];

      userProOptions.value = proList;
      userTypeOptions.value = typeList;
      scoreLevelOptions.value = scoreLevelList;
    } catch (error) {
      console.error('加载字典失败:', error);
    }
  }

  onMounted(() => {
    loadDictionaries();
  });
</script>

<style lang="less" scoped>
  .zhpt-content-wrapper {
    height: 100%;
    overflow: hidden;

    .zhpt-content-wrapper-content {
      height: 100%;
      overflow: hidden;
    }
  }

  :deep(.vben-basic-table-form-container) {
    .ant-form {
      padding: 12px 16px 0;
    }
  }
</style>
