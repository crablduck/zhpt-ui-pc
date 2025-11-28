<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <a-space>
            <a-button type="primary" @click="handleAddDepartment">
              新增考评专用科室
            </a-button>
            <a-button type="primary" ghost @click="handleSetRatio">
              设定分配比例
            </a-button>
          </a-space>
        </template>
        <template #bodyCell="{ column, record }">
          <!-- 考评人数 - 可点击 -->
          <template v-if="column.key === 'assessmentCount'">
            <a @click="handleAssessmentCount(record)">{{ record.assessmentCount }}</a>
          </template>
          <!-- 不定等级 - 可点击 -->
          <template v-else-if="column.key === 'uncertainLevel'">
            <a @click="handleUncertainLevel(record)">{{ record.uncertainLevel }}</a>
          </template>
          <!-- 不参与评价 - 可点击 -->
          <template v-else-if="column.key === 'notParticipate'">
            <a @click="handleNotParticipate(record)">{{ record.notParticipate }}</a>
          </template>
          <!-- 操作列 -->
          <template v-else-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>

    <!-- 表单弹窗 -->
    <FormPopup @register="registerFormPopup" @success="reload" />

    <!-- 分配比例弹窗 -->
    <RatioConfigModal @register="registerRatioModal" @success="reload" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { usePopup } from '/@/components/Popup';
  import { useModal } from '/@/components/Modal';
  import FormPopup from './FormPopup.vue';
  import RatioConfigModal from './components/RatioConfigModal.vue';
  import { getAssessmentConfigPageList } from '/@/api/hr/assessment';

  defineOptions({ name: 'PlanConfigIndex' });

  // 注册 Popup
  const [registerFormPopup, { openPopup: openFormPopup }] = usePopup();

  // 注册分配比例 Modal
  const [registerRatioModal, { openModal: openRatioModal }] = useModal();

  // 年份选项，从 year_config 接口获取
  const yearFilterOptions = ref<any[]>([]);

  const yesNoFilterOptions = [
    { fullName: '是', id: '是' },
    { fullName: '否', id: '否' },
  ];

  // 搜索表单配置
  const searchSchemas: FormSchema[] = [
    {
      field: 'year',
      label: '年份',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: yearFilterOptions,
        fieldNames: { label: 'fullName', value: 'id' },
        placeholder: '全部年份',
      },
      defaultValue: yearFilterOptions.value[0]?.id,
    },
    {
      field: 'departmentName',
      label: '考评科室名称',
      component: 'Input',
      colProps: { span: 6 },
    },
    {
      field: 'hasAssessmentGroup',
      label: '是否设置考评小组',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: yesNoFilterOptions,
        fieldNames: { label: 'fullName', value: 'id' },
        placeholder: '全部',
        allowClear: true,
      },
    },
    {
      field: 'participantMember',
      label: '参评成员',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入考评对应的员工1号',
      },
    },
  ];

  // 表格列定义
  const columns: BasicColumn[] = [
    {
      title: '考评科室名称',
      dataIndex: 'departmentName',
      width: 150,
      align: 'center',
    },
    {
      title: '考评科室类型',
      dataIndex: 'departmentType',
      width: 120,
      align: 'center',
    },
    {
      title: '是否设置考评小组',
      dataIndex: 'hasAssessmentGroup',
      width: 140,
      align: 'center',
    },
    {
      title: '科室成员',
      dataIndex: 'memberCount',
      width: 100,
      align: 'center',
    },
    {
      title: '考评人数',
      dataIndex: 'assessmentCount',
      key: 'assessmentCount',
      width: 100,
      align: 'center',
    },
    {
      title: '不定等级',
      dataIndex: 'uncertainLevel',
      key: 'uncertainLevel',
      width: 100,
      align: 'center',
    },
    {
      title: '不参与评价',
      dataIndex: 'notParticipate',
      key: 'notParticipate',
      width: 120,
      align: 'center',
    },
    {
      title: '创建人',
      dataIndex: 'creator',
      width: 100,
      align: 'center',
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      width: 160,
      align: 'center',
    },
    {
      title: '最后修改人',
      dataIndex: 'lastModifier',
      width: 120,
      align: 'center',
    },
    {
      title: '最后修改时间',
      dataIndex: 'lastModifyTime',
      width: 160,
      align: 'center',
    },
  ];

  // Mock API 函数
  const mockApi = (params) => {
    console.log('加载考评方案配置数据', params);
    return Promise.resolve({
      code: 200,
      msg: 'success',
      data: {
        list: [
          {
            id: '1',
            departmentName: '党委办公室',
            departmentType: '自有科室',
            hasAssessmentGroup: '否',
            memberCount: 3,
            assessmentCount: 2,
            uncertainLevel: 0,
            notParticipate: 1,
            creator: 'XXX',
            createTime: '2025-01-14 10:09:49',
            lastModifier: 'XXX',
            lastModifyTime: '2025-01-14 10:09:49',
          },
          {
            id: '2',
            departmentName: '人力资源处',
            departmentType: '自有科室',
            hasAssessmentGroup: '否',
            memberCount: 3,
            assessmentCount: 2,
            uncertainLevel: 0,
            notParticipate: 1,
            creator: 'XXX',
            createTime: '2025-01-14 10:09:49',
            lastModifier: 'XXX',
            lastModifyTime: '2025-01-14 10:09:49',
          },
          {
            id: '3',
            departmentName: '医务部',
            departmentType: '自有科室',
            hasAssessmentGroup: '否',
            memberCount: 3,
            assessmentCount: 2,
            uncertainLevel: 0,
            notParticipate: 1,
            creator: 'XXX',
            createTime: '2025-01-14 10:09:49',
            lastModifier: 'XXX',
            lastModifyTime: '2025-01-14 10:09:49',
          },
          {
            id: '4',
            departmentName: 'XX科室',
            departmentType: '自有科室',
            hasAssessmentGroup: '否',
            memberCount: 3,
            assessmentCount: 2,
            uncertainLevel: 0,
            notParticipate: 1,
            creator: 'XXX',
            createTime: '2025-01-14 10:09:49',
            lastModifier: 'XXX',
            lastModifyTime: '2025-01-14 10:09:49',
          },
          {
            id: '5',
            departmentName: '护士长小组',
            departmentType: '考评专用科室',
            hasAssessmentGroup: '否',
            memberCount: 100,
            assessmentCount: 100,
            uncertainLevel: 0,
            notParticipate: 0,
            creator: 'XXX',
            createTime: '2025-01-14 10:09:49',
            lastModifier: 'XXX',
            lastModifyTime: '2025-01-14 10:09:49',
          },
          {
            id: '6',
            departmentName: '科主任小组',
            departmentType: '考评专用科室',
            hasAssessmentGroup: '否',
            memberCount: 30,
            assessmentCount: 25,
            uncertainLevel: 5,
            notParticipate: 0,
            creator: 'XXX',
            createTime: '2025-01-14 10:09:49',
            lastModifier: 'XXX',
            lastModifyTime: '2025-01-14 10:09:49',
          },
        ],
        total: 6,
      },
    });
  };

  // 注册表格
  const [registerTable, { reload }] = useTable({
    api: mockApi,
    columns,
    formConfig: {
      labelWidth: 140,
      schemas: searchSchemas,
      autoSubmitOnEnter: true,
    },
    useSearchForm: true,
    showIndexColumn: false,
    bordered: true,
    showTableSetting: true,
    immediate: true,
    actionColumn: {
      width: 100,
      title: '操作',
      dataIndex: 'action',
      fixed: 'right',
    },
  });

  // 获取操作列配置
  function getTableActions(record: any): ActionItem[] {
    return [
      {
        label: '编辑',
        onClick: () => handleEdit(record),
      },
    ];
  }

  // 新增考评专用科室
  function handleAddDepartment() {
    console.log('新增考评专用科室');
    openFormPopup(true, {});
  }

  // 设定分配比例
  function handleSetRatio() {
    console.log('设定分配比例');
    openRatioModal(true, {});
  }

  // 考评人数点击
  function handleAssessmentCount(record: any) {
    console.log('考评人数点击:', record);
    // TODO: 实现考评人数查看功能
  }

  // 不定等级点击
  function handleUncertainLevel(record: any) {
    console.log('不定等级点击:', record);
    // TODO: 实现不定等级查看功能
  }

  // 不参与评价点击
  function handleNotParticipate(record: any) {
    console.log('不参与评价点击:', record);
    // TODO: 实现不参与评价查看功能
  }

  // 编辑
  function handleEdit(record: any) {
    console.log('编辑:', record);
    openFormPopup(true, { record });
  }

  // 加载年份选项
  async function loadYearOptions() {
    try {
      const res = await getAssessmentConfigPageList({
        currentPage: 1,
        pageSize: 999,
        sort: 'DESC',
        sidx: 'assessmentYear',
      });
      const list = res.data?.list || [];
      yearFilterOptions.value = list.map(item => ({
        fullName: String(item.assessmentYear),
        id: item.assessmentYear,
      }));
      // 如果有数据，设置默认值
      if (yearFilterOptions.value.length > 0) {
        searchSchemas[0].defaultValue = yearFilterOptions.value[0].id;
      }
    } catch (error) {
      console.error('加载年份选项失败:', error);
    }
  }

  onMounted(() => {
    loadYearOptions();
  });
</script>

<style lang="less" scoped>
  // 使用全局样式
</style>
