<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="参评人数" width="90%" :footer="null">
    <div class="participant-list">
      <!-- 筛选区域 -->
      <div class="filter-section">
        <a-form layout="inline" :model="searchForm">
          <a-form-item label="工号">
            <a-input v-model:value="searchForm.employeeNo" placeholder="请输入工号" style="width: 150px" />
          </a-form-item>
          <a-form-item label="姓名">
            <a-input v-model:value="searchForm.name" placeholder="请输入姓名" style="width: 150px" />
          </a-form-item>
          <a-form-item label="上报状态">
            <a-select 
              v-model:value="searchForm.reportStatus" 
              placeholder="全部" 
              style="width: 150px" 
              :options="reportStatusOptions"
              :field-names="{ label: 'fullName', value: 'id' }" />
          </a-form-item>
          <a-form-item>
            <a-space>
              <a-button type="primary" @click="handleSearch">查询</a-button>
              <a-button @click="handleReset">重置</a-button>
            </a-space>
          </a-form-item>
        </a-form>
      </div>

      <!-- 表格区域 -->
      <div class="table-section">
        <a-table
          :columns="columns"
          :data-source="tableData"
          :pagination="pagination"
          :loading="loading"
          bordered
          size="middle"
          @change="handleTableChange">
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'personnelType'">
              {{ renderPersonnelType(record.personnelType) }}
            </template>
            <template v-else-if="column.key === 'personnelCategory'">
              {{ renderPersonnelCategory(record.personnelCategory) }}
            </template>
            <template v-else-if="column.key === 'action'">
              <a-button
                v-if="record.reportStatus === '未上报'"
                type="link"
                size="small"
                @click="handleUrge(record)">
                催报
              </a-button>
              <span v-else>——</span>
            </template>
          </template>
        </a-table>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive, onMounted } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';

  defineOptions({ name: 'ParticipantListModal' });

  const emit = defineEmits(['register']);

  // 搜索表单
  const searchForm = reactive({
    employeeNo: '',
    name: '',
    reportStatus: undefined,
  });

  // 加载状态
  const loading = ref(false);

  // 当前记录
  const currentRecord = ref<any>(null);

  // 上报状态选项
  const reportStatusOptions = ref([
    { fullName: '全部', id: undefined },
    { fullName: '未上报', id: '未上报' },
    { fullName: '已上报', id: '已上报' },
  ]);

  const userProOptions = ref<any[]>([]);
  const userTypeOptions = ref<any[]>([]);

  function findDictLabel(list: any[], code: any) {
    if (code === null || code === undefined || code === '') return '';
    const str = String(code);
    const item = list.find((d: any) => String(d.enCode) === str || String(d.id) === str || String(d.value) === str);
    return item?.fullName || str;
  }

  function renderPersonnelType(value: any) {
    return findDictLabel(userProOptions.value, value);
  }

  function renderPersonnelCategory(value: any) {
    return findDictLabel(userTypeOptions.value, value);
  }

  // 表格列定义
  const columns = [
    {
      title: '年份',
      dataIndex: 'year',
      key: 'year',
      width: 80,
      align: 'center',
    },
    {
      title: '工号',
      dataIndex: 'employeeNo',
      key: 'employeeNo',
      width: 100,
      align: 'center',
    },
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 100,
      align: 'center',
    },
    {
      title: '科室',
      dataIndex: 'department',
      key: 'department',
      width: 120,
      align: 'center',
    },
    {
      title: '人员性质',
      dataIndex: 'personnelType',
      key: 'personnelType',
      width: 100,
      align: 'center',
    },
    {
      title: '人员类别',
      dataIndex: 'personnelCategory',
      key: 'personnelCategory',
      width: 100,
      align: 'center',
    },
    {
      title: '技术职称',
      dataIndex: 'technicalTitle',
      key: 'technicalTitle',
      width: 150,
      align: 'center',
    },
    {
      title: '上报状态',
      dataIndex: 'reportStatus',
      key: 'reportStatus',
      width: 100,
      align: 'center',
    },
    {
      title: '上报时间',
      dataIndex: 'reportTime',
      key: 'reportTime',
      width: 150,
      align: 'center',
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      align: 'center',
      fixed: 'right',
    },
  ];

  // 表格数据 - Mock
  const tableData = ref([
    {
      id: 1,
      year: 2025,
      employeeNo: 'XXX',
      name: 'XXX',
      department: 'XXX',
      personnelType: '编内',
      personnelCategory: '医疗',
      technicalTitle: '专技一级（正高）',
      reportStatus: '未上报',
      reportTime: '——',
    },
    {
      id: 2,
      year: 2025,
      employeeNo: 'XXX',
      name: 'XXX',
      department: 'XXX',
      personnelType: '编外',
      personnelCategory: '医疗',
      technicalTitle: '专技五级（副高）',
      reportStatus: '未上报',
      reportTime: '——',
    },
    {
      id: 3,
      year: 2025,
      employeeNo: 'XXX',
      name: 'XXX',
      department: 'XXX',
      personnelType: '编外',
      personnelCategory: '医疗',
      technicalTitle: '专技六级（副高）',
      reportStatus: '已上报',
      reportTime: '2023-01-14 10:09:49',
    },
    {
      id: 4,
      year: 2025,
      employeeNo: 'XXX',
      name: 'XXX',
      department: 'XXX',
      personnelType: '编外',
      personnelCategory: '医疗',
      technicalTitle: '专技六级（副高）',
      reportStatus: '已上报',
      reportTime: '2023-01-14 10:09:49',
    },
    {
      id: 5,
      year: 2025,
      employeeNo: 'XXX',
      name: 'XXX',
      department: 'XXX',
      personnelType: '编外',
      personnelCategory: '医疗',
      technicalTitle: '专技六级（副高）',
      reportStatus: '已上报',
      reportTime: '2023-01-14 10:09:49',
    },
    {
      id: 6,
      year: 2025,
      employeeNo: 'XXX',
      name: 'XXX',
      department: 'XXX',
      personnelType: '编外',
      personnelCategory: '医疗',
      technicalTitle: '专技六级（副高）',
      reportStatus: '已上报',
      reportTime: '2023-01-14 10:09:49',
    },
    {
      id: 7,
      year: 2025,
      employeeNo: 'XXX',
      name: 'XXX',
      department: 'XXX',
      personnelType: '编外',
      personnelCategory: '医疗',
      technicalTitle: '专技六级（副高）',
      reportStatus: '已上报',
      reportTime: '2023-01-14 10:09:49',
    },
  ]);

  // 分页配置
  const pagination = reactive({
    current: 1,
    pageSize: 10,
    total: 7,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (total: number) => `共 ${total} 条`,
  });

  const [registerModal] = useModalInner((data) => {
    // 接收传入的数据
    currentRecord.value = data?.record || null;
    console.log('参评人数弹窗数据:', data);
    
    // 重置搜索表单
    searchForm.employeeNo = '';
    searchForm.name = '';
    searchForm.reportStatus = undefined;
    pagination.current = 1;

    // 加载数据
    loadData();
  });

  // 查询
  function handleSearch() {
    console.log('查询:', searchForm);
    pagination.current = 1;
    loadData();
  }

  // 重置
  function handleReset() {
    searchForm.employeeNo = '';
    searchForm.name = '';
    searchForm.reportStatus = undefined;
    pagination.current = 1;
    loadData();
  }

  // 表格变化
  function handleTableChange(pag: any) {
    pagination.current = pag.current;
    pagination.pageSize = pag.pageSize;
    loadData();
  }

  // 加载数据
  function loadData() {
    loading.value = true;
    // TODO: 调用接口加载数据
    console.log('加载参评人数数据...', {
      ...searchForm,
      recordId: currentRecord.value?.id,
      page: pagination.current,
      pageSize: pagination.pageSize,
    });
    setTimeout(() => {
      loading.value = false;
    }, 300);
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
    loadDictionaries();
  });

  // 催报
  function handleUrge(record: any) {
    console.log('催报:', record);
    // TODO: 调用催报接口
    message.success('催报通知已发送');
  }
</script>

<style lang="less" scoped>
  .participant-list {
    .filter-section {
      margin-bottom: 16px;
      padding: 16px;
      background: #fafafa;
      border-radius: 4px;
    }

    .table-section {
      :deep(.ant-table) {
        font-size: 13px;

        .ant-table-cell {
          padding: 10px 8px;
        }

        // 表头样式
        .ant-table-thead > tr > th {
          background: #fafafa;
          font-weight: 600;
        }
      }
    }
  }
</style>
