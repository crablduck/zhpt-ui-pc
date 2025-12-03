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
          <template v-if="column.key === 'participantCount'">
            <a @click="handleAssessmentCount(record)">{{ record.participantCount }}</a>
          </template>
          <!-- 不定等级 - 可点击 -->
          <template v-else-if="column.key === 'undeterminedGradeCount'">
            <a @click="handleUncertainLevel(record)">{{ record.undeterminedGradeCount }}</a>
          </template>
          <!-- 不参与评价 - 可点击 -->
          <template v-else-if="column.key === 'notParticipatingCount'">
            <a @click="handleNotParticipate(record)">{{ record.notParticipatingCount }}</a>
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
  import { ref, onMounted, nextTick } from 'vue';
  import { message } from 'ant-design-vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { usePopup } from '/@/components/Popup';
  import { useModal } from '/@/components/Modal';
  import FormPopup from './FormPopup.vue';
  import RatioConfigModal from './components/RatioConfigModal.vue';
  import { getAssessmentConfigPageList, getAssessmentDeptpoolPageList, getAssessmentDeptpoolDetail, deleteAssessmentDeptpool } from '/@/api/hr/assessment';

  defineOptions({ name: 'PlanConfigIndex' });

  // 注册 Popup
  const [registerFormPopup, { openPopup: openFormPopup }] = usePopup();

  // 注册分配比例 Modal
  const [registerRatioModal, { openModal: openRatioModal }] = useModal();

  // 年份选项，从 year_config 接口获取
  const yearFilterOptions = ref<any[]>([]);

  const yesNoFilterOptions = [
    { fullName: '是', id: '1' },
    { fullName: '否', id: '0' },
  ];

  // 搜索表单配置
  const searchSchemas: FormSchema[] = [
    {
      field: 'assessmentYear',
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
      field: 'deptName',
      label: '考评科室名称',
      component: 'Input',
      colProps: { span: 6 },
    },
    {
      field: 'hasCheckGroup',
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
      field: 'participantName',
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
      dataIndex: 'deptName',
      width: 150,
      align: 'center',
    },
    {
      title: '考评科室类型',
      dataIndex: 'deptTypeName',
      width: 120,
      align: 'center',
    },
    {
      title: '是否设置考评小组',
      dataIndex: 'hasCheckGroupName',
      width: 140,
      align: 'center',
    },
    {
      title: '科室成员',
      dataIndex: 'deptMemberCount',
      width: 100,
      align: 'center',
    },
    {
      title: '考评人数',
      dataIndex: 'participantCount',
      key: 'participantCount',
      width: 100,
      align: 'center',
    },
    {
      title: '不定等级',
      dataIndex: 'undeterminedGradeCount',
      key: 'undeterminedGradeCount',
      width: 100,
      align: 'center',
    },
    {
      title: '不参与评价',
      dataIndex: 'notParticipatingCount',
      key: 'notParticipatingCount',
      width: 120,
      align: 'center',
    },
    {
      title: '创建人',
      dataIndex: 'createUserName',
      width: 100,
      align: 'center',
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      width: 160,
      align: 'center',
      format: 'date|YYYY-MM-DD',
    },
    {
      title: '最后修改人',
      dataIndex: 'modifyUserName',
      width: 120,
      align: 'center',
    },
    {
      title: '最后修改时间',
      dataIndex: 'modifyTime',
      width: 160,
      align: 'center',
      format: 'date|YYYY-MM-DD',
    },
  ];

  // API 调用函数
  const fetchData = async (params) => {
    try {
      const res = await getAssessmentDeptpoolPageList(params);
      return res;
    } catch (error) {
      console.error('加载考评科室数据失败:', error);
      throw error;
    }
  };

  // 注册表格
  const [registerTable, { reload, getForm }] = useTable({
    api: fetchData,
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
    immediate: false, // 改为 false，等年份加载完再查询
    actionColumn: {
      width: 100,
      title: '操作',
      dataIndex: 'action',
      fixed: 'right',
    },
  });

  // 获取操作列配置
  function getTableActions(record: any): ActionItem[] {
    const actions: ActionItem[] = [
      {
        label: '编辑',
        onClick: () => handleEdit(record),
      },
    ];

    // 仅考评专用科室（deptType === 1）允许删除
    if (record.deptType === 1) {
      actions.push({
        label: '删除',
        color: 'error',
        popConfirm: {
          title: '确定要删除该考评科室吗？',
          placement: 'left',
          confirm: () => handleDelete(record),
        },
      });
    }

    return actions;
  }

  // 新增考评专用科室
  function handleAddDepartment() {
    console.log('新增考评专用科室');
    openFormPopup(true, {});
  }

  // 设定分配比例
  async function handleSetRatio() {
    try {
      const form = getForm();
      let configYear: number | undefined = undefined;
      if (form && form.getFieldsValue) {
        const values = await form.getFieldsValue();
        configYear = values?.assessmentYear;
      }

      openRatioModal(true, { configYear });
    } catch (error) {
      console.error('打开分配比例弹窗失败:', error);
      openRatioModal(true, {});
    }
  }

  // 考评人数点击 -> 打开表单并定位到“科室成员”Tab
  async function handleAssessmentCount(record: any) {
    try {
      const res = await getAssessmentDeptpoolDetail(record.assessmentYear, record.id);
      openFormPopup(true, { record: res.data, activeTab: 'members' });
    } catch (error) {
      console.error('加载考评科室详情失败:', error);
    }
  }

  // 不定等级点击 -> 打开表单并定位到“不定等次”Tab
  async function handleUncertainLevel(record: any) {
    try {
      const res = await getAssessmentDeptpoolDetail(record.assessmentYear, record.id);
      openFormPopup(true, { record: res.data, activeTab: 'uncertainLevel' });
    } catch (error) {
      console.error('加载考评科室详情失败:', error);
    }
  }

  // 不参与评价点击 -> 打开表单并定位到“不参加评价”Tab
  async function handleNotParticipate(record: any) {
    try {
      const res = await getAssessmentDeptpoolDetail(record.assessmentYear, record.id);
      openFormPopup(true, { record: res.data, activeTab: 'notParticipate' });
    } catch (error) {
      console.error('加载考评科室详情失败:', error);
    }
  }

  // 编辑
  async function handleEdit(record: any) {
    try {
      // 调用详情接口获取完整数据
      const res = await getAssessmentDeptpoolDetail(record.assessmentYear, record.id);
      openFormPopup(true, { record: res.data });
    } catch (error) {
      console.error('获取考评科室详情失败:', error);
    }
  }

  // 删除（仅考评专用科室）
  async function handleDelete(record: any) {
    try {
      await deleteAssessmentDeptpool(record.id);
      message.success('删除成功');
      reload();
    } catch (error) {
      console.error('删除考评科室失败:', error);
      message.error('删除失败');
    }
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
      // 如果有数据，设置默认值并触发查询
      if (yearFilterOptions.value.length > 0) {
        const defaultYear = yearFilterOptions.value[0].id;
        searchSchemas[0].defaultValue = defaultYear;
        // 使用 nextTick 确保表单初始化后再设置值
        await nextTick();
        try {
          const form = getForm();
          if (form) {
            await form.setFieldsValue({ assessmentYear: defaultYear });
            reload();
          }
        } catch (error) {
          console.error('设置表单默认值失败:', error);
          // 如果设置失败，直接触发查询
          reload();
        }
      }
    } catch (error) {
      console.error('加载年份选项失败:', error);
    }
  }

  onMounted(async () => {
    // 等待表格初始化完成
    await nextTick();
    // 稍微延迟一下，确保表单完全准备好
    setTimeout(() => {
      loadYearOptions();
    }, 100);
  });
</script>

<style lang="less" scoped>
  // 使用全局样式
</style>
