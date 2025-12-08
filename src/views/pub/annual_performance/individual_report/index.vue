<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <a-button type="primary" @click="handleReport"> 年度考核上报 </a-button>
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
  import { getAssessmentMainPageList, getAssessmentMainDetailByUser, getAssessmentMainSimpleByUser } from '/@/api/hr/assessment';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import ReportFormModal from './components/ReportFormModal.vue';
  import dayjs from 'dayjs';

  defineOptions({ name: 'IndividualReportIndex' });

  const userStore = useUserStore();

  const currentUserDetail = ref<any | null>(null);

  const userProOptions = ref<any[]>([]);
  const userTypeOptions = ref<any[]>([]);

  function findDictLabel(list: any[], code: any) {
    if (code === null || code === undefined || code === '') return '';
    const str = String(code);
    const item = list.find((d: any) => String(d.enCode) === str || String(d.id) === str || String(d.value) === str);
    return item?.fullName || str;
  }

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
      customRender: ({ text }) => {
        if (!text) return '';
        return dayjs(text).format('YYYY-MM-DD');
      },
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
      const simpleRes = await getAssessmentMainSimpleByUser(userId);
      if (simpleRes?.data) {
        currentUserDetail.value = simpleRes.data;
      }
    } catch (simpleError) {
      console.error('获取个人简单信息也失败:', simpleError);
    }
  }

  async function loadDictionaries() {
    try {
      const [userProRes, userTypeRes] = await Promise.all([
        getDictionaryDataSelector('PersonnelType').catch(() => ({ data: [] })),
        getDictionaryDataSelector('PersonnelCategory').catch(() => ({ data: [] })),
      ]);

      const proList = (userProRes as any)?.data?.list || (userProRes as any)?.data || [];
      const typeList = (userTypeRes as any)?.data?.list || (userTypeRes as any)?.data || [];

      userProOptions.value = proList;
      userTypeOptions.value = typeList;
    } catch (error) {
      console.error('加载人员字典失败:', error);
    }
  }

  onMounted(() => {
    loadCurrentUserDetail();
    loadDictionaries();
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
      // 注意：年度考核上报是新一年的上报，需要将年度改为当前年份
      const reportData = {
        ...currentUserDetail.value,
        assessmentYear: new Date().getFullYear(), // 使用当前年份
        id: undefined, // 清除 id，表示这是新增，不是编辑
      };
      openFormModal(true, { record: reportData, fromDetail: true });
    } else {
      // 否则传入 userDetail，让弹窗使用完整的用户信息初始化
      openFormModal(true, { userDetail: currentUserDetail.value });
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
