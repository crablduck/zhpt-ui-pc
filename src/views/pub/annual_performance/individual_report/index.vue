<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <a-button v-if="showReportButton" type="primary" @click="handleReport"> 年度考核上报 </a-button>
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
    <!-- 年度考核上报前置信息弹窗 -->
    <InitReportInfoModal @register="registerInitModal" @confirm="handleInitConfirm" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted, computed, nextTick } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { useModal } from '/@/components/Modal';
  import { useUserStore } from '/@/store/modules/user';
  import { getAssessmentMainPageList, getAssessmentMainDetailByUser, getAssessmentMainSimpleByUser, getCurrentYearReportStatus } from '/@/api/hr/assessment';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { useMessage } from '/@/hooks/web/useMessage';
  import ReportFormModal from './components/ReportFormModal.vue';
  import InitReportInfoModal from './components/InitReportInfoModal.vue';
  import dayjs from 'dayjs';

  defineOptions({ name: 'IndividualReportIndex' });

  const userStore = useUserStore();
  const { createMessage } = useMessage();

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
  // 注册年度考核上报前置信息弹窗
  const [registerInitModal, { openModal: openInitModal }] = useModal();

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
  const [registerTable, { reload, getDataSource }] = useTable({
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
    afterFetch: async data => {
      // 数据加载完成后更新按钮显示状态
      // 直接使用 afterFetch 返回的数据，确保能获取到最新数据
      await nextTick();
      updateShowReportButton(data);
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

  // 判断是否显示年度考核上报按钮
  // 只有当表格第一项的 reportStatus 为 0 时才显示
  const showReportButton = ref(true);

  // 更新按钮显示状态
  function updateShowReportButton(data?: any[]) {
    // 优先使用传入的数据，如果没有则从表格获取
    let dataSource = data;
    if (!dataSource) {
      dataSource = getDataSource();
    }
    console.log('dataSource', dataSource);
    if (!dataSource || dataSource.length === 0) {
      showReportButton.value = true; // 如果没有数据，默认显示按钮
      return;
    }
    const firstItem = dataSource[0];
    const currentYear = new Date().getFullYear();
    // 只有当表格第一项的 assessmentYear 是今年且 reportStatus 为 0 时才显示按钮
    const isCurrentYear = firstItem.assessmentYear === currentYear || Number(firstItem.assessmentYear) === currentYear;
    const isStatusZero = firstItem.reportStatus === 0 || firstItem.reportStatus === '0';
    showReportButton.value = isCurrentYear && isStatusZero;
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
    console.log('年度考核上报', currentUserDetail.value);

    // 先请求接口验证年度考核时间
    try {
      const statusRes = await getCurrentYearReportStatus();
      const statusData = statusRes?.data;

      if (!statusData) {
        createMessage.warning('当前不在年度考核时间');
        return;
      }

      // 检查年份：兼容字符串和数字格式
      const currentYear = new Date().getFullYear();
      const assessmentYear = statusData.assessmentYear;
      const yearNum = typeof assessmentYear === 'string' ? Number(assessmentYear) : assessmentYear;

      if (yearNum !== currentYear) {
        createMessage.warning('当前不在年度考核时间');
        return;
      }

      // 检查时间区间：startTime 和 endTime 都是数字时间戳格式
      const { startTime, endTime } = statusData;
      if (startTime && endTime) {
        const nowTimestamp = Date.now();
        // 处理时间戳：先转换为数字，如果是秒级时间戳（10位），转换为毫秒级（13位）
        const startNum = typeof startTime === 'string' ? Number(startTime) : startTime;
        const endNum = typeof endTime === 'string' ? Number(endTime) : endTime;
        const startTimestamp = startNum < 10000000000 ? startNum * 1000 : startNum;
        const endTimestamp = endNum < 10000000000 ? endNum * 1000 : endNum;

        // 判断当前时间是否在 [startTime, endTime] 区间内（包含边界）
        if (nowTimestamp < startTimestamp || nowTimestamp > endTimestamp) {
          createMessage.warning('当前不在年度考核时间');
          return;
        }
      }
    } catch (error) {
      console.error('获取年度考核上报状态失败:', error);
      createMessage.warning('当前不在年度考核时间');
      return;
    }

    const userInfo = userStore.getUserInfo || {};
    const userId = userInfo.userId;
    const currentYear = new Date().getFullYear();

    // 若尚未加载到简单详情，先尝试加载一次（兜底用）
    if (!currentUserDetail.value) {
      await loadCurrentUserDetail();
    }

    let baseRecord: any = {};

    // 1. 优先调用年度考核详情接口，获取最新完整信息
    if (userId) {
      try {
        const detailRes = await getAssessmentMainDetailByUser(currentYear, userId);
        if (detailRes?.data) {
          baseRecord = { ...detailRes.data };
        }
      } catch (error) {
        console.error('获取当前年度考核详情失败，用本地信息兜底:', error);
      }
    }

    // 2. 如果接口没有返回数据，再用 simple 接口结果兜底
    if (!baseRecord || Object.keys(baseRecord).length === 0) {
      baseRecord = currentUserDetail.value
        ? { ...currentUserDetail.value }
        : {
            userId: userId || '',
          };
    }

    // 姓名兜底
    if (!baseRecord.realName && !baseRecord.name) {
      baseRecord.realName = userInfo.userName || '';
    }

    // 科室兜底（与表单页保持一致：使用组织名称或部门名称）
    if (!baseRecord.deptName && !baseRecord.department) {
      baseRecord.deptName = userInfo.organizeName || userInfo.departmentName || '';
    }

    // 年份固定为当前年份，仅展示用
    baseRecord.assessmentYear = currentYear;

    // 打开前置信息弹窗，手动选择人员性质、人员类别、技术职级
    openInitModal(true, { record: baseRecord });
  }

  // 前置信息选择完成后，覆盖对应字段再进入表单页
  function handleInitConfirm(updatedRecord: any) {
    if (!updatedRecord) return;

    const reportData: any = {
      ...updatedRecord,
      assessmentYear: new Date().getFullYear(),
      id: undefined, // 确保是新增上报
    };
    // 强制重新根据最新的技术职级等信息判断表单类型
    if (reportData.formType) {
      delete reportData.formType;
    }

    openFormModal(true, { record: reportData, fromDetail: true });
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
