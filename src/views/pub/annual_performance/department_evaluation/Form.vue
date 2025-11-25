 
<template>
  <div class="assessment-form">
    <!-- 标题 -->
    <div class="page-header">
      <h1>2025年度考核办理表</h1>
    </div>

    <!-- 基本信息和统计 -->
    <div class="info-section">
      <div class="left-info">
        <div class="info-item">
          <span class="label">科室:</span>
          <span class="value">{{ departmentInfo.department }}</span>
        </div>
        <div class="info-item">
          <span class="label">考评人:</span>
          <span class="value">{{ departmentInfo.evaluator }}</span>
        </div>
      </div>
      <div class="right-info">
        <div class="stats-row">
          <span class="stats-label">编内体系标配:</span>
          <span>参评人员: {{ stats.internal.totalPersons }}人,</span>
          <span>计划优秀人员: {{ stats.internal.plannedExcellent }}人,</span>
          <span>已评优秀人员: {{ stats.internal.evaluatedExcellent }}人</span>
        </div>
        <div class="stats-row">
          <span class="stats-label">编外体系标配:</span>
          <span>参评人员: {{ stats.external.totalPersons }}人,</span>
          <span>计划优秀人员: {{ stats.external.plannedExcellent }}人,</span>
          <span>已评优秀人员: {{ stats.external.evaluatedExcellent }}人</span>
        </div>
      </div>
    </div>

    <!-- 考核类型标签页 -->
    <a-tabs v-model:activeKey="activeTabKey" @change="handleTabChange">
      <a-tab-pane v-for="tab in tabList" :key="tab.key" :tab="tab.title">
        <!-- 筛选区域 -->
        <div class="filter-section">
          <a-form layout="inline" :model="searchForm">
            <a-form-item label="工号">
              <a-input v-model:value="searchForm.employeeNo" placeholder="请输入工号" style="width: 180px" />
            </a-form-item>
            <a-form-item label="姓名">
              <a-input v-model:value="searchForm.name" placeholder="请输入姓名" style="width: 180px" />
            </a-form-item>
            <a-form-item label="考核年度">
              <a-select 
                v-model:value="searchForm.assessmentYear" 
                placeholder="全部" 
                style="width: 180px" 
                :options="yearOptions"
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

        <!-- 数据表格 -->
        <div class="table-section">
          <a-table
            :columns="tableColumns"
            :data-source="tableData"
            :scroll="{ x: 'max-content' }"
            :pagination="false"
            bordered
            size="middle">
            <!-- 工号列 -->
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'employeeNo'">
                {{ record.employeeNo }}
              </template>
              <!-- 姓名列 - 可点击 -->
              <template v-else-if="column.key === 'name'">
                <a @click="handleNameClick(record)">{{ record.name }}</a>
              </template>
              <!-- 评分列输入框 -->
              <template v-else-if="['theory1', 'learn1', 'solve1', 'work1'].includes(column.key)">
                 <a-input-number
                   v-model:value="record[column.key]"
                   style="width: 100%"
                   size="small"
                   :min="0"
                   :max="20"
                   @change="calculateBusinessScore(record)" />
              </template>
              <!-- 业务考核100分 -->
              <template v-else-if="column.key === 'businessScore'">
                {{ record.businessScore }}
              </template>
              <!-- 加分 -->
              <template v-else-if="column.key === 'bonusScore'">
                <a-input v-model:value="record.bonusScore" style="width: 100%" size="small" />
              </template>
              <!-- 职业道德考核 -->
              <template v-else-if="column.key === 'moralScore'">
                <a-input v-model:value="record.moralScore" style="width: 100%" size="small" />
              </template>
              <!-- 等级 -->
              <template v-else-if="column.key === 'businessGrade'">
                <a-select
                  v-model:value="record.businessGrade"
                  style="width: 100%"
                  :options="gradeOptions"
                  :field-names="{ label: 'fullName', value: 'id' }"
                  size="small" />
              </template>
              <!-- 备注 -->
              <template v-else-if="column.key === 'remark'">
                <a-input v-model:value="record.remark" style="width: 100%" size="small" />
              </template>
              <!-- 操作列 -->
              <template v-else-if="column.key === 'action'">
                <a-button type="link" size="small" @click="handleRollback(record)">回退</a-button>
              </template>
            </template>
          </a-table>
        </div>
      </a-tab-pane>
    </a-tabs>

    <!-- 回退原因弹窗 -->
    <RollbackModal @register="registerRollbackModal" @success="handleRollbackSuccess" />

    <!-- 姓名详情弹窗 -->
    <EmployeeDetailModal @register="registerEmployeeDetailModal" />
  </div>
</template>

<script lang="ts" setup>
  import { reactive, ref, onMounted, computed } from 'vue';
  import { useModal } from '/@/components/Modal';
  import EmployeeDetailModal from './components/EmployeeDetailModal.vue';
  import RollbackModal from './components/RollbackModal.vue';

  defineOptions({ name: 'DepartmentEvaluationForm' });

  // 基本信息
  const departmentInfo = ref({
    department: 'XXXX',
    evaluator: 'XXX',
  });

  // 统计信息
  const stats = ref({
    internal: {
      totalPersons: 51,
      plannedExcellent: 10,
      evaluatedExcellent: 8,
    },
    external: {
      totalPersons: 10,
      plannedExcellent: 4,
      evaluatedExcellent: 4,
    },
  });

  // Tab标签数据 - Mock
  const tabList = ref([
    { key: 'junior', title: '初级卫生技术人员考核' },
    { key: 'intermediate', title: '中级卫生技术人员考核' },
    { key: 'senior', title: '高级卫生技术人员考核' },
    { key: 'administrative', title: '行政工勤工程人员考核' },
    { key: 'contract', title: '编外专业技术人员考核' },
  ]);

  const activeTabKey = ref('junior');

  // 搜索表单
  const searchForm = reactive({
    employeeNo: '',
    name: '',
    assessmentYear: undefined,
  });

  // 年度选项
  const yearOptions = ref([
    { fullName: '全部', id: undefined },
    { fullName: '2025', id: 2025 },
    { fullName: '2024', id: 2024 },
    { fullName: '2023', id: 2023 },
  ]);

  // 等级选项
  const gradeOptions = ref([
    { fullName: '合格', id: '合格' },
    { fullName: '优秀', id: '优秀' },
    { fullName: '良好', id: '良好' },
  ]);

  // 表格列配置 - Mock (根据接口返回动态生成)
  const tableColumns = computed(() => {
    // 基础列
    const baseColumns = [
      {
        title: '工号',
        key: 'employeeNo',
        dataIndex: 'employeeNo',
        width: 100,
        fixed: 'left',
      },
      {
        title: '姓名',
        key: 'name',
        dataIndex: 'name',
        width: 100,
        fixed: 'left',
      },
    ];

    // 专业技术识和能力评分列 - Mock数据
    const skillColumns = [
      {
        title: '专业理论知识',
        children: [
          { title: '熟悉', children: [{ title: '20', dataIndex: 'theory1', key: 'theory1', width: 60, customCell: () => ({ colSpan: 4 }) }] },
          { title: '较系统掌握', children: [{ title: '17', dataIndex: 'theory2', key: 'theory2', width: 60, customCell: () => ({ colSpan: 0 }) }] },
          { title: '基本掌握', children: [{ title: '13', dataIndex: 'theory3', key: 'theory3', width: 60, customCell: () => ({ colSpan: 0 }) }] },
          { title: '差', children: [{ title: '10', dataIndex: 'theory4', key: 'theory4', width: 60, customCell: () => ({ colSpan: 0 }) }] },
        ],
      },
      {
        title: '学习、应用新技术能力',
        children: [
          { title: '优', children: [{ title: '20', dataIndex: 'learn1', key: 'learn1', width: 60, customCell: () => ({ colSpan: 4 }) }] },
          { title: '良', children: [{ title: '17', dataIndex: 'learn2', key: 'learn2', width: 60, customCell: () => ({ colSpan: 0 }) }] },
          { title: '中', children: [{ title: '13', dataIndex: 'learn3', key: 'learn3', width: 60, customCell: () => ({ colSpan: 0 }) }] },
          { title: '差', children: [{ title: '10', dataIndex: 'learn4', key: 'learn4', width: 60, customCell: () => ({ colSpan: 0 }) }] },
        ],
      },
      {
        title: '解决业务技术问题能力',
        children: [
          { title: '优', children: [{ title: '20', dataIndex: 'solve1', key: 'solve1', width: 60, customCell: () => ({ colSpan: 4 }) }] },
          { title: '良', children: [{ title: '17', dataIndex: 'solve2', key: 'solve2', width: 60, customCell: () => ({ colSpan: 0 }) }] },
          { title: '中', children: [{ title: '13', dataIndex: 'solve3', key: 'solve3', width: 60, customCell: () => ({ colSpan: 0 }) }] },
          { title: '差', children: [{ title: '10', dataIndex: 'solve4', key: 'solve4', width: 60, customCell: () => ({ colSpan: 0 }) }] },
        ],
      },
      {
        title: '工作成绩',
        children: [
          { title: '突出', children: [{ title: '20', dataIndex: 'work1', key: 'work1', width: 60, customCell: () => ({ colSpan: 4 }) }] },
          { title: '较突出', children: [{ title: '17', dataIndex: 'work2', key: 'work2', width: 60, customCell: () => ({ colSpan: 0 }) }] },
          { title: '一般', children: [{ title: '13', dataIndex: 'work3', key: 'work3', width: 60, customCell: () => ({ colSpan: 0 }) }] },
          { title: '差', children: [{ title: '10', dataIndex: 'work4', key: 'work4', width: 60, customCell: () => ({ colSpan: 0 }) }] },
        ],
      },
    ];

    // 业务考核相关列
    const assessmentColumns = [
      {
        title: '考核结果',
        children: [
          {
            title: '业务考核100分',
            dataIndex: 'businessScore',
            key: 'businessScore',
            width: 100,
          },
          {
            title: '加分',
            dataIndex: 'bonusScore',
            key: 'bonusScore',
            width: 80,
          },
          {
            title: '职业道德考核',
            dataIndex: 'moralScore',
            key: 'moralScore',
            width: 100,
          },
          {
            title: '等级',
            key: 'businessGrade',
            dataIndex: 'businessGrade',
            width: 100,
          },
        ],
      },
      {
        title: '备注',
        key: 'remark',
        dataIndex: 'remark',
        width: 150,
      },
      {
        title: '操作',
        key: 'action',
        width: 80,
        fixed: 'right',
      },
    ];

    return [...baseColumns, ...skillColumns, ...assessmentColumns];
  });

  // 表格数据 - Mock
  const tableData = ref([
    {
      id: 1,
      employeeNo: 'x0103',
      name: '胡建中',
      theory1: '',
      learn1: '',
      solve1: '',
      work1: '',
      businessScore: 87,
      bonusScore: '',
      moralScore: '',
      businessGrade: '合格',
      remark: '',
    },
    {
      id: 2,
      employeeNo: 'x0011',
      name: '姚蝶',
      theory1: '',
      learn1: '',
      solve1: '',
      work1: '',
      businessScore: 77,
      bonusScore: '',
      moralScore: '',
      businessGrade: '合格',
      remark: '',
    },
    {
      id: 3,
      employeeNo: 'x0004',
      name: '蔡利娜',
      theory1: '',
      learn1: '',
      solve1: '',
      work1: '',
      businessScore: 95,
      bonusScore: '',
      moralScore: '',
      businessGrade: '优秀',
      remark: '',
    },
  ]);

  // 回退弹窗 - 使用 useModal
  const [registerRollbackModal, { openModal: openRollbackModal }] = useModal();

  // 姓名详情弹窗 - 使用 useModal
  const [registerEmployeeDetailModal, { openModal: openEmployeeDetailModal }] = useModal();

  // Tab切换
  function handleTabChange(key: string) {
    console.log('Tab切换:', key);
    // 切换tab后重新加载数据
    loadTableData();
  }

  // 查询
  function handleSearch() {
    console.log('查询:', searchForm);
    loadTableData();
  }

  // 重置
  function handleReset() {
    searchForm.employeeNo = '';
    searchForm.name = '';
    searchForm.assessmentYear = undefined;
    loadTableData();
  }

  // 加载表格数据
  function loadTableData() {
    // TODO: 调用接口加载数据
    console.log('加载表格数据...');
  }

  // 姓名点击
  function handleNameClick(record: any) {
    console.log('点击姓名:', record);
    openEmployeeDetailModal(true, {
      record,
      assessmentYear: 2024,
    });
  }

  // 计算业务考核分数
  function calculateBusinessScore(record: any) {
    const theory = Number(record.theory1) || 0;
    const learn = Number(record.learn1) || 0;
    const solve = Number(record.solve1) || 0;
    const work = Number(record.work1) || 0;
    record.businessScore = theory + learn + solve + work;
  }

  // 回退操作
  function handleRollback(record: any) {
    console.log('回退操作:', record);
    openRollbackModal(true, { record });
  }

  // 回退成功回调
  function handleRollbackSuccess() {
    // 刷新表格数据
    loadTableData();
  }

  onMounted(() => {
    // 初始化加载数据
    loadTableData();
  });
</script>

<style lang="less" scoped>
  .assessment-form {
    padding: 20px;
    background: #fff;

    .page-header {
      text-align: center;
      margin-bottom: 20px;

      h1 {
        font-size: 24px;
        font-weight: 600;
        color: #333;
        margin: 0;
      }
    }

    .info-section {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 20px;
      padding: 16px;
      background: #f5f5f5;
      border-radius: 4px;

      .left-info {
        display: flex;
        gap: 40px;

        .info-item {
          display: flex;
          align-items: center;
          gap: 8px;

          .label {
            font-weight: 500;
            color: #666;
          }

          .value {
            color: #333;
          }
        }
      }

      .right-info {
        display: flex;
        flex-direction: column;
        gap: 8px;

        .stats-row {
          display: flex;
          gap: 12px;
          font-size: 14px;

          .stats-label {
            font-weight: 500;
            color: #666;
          }

          span {
            color: #333;
          }
        }
      }
    }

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
          padding: 8px;
        }

        // 表头样式
        .ant-table-thead > tr > th {
          background: #fafafa;
          font-weight: 600;
          text-align: center;
        }

        // 单元格居中
        .ant-table-tbody > tr > td {
          text-align: center;
        }

        // 输入框和选择器样式
        .ant-input,
        .ant-select {
          text-align: left;
        }
      }
    }

    // Tab样式
    :deep(.ant-tabs) {
      .ant-tabs-tab {
        font-size: 14px;
        padding: 8px 16px;
      }
    }
  }
</style>