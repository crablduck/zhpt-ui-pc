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
            <template v-if="column.key === 'userPro'">
              {{ record.userProName || renderPersonnelType(record.userPro) }}
            </template>
            <template v-else-if="column.key === 'userType'">
              {{ record.userTypeName || renderPersonnelCategory(record.userType) }}
            </template>
            <template v-else-if="column.key === 'reportStatus'">
              {{ record.reportStatusName || (record.reportStatus === 0 ? '未上报' : record.reportStatus === 1 ? '已上报' : '') }}
            </template>
            <template v-else-if="column.key === 'action'">
              <a-button
                v-if="record.reportStatus === 0 || record.reportStatus === '0'"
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
  import { getDeptPoolPersonList, type DeptPoolPersonListItem } from '/@/api/hr/assessment';

  defineOptions({ name: 'ParticipantListModal' });

  const emit = defineEmits(['register']);

  // 搜索表单
  const searchForm = reactive({
    employeeNo: '',
    name: '',
    reportStatus: undefined as number | undefined,
  });

  // 加载状态
  const loading = ref(false);

  // 当前记录
  const currentRecord = ref<any>(null);

  // 上报状态选项
  const reportStatusOptions = ref([
    { fullName: '全部', id: undefined },
    { fullName: '未上报', id: 0 },
    { fullName: '已上报', id: 1 },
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
      dataIndex: 'assessmentYear',
      key: 'assessmentYear',
      width: 80,
      align: 'center',
    },
    {
      title: '工号',
      dataIndex: 'staffNumber',
      key: 'staffNumber',
      width: 100,
      align: 'center',
    },
    {
      title: '姓名',
      dataIndex: 'realName',
      key: 'realName',
      width: 100,
      align: 'center',
    },
    {
      title: '科室',
      dataIndex: 'deptName',
      key: 'deptName',
      width: 120,
      align: 'center',
    },
    {
      title: '人员性质',
      dataIndex: 'userPro',
      key: 'userPro',
      width: 100,
      align: 'center',
    },
    {
      title: '人员类别',
      dataIndex: 'userType',
      key: 'userType',
      width: 100,
      align: 'center',
    },
    {
      title: '技术职称',
      dataIndex: 'titlesLevelName',
      key: 'titlesLevelName',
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

  // 表格数据
  const tableData = ref<DeptPoolPersonListItem[]>([]);

  // 分页配置
  const pagination = reactive({
    current: 1,
    pageSize: 10,
    total: 0,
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
  async function loadData() {
    if (!currentRecord.value?.id) {
      console.warn('缺少 deptPoolId，无法加载数据');
      return;
    }

    loading.value = true;
    try {
      const res = await getDeptPoolPersonList(currentRecord.value.id, {
        staffNumber: searchForm.employeeNo || undefined,
        realName: searchForm.name || undefined,
        reportStatus: searchForm.reportStatus,
        pageSize: pagination.pageSize,
        currentPage: pagination.current,
      });

      const data = res.data;
      tableData.value = data.list || [];
      
      // 更新分页信息
      if (data.pagination) {
        pagination.total = data.pagination.total;
        pagination.current = data.pagination.currentPage;
        pagination.pageSize = data.pagination.pageSize;
      } else {
        // 如果没有分页信息，使用列表长度作为总数
        pagination.total = tableData.value.length;
      }
    } catch (error) {
      console.error('加载参评人数数据失败:', error);
      message.error('加载数据失败');
      tableData.value = [];
      pagination.total = 0;
    } finally {
      loading.value = false;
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
