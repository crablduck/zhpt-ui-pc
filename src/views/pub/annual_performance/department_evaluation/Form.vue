<template>
  <div class="assessment-form">
    <!-- 标题 -->
    <div class="page-header">
      <h1>2025年度考核办理表</h1>
    </div>

    <Spin :spinning="loading" tip="办理表生成中..." size="large">
      <div class="spin-content">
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
                <a-form-item label="考评结果">
                  <a-select
                    v-model:value="searchForm.assessmentResult"
                    placeholder="全部"
                    style="width: 180px"
                    :options="assessmentResultOptions"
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
              <a-table :columns="tableColumns" :data-source="tableData" :scroll="{ x: 'max-content' }" :pagination="false" bordered size="middle">
                <!-- 工号列 -->
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'employeeNo'">
                    {{ record.employeeNo }}
                  </template>
                  <!-- 姓名列 - 可点击 -->
                  <template v-else-if="column.key === 'name'">
                    <a @click="handleNameClick(record)">{{ record.name }}</a>
                  </template>
                  <!-- 模板指标列输入框（横跨所有子列） -->
                  <template v-else-if="column.dataIndex && String(column.dataIndex).startsWith('quota_')">
                    <a-input-number
                      v-model:value="record[column.dataIndex]"
                      style="width: 100%"
                      size="small"
                      :min="0"
                      :max="100"
                      @change="calculateBusinessScore(record)" />
                  </template>
                  <!-- 评分列输入框（旧静态示例） -->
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
      </div>
    </Spin>

    <!-- 回退原因弹窗 -->
    <RollbackModal @register="registerRollbackModal" @success="handleRollbackSuccess" />

    <!-- 姓名详情弹窗 -->
    <EmployeeDetailModal @register="registerEmployeeDetailModal" />
  </div>
</template>

<script lang="ts" setup>
  import { Spin } from 'ant-design-vue';
  import { reactive, ref, onMounted, computed } from 'vue';
  import { useModal } from '/@/components/Modal';
  import EmployeeDetailModal from './components/EmployeeDetailModal.vue';
  import RollbackModal from './components/RollbackModal.vue';
  import { getTemplateList, getQuotasDetailTreeByTemplate, type TemplateListItem, type QuotasDetailItem } from '/@/api/hr/quotasTemplate';
  import { getAssessmentAuditDeptDetail, type AssessmentAuditDetailVO, type AssessmentMemberVO } from '/@/api/hr/assessment';

  defineOptions({ name: 'DepartmentEvaluationForm' });

  // 当前审核的科室信息（从弹窗传入）
  const currentDeptPoolId = ref<string>('');
  const currentAssessmentYear = ref<number>(new Date().getFullYear());

  // 基本信息
  const departmentInfo = ref({
    department: '',
    evaluator: '',
  });

  // 统计信息
  const stats = ref({
    internal: {
      totalPersons: 0,
      plannedExcellent: 0,
      evaluatedExcellent: 0,
    },
    external: {
      totalPersons: 0,
      plannedExcellent: 0,
      evaluatedExcellent: 0,
    },
  });

  // Tab 标签数据（来自考核模板）
  const tabList = ref<{ key: string; title: string }[]>([]);

  const activeTabKey = ref<string>('');

  // Loading 状态
  const loading = ref(false);

  // 搜索表单
  const searchForm = reactive({
    employeeNo: '',
    name: '',
    assessmentResult: '',
  });

  // 考评结果筛选项
  const assessmentResultOptions = ref([
    { fullName: '全部', id: '' },
    { fullName: '优秀', id: '优秀' },
    { fullName: '合格', id: '合格' },
    { fullName: '基本合格', id: '基本合格' },
    { fullName: '不合格', id: '不合格' },
    { fullName: '未评价', id: '未评价' },
  ]);

  // 等级选项（考核结果中的等级）
  const gradeOptions = ref([
    { fullName: '优秀', id: '优秀' },
    { fullName: '合格', id: '合格' },
    { fullName: '基本合格', id: '基本合格' },
    { fullName: '不合格', id: '不合格' },
  ]);

  // 模板指标列（通过模板接口生成）
  const skillColumns = ref<any[]>([]);

  // 缓存每个模板的指标列，避免重复加载
  const skillColumnsCache = new Map<string, any[]>();

  // 缓存每个模板的人员数据
  const templateDataCache = new Map<string, any[]>();

  // 表格列配置（基础列 + 模板指标列 + 考核结果列）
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

    return [...baseColumns, ...skillColumns.value, ...assessmentColumns];
  });

  // 加载模板列表，生成 Tab
  async function loadTemplateTabs() {
    console.log('开始加载模板列表...');
    loading.value = true;
    const startTime = Date.now();
    try {
      const res = await getTemplateList();
      const list: TemplateListItem[] = res.data || [];
      console.log('模板列表加载完成:', list.length, '个模板');
      tabList.value = list.map(item => ({
        key: item.id,
        title: item.templateName,
      }));
      if (tabList.value.length > 0 && !activeTabKey.value) {
        const firstKey = tabList.value[0].key;
        activeTabKey.value = firstKey;
        await loadTemplateColumns(firstKey);
      }
    } catch (error) {
      console.error('加载模板列表失败:', error);
      tabList.value = [];
      skillColumns.value = [];
    } finally {
      const elapsed = Date.now() - startTime;
      const minDelay = 300;
      if (elapsed < minDelay) {
        await new Promise(resolve => setTimeout(resolve, minDelay - elapsed));
      }
      console.log('loading 结束，总耗时:', Date.now() - startTime, 'ms');
      loading.value = false;
    }
  }

  // 根据模板加载指标树并构建表格列（带缓存）
  async function loadTemplateColumns(templateId: string) {
    if (!templateId) {
      skillColumns.value = [];
      return;
    }

    // 如果已缓存，直接使用
    if (skillColumnsCache.has(templateId)) {
      console.log('使用缓存的模板指标列:', templateId);
      skillColumns.value = skillColumnsCache.get(templateId)!;
      return;
    }

    console.log('开始加载模板指标树:', templateId);
    loading.value = true;
    const startTime = Date.now();
    try {
      const res = await getQuotasDetailTreeByTemplate(templateId);
      const flatList: QuotasDetailItem[] = res.data || [];
      console.log('指标树加载完成:', flatList.length, '个指标');
      const tree = buildQuotaTree(flatList, templateId);
      const columns = buildSkillColumnsFromTree(tree);
      
      // 缓存指标列
      skillColumnsCache.set(templateId, columns);
      skillColumns.value = columns;
      
      console.log('表头列构建完成:', skillColumns.value.length, '个一级指标');
    } catch (error) {
      console.error('加载模板指标树失败:', error);
      skillColumns.value = [];
    } finally {
      const elapsed = Date.now() - startTime;
      const minDelay = 300;
      if (elapsed < minDelay) {
        await new Promise(resolve => setTimeout(resolve, minDelay - elapsed));
      }
      console.log('loading 结束，总耗时:', Date.now() - startTime, 'ms');
      loading.value = false;
    }
  }

  // 加载模板下的人员数据（从 membersByType 中根据 assessmentType 过滤）
  async function loadTemplatePersonnelData(templateId: string) {
    if (!templateId) {
      allTableData.value = [];
      return;
    }

    // 如果已缓存，直接使用
    if (templateDataCache.has(templateId)) {
      console.log('使用缓存的人员数据:', templateId);
      allTableData.value = templateDataCache.get(templateId)!;
      loadTableData(); // 应用筛选
      return;
    }

    console.log('开始加载模板人员数据:', templateId);
    
    // 从已加载的科室详情中获取对应模板的人员数据
    const membersByType = auditDetailData.value?.membersByType || {};
    const membersForTemplate: AssessmentMemberVO[] = membersByType[templateId] || [];
    
    // 将后端字段映射为前端字段
    const mappedData = membersForTemplate.map(member => {
      const row: any = {
        assessmentId: member.assessmentId,
        userId: member.userId,
        employeeNo: member.staffNumber, // 文档字段：staffNumber
        name: member.realName, // 文档字段：realName
        businessScore: member.businessScore || 0, // 文档字段：businessScore
        bonusScore: member.addScore || '', // 文档字段：addScore
        moralScore: member.professionalScore || '', // 文档字段：professionalScore
        businessGrade: member.scoreLevel || '', // 文档字段：scoreLevel
        remark: member.note || '', // 文档字段：note
      };
      
      // 映射 quotascoreList 到 quota_ 前缀的字段
      if (member.quotascoreList && member.quotascoreList.length > 0) {
        member.quotascoreList.forEach(item => {
          row[`quota_${item.quotasId}`] = item.score || 0;
        });
      }
      
      return row;
    });
    
    // 缓存人员数据
    templateDataCache.set(templateId, mappedData);
    allTableData.value = mappedData;
    
    console.log('人员数据加载完成:', mappedData.length, '人');
    
    // 应用筛选
    loadTableData();
  }

  // 将后端返回的扁平指标列表按 parentId 构造成树
  function buildQuotaTree(list: QuotasDetailItem[], templateId: string): QuotasDetailItem[] {
    const nodeMap = new Map<string, QuotasDetailItem & { children?: QuotasDetailItem[] }>();
    const roots: (QuotasDetailItem & { children?: QuotasDetailItem[] })[] = [];

    list.forEach(item => {
      nodeMap.set(item.id, { ...item, children: [] });
    });

    list.forEach(item => {
      const node = nodeMap.get(item.id)!;
      const parentId = item.parentId;
      if (!parentId || parentId === templateId) {
        roots.push(node);
      } else {
        const parent = nodeMap.get(parentId);
        if (parent) {
          if (!parent.children) parent.children = [];
          parent.children.push(node);
        } else {
          roots.push(node);
        }
      }
    });

    const sortNodes = (nodes: (QuotasDetailItem & { children?: QuotasDetailItem[] })[]) => {
      nodes.sort((a, b) => (a.sortSeq || 0) - (b.sortSeq || 0));
      nodes.forEach(n => {
        if (n.children && n.children.length) sortNodes(n.children as any);
      });
    };

    sortNodes(roots);
    return roots;
  }

  // 将指标树转换为表格多级表头配置
  function buildSkillColumnsFromTree(tree: QuotasDetailItem[]): any[] {
    return tree.map(level1Node => {
      const children = level1Node.children || [];
      const childCount = children.length;

      const col: any = {
        title: level1Node.title,
        key: level1Node.id,
        children: children.map((level2Node, index) => ({
          title: level2Node.title,
          key: level2Node.id,
          children: [
            {
              title: level2Node.score != null ? String(level2Node.score) : '',
              dataIndex: `quota_${level1Node.id}`,
              key: `${level1Node.id}_${level2Node.id}`,
              width: 80,
              customCell: () => ({
                colSpan: index === 0 ? childCount : 0,
              }),
            },
          ],
        })),
      };

      return col;
    });
  }

  // 表格数据（当前 Tab 的完整数据）
  const allTableData = ref<any[]>([]);

  const tableData = ref<any[]>([]);

  // 回退弹窗 - 使用 useModal
  const [registerRollbackModal, { openModal: openRollbackModal }] = useModal();

  // 姓名详情弹窗 - 使用 useModal
  const [registerEmployeeDetailModal, { openModal: openEmployeeDetailModal }] = useModal();

  // Tab切换
  async function handleTabChange(key: string) {
    console.log('Tab切换:', key);
    activeTabKey.value = key;
    
    // 加载模板指标列（如果已缓存则直接使用）
    await loadTemplateColumns(key);
    
    // 加载该模板下的人员数据
    await loadTemplatePersonnelData(key);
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
    searchForm.assessmentResult = '';
    loadTableData();
  }

  // 加载表格数据
  function loadTableData() {
    // 当前设计：前端根据筛选条件在本地数据中过滤
    console.log('加载表格数据...');
    applyFilter();
  }

  // 前端筛选逻辑
  function applyFilter() {
    let list = [...allTableData.value];

    if (searchForm.employeeNo) {
      const keyword = String(searchForm.employeeNo).trim();
      list = list.filter(item => item.employeeNo && String(item.employeeNo).includes(keyword));
    }

    if (searchForm.name) {
      const keyword = String(searchForm.name).trim();
      list = list.filter(item => item.name && String(item.name).includes(keyword));
    }

    if (searchForm.assessmentResult) {
      if (searchForm.assessmentResult === '未评价') {
        list = list.filter(item => !item.businessGrade);
      } else {
        list = list.filter(item => item.businessGrade === searchForm.assessmentResult);
      }
    }

    tableData.value = list;
  }

  // 姓名点击
  function handleNameClick(record: any) {
    console.log('点击姓名:', record);
    openEmployeeDetailModal(true, {
      record,
      assessmentYear: 2024,
    });
  }

  // 计算业务考核分数（业务考核100分 = 前面所有指标得分之和）
  function calculateBusinessScore(record: any) {
    let total = 0;

    // 动态模板指标列：所有 quota_ 开头的字段
    Object.keys(record).forEach(key => {
      if (key.startsWith('quota_')) {
        const val = Number(record[key]);
        if (!Number.isNaN(val)) total += val;
      }
    });

    // 兼容旧静态示例字段
    const theory = Number(record.theory1) || 0;
    const learn = Number(record.learn1) || 0;
    const solve = Number(record.solve1) || 0;
    const work = Number(record.work1) || 0;
    total += theory + learn + solve + work;

    record.businessScore = total;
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

  // 存储科室审核详情数据
  const auditDetailData = ref<AssessmentAuditDetailVO | null>(null);

  // 初始化：从弹窗传入的数据加载科室详情
  async function init(record: any) {
    console.log('初始化科室考评表单:', record);
    
    if (!record || !record.id) {
      console.error('缺少 deptPoolId');
      return;
    }
    
    currentDeptPoolId.value = record.id;
    currentAssessmentYear.value = record.year || new Date().getFullYear();
    
    // 加载科室审核详情
    await loadAuditDetail();
    
    // 加载模板列表
    await loadTemplateTabs();
  }

  // 加载科室审核详情
  async function loadAuditDetail() {
    if (!currentDeptPoolId.value) return;
    
    loading.value = true;
    try {
      const res = await getAssessmentAuditDeptDetail(
        currentDeptPoolId.value,
        currentAssessmentYear.value
      );
      
      auditDetailData.value = res.data;
      
      // 更新基本信息
      departmentInfo.value = {
        department: res.data.deptName || '',
        evaluator: res.data.reviewerName || '',
      };
      
      // 更新统计信息（从 internalExcellentIndicators 和 externalExcellentIndicators 中获取）
      const internal = res.data.internalExcellentIndicators || {};
      const external = res.data.externalExcellentIndicators || {};
      
      stats.value = {
        internal: {
          totalPersons: internal.totalPersons || 0,
          plannedExcellent: internal.plannedExcellent || 0,
          evaluatedExcellent: internal.evaluatedExcellent || 0,
        },
        external: {
          totalPersons: external.totalPersons || 0,
          plannedExcellent: external.plannedExcellent || 0,
          evaluatedExcellent: external.evaluatedExcellent || 0,
        },
      };
      
      console.log('科室审核详情加载完成:', res.data);
    } catch (error) {
      console.error('加载科室审核详情失败:', error);
    } finally {
      loading.value = false;
    }
  }

  // 暴露 init 方法给父组件调用
  defineExpose({ init });

  onMounted(() => {
    // 注意：不再在 onMounted 中自动加载，等待父组件调用 init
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

    // Spin 容器样式
    .spin-content {
      min-height: 400px;
    }

    :deep(.ant-spin-container) {
      min-height: 400px;
    }

    :deep(.ant-spin-nested-loading) {
      position: relative;
      z-index: 1;
    }

    :deep(.ant-spin-blur) {
      opacity: 0.3;
      pointer-events: none;
      user-select: none;
    }

    :deep(.ant-spin) {
      position: absolute;
      z-index: 99999 !important;
      display: block;
      max-height: 400px;
    }

    :deep(.ant-spin-container::after) {
      z-index: 998 !important;
    }
  }
</style>
