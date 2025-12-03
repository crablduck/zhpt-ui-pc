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
  import { ref, onMounted } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { useModal } from '/@/components/Modal';
  import { useUserStore } from '/@/store/modules/user';
  import { getAssessmentMainPageList, getAssessmentMainDetailByUser,getAssessmentMainSimpleByUser } from '/@/api/hr/assessment';
  import ReportFormModal from './components/ReportFormModal.vue';

  defineOptions({ name: 'IndividualReportIndex' });

  const userStore = useUserStore();

  // 当前登录用户的年度考评详情（用于“年度考核上报”时判断使用哪个表单）
  const currentUserDetail = ref<any | null>(null);

  // 注册表单弹窗
  const [registerFormModal, { openModal: openFormModal }] = useModal();

  // 表格列定义
  const columns: BasicColumn[] = [
    {
      title: '年份',
      dataIndex: 'assessmentYear',
      width: 80,
      align: 'center',
    },
    {
      title: '姓名',
      dataIndex: 'realName',
      width: 100,
      align: 'center',
    },
    {
      title: '科室',
      dataIndex: 'deptName',
      width: 120,
      align: 'center',
    },
    {
      title: '人员性质',
      dataIndex: 'userPro',
      width: 100,
      align: 'center',
    },
    {
      title: '人员类别',
      dataIndex: 'userType',
      width: 100,
      align: 'center',
    },
    {
      title: '技术职称',
      dataIndex: 'appointTitles',
      width: 150,
      align: 'center',
    },
    {
      title: '上报状态',
      dataIndex: 'reportStatusName',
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
      dataIndex: 'flowStatusName',
      width: 120,
      align: 'center',
    },
    {
      title: '审核结果',
      dataIndex: 'finalComment',
      width: 200,
      align: 'center',
      customRender: ({ text }) => {
        return text || '——';
      },
    },
  ];

  // 注册表格
  const [registerTable, { reload }] = useTable({
    api: params => {
      const userInfo = userStore.getUserInfo || {};
      const query: any = {
        currentPage: params.page,
        pageSize: params.pageSize,
        sort: params.sortInfo?.order === 'ascend' ? 'ASC' : 'DESC',
        sidx: params.sortInfo?.field || 'reportTime',
        // 个人上报列表按当前登录用户过滤
        userId: userInfo.userId || '',
        assessmentYear: new Date().getFullYear(),
      };
      return getAssessmentMainPageList(query);
    },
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

  // 进入页面时，预先查询当前登录用户的年度考评详情
  async function loadCurrentUserDetail() {
    const userInfo = userStore.getUserInfo || {};
    const userId = userInfo.userId;
    if (!userId) return;
    try {
      const res = await getAssessmentMainSimpleByUser(userId);
      if (res?.data) {
        currentUserDetail.value = res.data;
      }
    } catch (error) {
      console.error('获取个人年度考评详情失败:', error);
    }
  }

  onMounted(() => {
    loadCurrentUserDetail();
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
  async function handleReport() {
    console.log('年度考核上报');

    // 若尚未加载到详情，先尝试加载一次
    if (!currentUserDetail.value) {
      await loadCurrentUserDetail();
    }

    // 如果已经有详情，则作为 record 传入，方便在弹窗内根据后端数据判断表单类型
    if (currentUserDetail.value) {
      openFormModal(true, { record: currentUserDetail.value, fromDetail: true });
    } else {
      // 否则走原来的新增逻辑，让弹窗内部按当前用户信息初始化
      openFormModal(true, {});
    }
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
