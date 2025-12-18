<template>
  <div class="assessment-form">
    <!-- 标题 -->
    <div class="page-header">
      <h1>{{ currentAssessmentYear }}年度考核办理表</h1>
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
          <!-- 默认 tab：科室人员列表 -->
          <a-tab-pane key="default" tab="科室人员列表">
            <!-- 科室人员列表表格 -->
            <div class="table-section">
              <a-table
                :columns="deptPersonColumns"
                :data-source="deptPersonList"
                :loading="deptPersonLoading"
                :scroll="{ x: 'max-content' }"
                :pagination="false"
                bordered
                size="middle">
                <template #bodyCell="{ column, record, index }">
                  <!-- 序号 -->
                  <template v-if="column.key === 'index'">
                    {{ index + 1 }}
                  </template>
                  <!-- 上报状态映射 -->
                  <template v-else-if="column.key === 'reportStatus'">
                    {{ getReportStatusName(record.reportStatus) }}
                  </template>
                  <!-- 不考评人员设置 -->
                  <template v-else-if="column.key === 'action'">
                    <a-space>
                      <a-button v-if="record.reportStatus === 0 || record.reportStatus === '0'" type="link" size="small" @click="handleExcludeUser(record)"
                        >设置</a-button
                      >
                      <!-- <a-button type="link" size="small">清除</a-button> -->
                    </a-space>
                  </template>
                </template>
              </a-table>
            </div>
          </a-tab-pane>

          <!-- 其他考核类型 tab -->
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
                  <!-- 医德考评得分 -->
                  <template v-else-if="column.key === 'medicalEthicsScore'">
                    <a-input-number
                      v-model:value="record.medicalEthicsScore"
                      style="width: 100%"
                      size="small"
                      :min="0"
                      :max="100"
                      @change="calculateMedicalEthicsGrade(record)" />
                  </template>
                  <!-- 医德考评等级 -->
                  <template v-else-if="column.key === 'medicalEthicsGrade'">
                    <a-select
                      v-model:value="record.medicalEthicsGrade"
                      style="width: 100%"
                      :options="gradeOptions"
                      :field-names="{ label: 'fullName', value: 'id' }"
                      size="small" />
                  </template>
                  <!-- 模板指标列输入框（横跨所有子列） -->
                  <template v-else-if="column.dataIndex && String(column.dataIndex).startsWith('quota_')">
                    <a-input-number
                      v-model:value="record[column.dataIndex]"
                      style="width: 100%"
                      size="small"
                      :min="0"
                      :max="20"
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
                </template>
              </a-table>
            </div>
          </a-tab-pane>
        </a-tabs>

        <!-- 底部操作按钮区域 -->
        <div class="form-footer">
          <a-space>
            <!-- 取消按钮 -->
            <a-button @click="handleCancel">取消</a-button>
            <!-- <a-button @click="handleDeptRollback" :loading="submitting"> 回退 </a-button> -->
            <!-- 根据流程状态显示不同的按钮 -->
            <template v-if="currentFlowStatus === 3">
              <!-- 人事科审核中，显示回退和归档按钮 -->
              <a-button @click="handleDeptRollback" :loading="submitting"> 回退 </a-button>
              <a-button type="primary" @click="handleArchive" :loading="submitting"> 归档 </a-button>
            </template>
            <template v-else>
              <!-- 其他状态，显示保存和提交按钮 -->
              <a-button @click="handleSave" :loading="submitting"> 保存 </a-button>
              <a-button type="primary" class="btn-pass" @click="handleSubmit" :loading="submitting"> 通过 </a-button>
            </template>
          </a-space>
        </div>
      </div>
    </Spin>

    <!-- 部门回退弹窗 -->
    <DeptRollbackModal @register="registerDeptRollbackModal" @success="handleDeptRollbackSuccess" />

    <!-- 不考评人员设置弹窗 -->
    <ExcludeUserModal @register="registerExcludeUserModal" @success="handleExcludeUserSuccess" />

    <!-- 姓名详情弹窗 -->
    <EmployeeDetailModal @register="registerEmployeeDetailModal" />

    <!-- 审批意见弹窗 -->
    <ApproveCommentModal @register="registerApproveCommentModal" @success="handleApproveCommentSuccess" />
  </div>
</template>

<script lang="ts" setup>
  import { Spin, message } from 'ant-design-vue';
  import { reactive, ref, onMounted, computed } from 'vue';
  import { useModal } from '/@/components/Modal';
  import EmployeeDetailModal from './components/EmployeeDetailModal.vue';
  import DeptRollbackModal from './components/DeptRollbackModal.vue';
  import ExcludeUserModal from './components/ExcludeUserModal.vue';
  import ApproveCommentModal from './components/ApproveCommentModal.vue';
  import { useUserStore } from '/@/store/modules/user';
  import {
    getAssessmentAuditDeptDetail,
    getAssessmentAuditDeptPreson,
    createAssessmentAudit,
    submitAssessmentAudit,
    type AssessmentAuditDetailVO,
    type AuditCreateForm,
    type AuditSubmitForm,
    type DeptPersonListItem,
  } from '/@/api/hr/assessment';
  import { getTemplateList, getQuotasDetailTreeByTemplate, type TemplateListItem, type QuotasDetailItem } from '/@/api/hr/quotasTemplate';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';

  defineOptions({ name: 'DepartmentEvaluationForm' });

  const emit = defineEmits(['success', 'cancel']);

  const userStore = useUserStore();

  // 当前审核的科室信息（从弹窗传入）
  const currentDeptPoolId = ref<string>('');
  const currentAssessmentYear = ref<number>(new Date().getFullYear());

  // 基本信息
  const departmentInfo = ref({
    department: '',
    evaluator: '',
  });

  // 统计信息（计算属性，实时更新）
  const stats = computed(() => {
    let internalTotal = 0;
    let internalExcellent = 0;
    let externalTotal = 0;
    let externalExcellent = 0;

    // 遍历所有 tab 的数据，优先使用当前 tab 的 allTableData，其他 tab 使用缓存
    tabList.value.forEach((tab, index) => {
      let dataToCount: any[] = [];

      // 如果是当前 tab，使用 allTableData（实时数据）
      if (tab.key === activeTabKey.value) {
        dataToCount = allTableData.value;
      } else {
        // 其他 tab 使用缓存数据
        const cachedData = templateDataCache.get(tab.key);
        if (cachedData && Array.isArray(cachedData)) {
          dataToCount = cachedData;
        }
      }

      dataToCount.forEach(member => {
        // TODO: 需要根据 userPro 字段判断是编内还是编外
        // 这里假设所有人员都是编内
        const isInternal = true; // member.userPro === '1' || member.userPro === 1;

        if (isInternal) {
          internalTotal++;
          // gradeOptions: '0'-优秀, '1'-合格, '2'-基本合格, '3'-不合格
          if (member.businessGrade === '0' || member.businessGrade === '优秀') {
            internalExcellent++;
          }
        } else {
          externalTotal++;
          if (member.businessGrade === '0' || member.businessGrade === '优秀') {
            externalExcellent++;
          }
        }
      });
    });

    return {
      internal: {
        totalPersons: internalTotal,
        plannedExcellent: auditDetailData.value?.excellentNumber || 0,
        evaluatedExcellent: internalExcellent,
      },
      external: {
        totalPersons: externalTotal,
        plannedExcellent: auditDetailData.value?.outExcellentNumber || 0,
        evaluatedExcellent: externalExcellent,
      },
    };
  });

  // Tab 标签数据（来自考核模板）
  const tabList = ref<{ key: string; title: string }[]>([]);

  const activeTabKey = ref<string>('default'); // 默认选中第一个 tab
  const previousTabKey = ref<string>('default'); // 跟踪上一个 tab

  // 科室人员列表数据
  const deptPersonList = ref<DeptPersonListItem[]>([]);
  const deptPersonLoading = ref(false);

  // 科室人员列表表格列
  const deptPersonColumns = [
    {
      title: '序号',
      key: 'index',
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
      title: '现聘任技术职称',
      dataIndex: 'appointDutyName',
      key: 'appointDutyName',
      width: 150,
      align: 'center',
    },
    {
      title: '医德考评得分',
      dataIndex: 'professionalScore',
      key: 'professionalScore',
      width: 120,
      align: 'center',
    },
    {
      title: '医德考评等级',
      dataIndex: 'professionalLevel',
      key: 'professionalLevel',
      width: 120,
      align: 'center',
    },
    {
      title: '业务考核100分',
      dataIndex: 'businessScore',
      key: 'businessScore',
      width: 120,
      align: 'center',
    },
    {
      title: '总得分',
      dataIndex: 'totalScore',
      key: 'totalScore',
      width: 100,
      align: 'center',
    },
    {
      title: '等级',
      dataIndex: 'reportStatus',
      key: 'reportStatus',
      width: 100,
      align: 'center',
    },
    {
      title: '备注',
      dataIndex: 'note',
      key: 'note',
      width: 150,
      align: 'center',
    },
    {
      title: '不考评人员设置',
      key: 'action',
      width: 180,
      align: 'center',
      fixed: 'right',
    },
  ];

  // 保存 templateId 到原始索引的映射（用于从 detailUserListMap 中获取数据）
  const templateIdToOriginalIndexMap = new Map<string, number>();

  // Loading 状态
  const loading = ref(false);

  // 提交中状态
  const submitting = ref(false);

  // 当前流程状态（0-待上报，1-考评组审核中，2-科主任审核中，3-人事科审核中，4-已归档，5-已退回）
  const currentFlowStatus = ref<number>(0);

  // 搜索表单
  const searchForm = reactive({
    employeeNo: '',
    name: '',
    assessmentResult: '',
  });

  // 考评结果筛选项
  const assessmentResultOptions = ref([
    { fullName: '全部', id: '' },
    { fullName: '优秀', id: '0' },
    { fullName: '合格', id: '1' },
    { fullName: '基本合格', id: '2' },
    { fullName: '不合格', id: '3' },
    { fullName: '未评价', id: '未评价' },
  ]);

  // 等级选项（考核结果中的等级）
  const gradeOptions = ref([
    { fullName: '优秀', id: '0' },
    { fullName: '合格', id: '1' },
    { fullName: '基本合格', id: '2' },
    { fullName: '不合格', id: '3' },
  ]);

  // 人员性质字典选项
  const userProOptions = ref<any[]>([]);

  // 人员类别字典选项
  const userTypeOptions = ref<any[]>([]);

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
      {
        title: '医德考评得分',
        key: 'medicalEthicsScore',
        dataIndex: 'medicalEthicsScore',
        width: 120,
        fixed: 'left',
      },
      {
        title: '医德考评等级',
        key: 'medicalEthicsGrade',
        dataIndex: 'medicalEthicsGrade',
        width: 120,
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
    ];

    return [...baseColumns, ...skillColumns.value, ...assessmentColumns];
  });

  // 加载模板列表，生成 Tab
  async function loadTemplateTabs() {
    console.log('开始加载模板列表...');
    const startTime = Date.now();
    try {
      const res = await getTemplateList();
      const list: TemplateListItem[] = res.data || [];
      console.log('模板列表加载完成:', list.length, '个模板');
      console.log(
        '模板详情:',
        list.map((item, index) => ({
          index,
          id: item.id,
          name: item.templateName,
          type: item.templateType,
          createTime: item.createTime,
        })),
      );

      // 临时保存所有模板列表
      const allTabs = list.map(item => ({
        key: item.id,
        title: item.templateName,
      }));

      // 清空映射（现在不再使用索引映射，直接使用 templateId）
      templateIdToOriginalIndexMap.clear();

      // 加载所有模板的人员数据，检查哪些tab有数据
      const tabsWithData: { key: string; title: string }[] = [];

      // 确保 auditDetailData 已加载
      if (!auditDetailData.value || !auditDetailData.value.detailUserListMap) {
        console.warn('auditDetailData 未加载，无法过滤tab');
        tabList.value = allTabs;
      } else {
        // 重新归类：根据人员数据中的 templateId 匹配模板 id
        const detailUserListMap = auditDetailData.value.detailUserListMap;
        const regroupedMap: Record<string, any[]> = {};

        // 创建一个模板 id 到模板对象的映射
        const templateMap = new Map<string, { key: string; title: string }>();
        allTabs.forEach(tab => {
          templateMap.set(tab.key, tab);
        });

        // 遍历所有人员数据，根据 templateId 归类
        Object.values(detailUserListMap).forEach((members: any[]) => {
          if (Array.isArray(members)) {
            members.forEach((member: any) => {
              const templateId = member.templateId;
              if (templateId && templateMap.has(templateId)) {
                // 使用 templateId 作为 key
                if (!regroupedMap[templateId]) {
                  regroupedMap[templateId] = [];
                }
                regroupedMap[templateId].push(member);
              } else if (templateId) {
                console.warn(`人员 ${member.realName || member.userId} 的 templateId ${templateId} 未找到对应的模板`);
              }
            });
          }
        });

        // 更新 detailUserListMap 为重新归类后的数据（使用 templateId 作为 key）
        auditDetailData.value.detailUserListMap = regroupedMap;

        // 检查哪些模板有数据
        allTabs.forEach(tab => {
          const membersForTab = regroupedMap[tab.key] || [];
          // 如果有数据，则添加到 tabsWithData
          if (membersForTab && membersForTab.length > 0) {
            tabsWithData.push(tab);
          } else {
            console.log(`Tab "${tab.title}" (templateId: ${tab.key}) 没有数据，已过滤`);
          }
        });

        // 更新 tabList，只包含有数据的tab
        tabList.value = tabsWithData;
        console.log('过滤后的 Tab 列表:', tabsWithData.length, '个有数据的tab');
        console.log('重新归类后的 detailUserListMap keys:', Object.keys(regroupedMap));
      }

      if (tabList.value.length > 0 && (!activeTabKey.value || activeTabKey.value === 'default')) {
        const firstKey = tabList.value[0].key;
        activeTabKey.value = firstKey;
        previousTabKey.value = firstKey; // 初始化 previousTabKey
        // 加载第一个 Tab 的指标列
        await loadTemplateColumns(firstKey);
        // 加载第一个 Tab 的人员数据
        await loadTemplatePersonnelData(firstKey);
      } else if (tabList.value.length === 0) {
        console.warn('所有 Tab 都没有数据');
        skillColumns.value = [];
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
      console.log('模板列表加载总耗时:', Date.now() - startTime, 'ms');
    }
  }

  // 根据模板加载指标树并构建表格列（带缓存）
  async function loadTemplateColumns(templateId: string) {
    if (!templateId) {
      skillColumns.value = [];
      return;
    }

    // 如枟已缓存，直接使用
    if (skillColumnsCache.has(templateId)) {
      console.log('使用缓存的模板指标列:', templateId);
      skillColumns.value = skillColumnsCache.get(templateId)!;
      return;
    }

    console.log('开始加载模板指标树:', templateId);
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
    }
  }

  // 加载模板下的人员数据（从 detailUserListMap 中根据 Tab 索引获取）
  async function loadTemplatePersonnelData(templateId: string) {
    if (!templateId) {
      allTableData.value = [];
      return;
    }

    // 如果已缓存，使用缓存数据（包含用户的修改）
    if (templateDataCache.has(templateId)) {
      console.log('使用缓存的人员数据:', templateId);
      allTableData.value = templateDataCache.get(templateId)!;
      loadTableData(); // 应用筛选
      return;
    }

    console.log('首次加载模板人员数据:', templateId);

    // 直接从 detailUserListMap 中使用 templateId 作为 key 获取人员数据
    const detailUserListMap = auditDetailData.value?.detailUserListMap || {};
    console.log('detailUserListMap 的 keys:', Object.keys(detailUserListMap));
    console.log('当前 templateId:', templateId);

    const membersForTab = detailUserListMap[templateId] || [];

    console.log(`Tab templateId ${templateId} 对应的人员数据:`, membersForTab.length, '人');

    // 将后端字段映射为前端字段
    const mappedData = membersForTab.map((member: any) => {
      const row: any = {
        assessmentId: member.assessmentId,
        userId: member.userId,
        employeeNo: member.staffNumber || '', // 文档字段：staffNumber
        name: member.realName || '', // 文档字段：realName
        medicalEthicsScore: member.medicalEthicsScore || 0, // 医德考评得分
        medicalEthicsGrade: member.medicalEthicsGrade || '', // 医德考评等级
        businessScore: member.businessScore || 0, // 文档字段：businessScore
        bonusScore: member.addScore || '', // 文档字段：addScore
        moralScore: member.professionalScore || '', // 文档字段：professionalScore
        businessGrade: member.scoreLevel || '', // 文档字段：scoreLevel
        remark: member.note || '', // 文档字段：note
      };

      // 映射 quotascoreList 到 quota_ 前缀的字段
      if (member.quotascoreList && Array.isArray(member.quotascoreList)) {
        member.quotascoreList.forEach((item: any) => {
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

  // 部门回退弹窗 - 使用 useModal
  const [registerDeptRollbackModal, { openModal: openDeptRollbackModal }] = useModal();

  // 不考评人员设置弹窗 - 使用 useModal
  const [registerExcludeUserModal, { openModal: openExcludeUserModal }] = useModal();

  // 姓名详情弹窗 - 使用 useModal
  const [registerEmployeeDetailModal, { openModal: openEmployeeDetailModal }] = useModal();

  // 审批意见弹窗 - 使用 useModal
  const [registerApproveCommentModal, { openModal: openApproveCommentModal }] = useModal();

  // Tab切换
  async function handleTabChange(key: string) {
    console.log('Tab切换:', key);
    console.log('当前 activeTabKey:', activeTabKey.value);
    console.log('上一个 previousTabKey:', previousTabKey.value);

    // 如果是默认 tab，不需要处理模板数据
    if (key === 'default') {
      previousTabKey.value = key;
      return;
    }

    // 使用 previousTabKey 来同步数据（因为 activeTabKey 已经被 v-model 更新了）
    const oldTabKey = previousTabKey.value || activeTabKey.value;

    // 切换前，先将上一个 tab 的数据同步回缓存（排除默认 tab）
    if (oldTabKey && oldTabKey !== 'default' && oldTabKey !== key && allTableData.value.length > 0) {
      templateDataCache.set(oldTabKey, [...allTableData.value]);
      console.log(`同步 tab ${oldTabKey} 的数据到缓存`);
    }

    // 更新 previousTabKey 为当前的 key
    previousTabKey.value = key;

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
        // 建立等级映射关系：'0'-'优秀', '1'-'合格', '2'-'基本合格', '3'-'不合格'
        const gradeMap: Record<string, string[]> = {
          '0': ['0', '优秀'],
          '1': ['1', '合格'],
          '2': ['2', '基本合格'],
          '3': ['3', '不合格'],
        };

        const matchValues = gradeMap[searchForm.assessmentResult] || [searchForm.assessmentResult];
        list = list.filter(item => matchValues.includes(item.businessGrade));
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

  // 根据医德考评得分自动计算医德考评等级
  // 60分以下：不合格(id: '3')，60-70：合格(id: '1')，70-100：优秀(id: '0')
  function calculateMedicalEthicsGrade(record: any) {
    const score = Number(record.medicalEthicsScore);
    if (Number.isNaN(score) || score === null || score === undefined) {
      record.medicalEthicsGrade = '';
      return;
    }

    if (score < 60) {
      record.medicalEthicsGrade = '3'; // 不合格
    } else if (score >= 60 && score < 70) {
      record.medicalEthicsGrade = '1'; // 合格
    } else if (score >= 70 && score <= 100) {
      record.medicalEthicsGrade = '0'; // 优秀
    }
  }

  // 上报状态映射函数（0-未上报，1-已上报）
  function getReportStatusName(reportStatus: number | string | null | undefined): string {
    if (reportStatus === null || reportStatus === undefined) return '';
    const status = Number(reportStatus);
    const statusMap: Record<number, string> = {
      0: '未上报',
      1: '已上报',
    };
    return statusMap[status] || '';
  }

  // 等级映射函数（1-优秀，2-合格，3-基本合格，4-不合格，5-不定等次，6-不参加考核）
  function getScoreLevelName(scoreLevel: number | null | undefined): string {
    if (scoreLevel === null || scoreLevel === undefined) return '';
    const levelMap: Record<number, string> = {
      1: '优秀',
      2: '合格',
      3: '基本合格',
      4: '不合格',
      5: '不定等次',
      6: '不参加考核',
    };
    return levelMap[scoreLevel] || '';
  }

  // 加载科室人员列表
  async function loadDeptPersonList() {
    if (!currentDeptPoolId.value || !currentAssessmentYear.value) return;

    deptPersonLoading.value = true;
    try {
      const res = await getAssessmentAuditDeptPreson(currentDeptPoolId.value, currentAssessmentYear.value);
      deptPersonList.value = res.data?.deptUserList || [];
    } catch (error) {
      console.error('加载科室人员列表失败:', error);
      deptPersonList.value = [];
      message.error('加载科室人员列表失败');
    } finally {
      deptPersonLoading.value = false;
    }
  }

  // 取消操作
  function handleCancel() {
    emit('cancel');
  }

  // 部门回退操作
  function handleDeptRollback() {
    console.log('部门回退操作');
    const userInfo = userStore.getUserInfo || {};

    // 使用从父组件传入的数据
    // 获取当前年份字符串
    const yearStr = String(currentAssessmentYear.value);

    openDeptRollbackModal(true, {
      deptPoolId: currentDeptPoolId.value,
      assessmentYear: yearStr,
      auditRole: '人事科',
      auditUser: userInfo.userId || '',
    });
  }

  // 部门回退成功回调
  function handleDeptRollbackSuccess() {
    // 关闭组件
    handleCancel();
  }

  // 不考评人员设置
  function handleExcludeUser(record: any) {
    console.log('不考评人员设置:', record);
    openExcludeUserModal(true, {
      assessmentYear: currentAssessmentYear.value,
      realName: record.realName,
      userId: record.userId || '',
      assessmentId: record.assessmentId || '',
      deptPoolId: currentDeptPoolId.value,
    });
  }

  // 不考评人员设置成功回调
  function handleExcludeUserSuccess() {
    // 刷新科室人员列表
    loadDeptPersonList();
  }

  // 计算统计数据
  function calculateStats(detailUserListMap: Record<string, any[]>) {
    let internalTotal = 0;
    let internalExcellent = 0;
    let externalTotal = 0;
    let externalExcellent = 0;

    // 遍历所有 tab 的数据
    Object.values(detailUserListMap).forEach(members => {
      if (Array.isArray(members)) {
        members.forEach(member => {
          // TODO: 需要根据实际字段判断是编内还是编外
          // 这里假设所有人员都是编内，实际需要根据 userPro 字段判断
          const isInternal = true; // member.userPro === '1' || member.userPro === 1;

          if (isInternal) {
            internalTotal++;
            // scoreLevel: '0'-优秀, '1'-合格, '2'-基本合格, '3'-不合格
            if (member.scoreLevel === '0' || member.scoreLevel === '优秀') {
              internalExcellent++;
            }
          } else {
            externalTotal++;
            if (member.scoreLevel === '0' || member.scoreLevel === '优秀') {
              externalExcellent++;
            }
          }
        });
      }
    });

    return {
      joinNunber: internalTotal,
      excellentNumber: auditDetailData.value?.excellentNumber || 0, // 计划优秀人数保持原值
      realExcellentNumber: internalExcellent,
      outJoinNunber: externalTotal,
      outExcellentNumber: auditDetailData.value?.outExcellentNumber || 0, // 计划优秀人数保持原值
      outRealExcellentNumber: externalExcellent,
    };
  }

  // 保存（创建审批记录）
  async function handleSave() {
    try {
      submitting.value = true;

      if (!auditDetailData.value) {
        message.error('数据未加载，请刷新后重试');
        return;
      }

      // 更新所有 tab 的人员评分数据
      const updatedDetailUserListMap = { ...auditDetailData.value.detailUserListMap };

      // 遍历所有 tab，从 templateDataCache 中获取每个 tab 的数据
      tabList.value.forEach(tab => {
        const cachedData = templateDataCache.get(tab.key);
        if (cachedData && cachedData.length > 0) {
          // 直接使用 templateId 作为 key（不再使用索引）
          const templateId = tab.key;
          // 将缓存的评分数据更新到 detailUserListMap（使用 templateId 作为 key）
          updatedDetailUserListMap[templateId] = cachedData.map(record => {
            // 提取 quota_ 前缀的字段，转换为 quotascoreList
            const quotascoreList: any[] = [];
            Object.keys(record).forEach(key => {
              if (key.startsWith('quota_')) {
                const quotasId = key.replace('quota_', '');
                quotascoreList.push({
                  quotasId,
                  score: record[key] || 0,
                  remark: '',
                });
              }
            });

            // 将等级id转换为汉字
            const getGradeName = (gradeId: string): string => {
              const gradeMap: Record<string, string> = {
                '0': '优秀',
                '1': '合格',
                '2': '基本合格',
                '3': '不合格',
              };
              return gradeMap[gradeId] || '';
            };

            return {
              assessmentId: record.assessmentId,
              userId: record.userId,
              realName: record.name,
              professionalScore: record.medicalEthicsScore ? Number(record.medicalEthicsScore) : null,
              professionalLevel: record.medicalEthicsGrade ? getGradeName(record.medicalEthicsGrade) : null,
              staffNumber: record.employeeNo,
              businessScore: record.businessScore || null,
              addScore: record.bonusScore ? Number(record.bonusScore) : null,
              scoreLevel: record.businessGrade || null,
              note: record.remark || null,
              quotascoreList,
              templateId: templateId, // 添加 templateId 字段，确保数据中包含 templateId
            };
          });
        }
      });

      // 计算统计数据
      const statsData = calculateStats(updatedDetailUserListMap);

      // 构造保存请求数据
      const params: AuditCreateForm = {
        Id: auditDetailData.value.id || currentDeptPoolId.value,
        deptName: auditDetailData.value.deptName || '',
        assessmentYear: currentAssessmentYear.value,
        joinNunber: statsData.joinNunber,
        excellentNumber: statsData.excellentNumber,
        realExcellentNumber: statsData.realExcellentNumber,
        outJoinNunber: statsData.outJoinNunber,
        outExcellentNumber: statsData.outExcellentNumber,
        outRealExcellentNumber: statsData.outRealExcellentNumber,
        detailUserListMap: updatedDetailUserListMap,
      };

      await createAssessmentAudit(params);
      message.success('保存成功');
    } catch (error) {
      console.error('保存失败:', error);
      message.error('保存失败');
    } finally {
      submitting.value = false;
    }
  }

  // 实际提交逻辑（带审批意见）
  async function doSubmit(auditComment: string) {
    try {
      submitting.value = true;

      if (!auditDetailData.value) {
        message.error('数据未加载，请刷新后重试');
        return;
      }

      const userInfo = userStore.getUserInfo || {};
      console.log('userInfo', userInfo);
      // 根据当前 flowStatus 决定下一个节点
      let auditRole = '';

      // 根据当前状态决定审核角色
      if (currentFlowStatus.value === 0) {
        auditRole = '考评组';
      } else if (currentFlowStatus.value === 1) {
        auditRole = '考评组';
      } else if (currentFlowStatus.value === 2) {
        auditRole = '科主任';
      }

      // 更新所有 tab 的人员评分数据
      const updatedDetailUserListMap = { ...auditDetailData.value.detailUserListMap };

      // 遍历所有 tab，从 templateDataCache 中获取每个 tab 的数据
      tabList.value.forEach(tab => {
        const cachedData = templateDataCache.get(tab.key);
        if (cachedData && cachedData.length > 0) {
          // 直接使用 templateId 作为 key（不再使用索引）
          const templateId = tab.key;
          // 将缓存的评分数据更新到 detailUserListMap（使用 templateId 作为 key）
          updatedDetailUserListMap[templateId] = cachedData.map(record => {
            // 提取 quota_ 前缀的字段，转换为 quotascoreList
            const quotascoreList: any[] = [];
            Object.keys(record).forEach(key => {
              if (key.startsWith('quota_')) {
                const quotasId = key.replace('quota_', '');
                quotascoreList.push({
                  quotasId,
                  score: record[key] || 0,
                  remark: '',
                });
              }
            });

            // 将等级id转换为汉字
            const getGradeName = (gradeId: string): string => {
              const gradeMap: Record<string, string> = {
                '0': '优秀',
                '1': '合格',
                '2': '基本合格',
                '3': '不合格',
              };
              return gradeMap[gradeId] || '';
            };

            return {
              assessmentId: record.assessmentId,
              userId: record.userId,
              realName: record.name,
              professionalScore: record.medicalEthicsScore ? Number(record.medicalEthicsScore) : null,
              professionalLevel: record.medicalEthicsGrade ? getGradeName(record.medicalEthicsGrade) : null,
              staffNumber: record.employeeNo,
              businessScore: record.businessScore || null,
              addScore: record.bonusScore ? Number(record.bonusScore) : null,
              scoreLevel: record.businessGrade || null,
              note: record.remark || null,
              quotascoreList,
              templateId: templateId, // 添加 templateId 字段，确保数据中包含 templateId
            };
          });
        }
      });

      // 计算统计数据
      const statsData = calculateStats(updatedDetailUserListMap);

      // 构造提交请求数据
      const params: AuditSubmitForm = {
        Id: auditDetailData.value.id || currentDeptPoolId.value,
        deptName: auditDetailData.value.deptName || '',
        assessmentYear: currentAssessmentYear.value,
        joinNunber: statsData.joinNunber,
        excellentNumber: statsData.excellentNumber,
        realExcellentNumber: statsData.realExcellentNumber,
        outJoinNunber: statsData.outJoinNunber,
        outExcellentNumber: statsData.outExcellentNumber,
        outRealExcellentNumber: statsData.outRealExcellentNumber,
        detailUserListMap: updatedDetailUserListMap,
        deptPoolId: currentDeptPoolId.value,
        auditRole,
        auditUser: userInfo.userId || '',
        auditComment,
      };

      await submitAssessmentAudit(params);
      message.success('提交成功');

      // 刷新数据
      await loadAuditDetail();

      // 触发 success 事件，通知父组件刷新列表
      emit('success');
    } catch (error) {
      console.error('提交失败:', error);
      message.error('提交失败');
    } finally {
      submitting.value = false;
    }
  }

  // 点击“通过”按钮：先打开审批意见弹窗
  function handleSubmit() {
    openApproveCommentModal(true);
  }

  // 审批意见弹窗回调
  async function handleApproveCommentSuccess(comment: string) {
    await doSubmit(comment);
  }

  // 归档（人事科审核通过后）
  async function handleArchive() {
    try {
      submitting.value = true;

      if (!auditDetailData.value) {
        message.error('数据未加载，请刷新后重试');
        return;
      }

      const userInfo = userStore.getUserInfo || {};

      // 更新所有 tab 的人员评分数据
      const updatedDetailUserListMap = { ...auditDetailData.value.detailUserListMap };

      // 遍历所有 tab，从 templateDataCache 中获取每个 tab 的数据
      tabList.value.forEach(tab => {
        const cachedData = templateDataCache.get(tab.key);
        if (cachedData && cachedData.length > 0) {
          // 直接使用 templateId 作为 key（不再使用索引）
          const templateId = tab.key;
          // 将缓存的评分数据更新到 detailUserListMap（使用 templateId 作为 key）
          updatedDetailUserListMap[templateId] = cachedData.map(record => {
            // 提取 quota_ 前缀的字段，转换为 quotascoreList
            const quotascoreList: any[] = [];
            Object.keys(record).forEach(key => {
              if (key.startsWith('quota_')) {
                const quotasId = key.replace('quota_', '');
                quotascoreList.push({
                  quotasId,
                  score: record[key] || 0,
                  remark: '',
                });
              }
            });

            // 将等级id转换为汉字
            const getGradeName = (gradeId: string): string => {
              const gradeMap: Record<string, string> = {
                '0': '优秀',
                '1': '合格',
                '2': '基本合格',
                '3': '不合格',
              };
              return gradeMap[gradeId] || '';
            };

            return {
              assessmentId: record.assessmentId,
              userId: record.userId,
              realName: record.name,
              professionalScore: record.medicalEthicsScore ? Number(record.medicalEthicsScore) : null,
              professionalLevel: record.medicalEthicsGrade ? getGradeName(record.medicalEthicsGrade) : null,
              staffNumber: record.employeeNo,
              businessScore: record.businessScore || null,
              addScore: record.bonusScore ? Number(record.bonusScore) : null,
              scoreLevel: record.businessGrade || null,
              note: record.remark || null,
              quotascoreList,
              templateId: templateId, // 添加 templateId 字段，确保数据中包含 templateId
            };
          });
        }
      });

      // 计算统计数据
      const statsData = calculateStats(updatedDetailUserListMap);

      const params: AuditSubmitForm = {
        Id: auditDetailData.value.id || currentDeptPoolId.value,
        deptName: auditDetailData.value.deptName || '',
        assessmentYear: currentAssessmentYear.value,
        joinNunber: statsData.joinNunber,
        excellentNumber: statsData.excellentNumber,
        realExcellentNumber: statsData.realExcellentNumber,
        outJoinNunber: statsData.outJoinNunber,
        outExcellentNumber: statsData.outExcellentNumber,
        outRealExcellentNumber: statsData.outRealExcellentNumber,
        detailUserListMap: updatedDetailUserListMap,
        deptPoolId: currentDeptPoolId.value,
        auditRole: '人事科',
        auditUser: userInfo.userId || '',
        auditComment: '',
      };

      await submitAssessmentAudit(params);
      message.success('归档成功');

      // 刷新数据
      await loadAuditDetail();

      // 触发 success 事件，通知父组件刷新列表
      emit('success');
    } catch (error) {
      console.error('归档失败:', error);
      message.error('归档失败');
    } finally {
      submitting.value = false;
    }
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

    loading.value = true;
    try {
      // 1. 先加载科室审核详情（包含 detailUserListMap）
      await loadAuditDetail();
      console.log('auditDetailData 加载完成:', auditDetailData.value);

      // 2. 加载科室人员列表（默认 tab 数据）
      await loadDeptPersonList();

      // 3. 再加载模板列表和人员数据
      await loadTemplateTabs();
    } finally {
      loading.value = false;
    }
  }

  // 加载科室审核详情
  async function loadAuditDetail() {
    if (!currentDeptPoolId.value) return;

    const res = await getAssessmentAuditDeptDetail(currentDeptPoolId.value, currentAssessmentYear.value);

    auditDetailData.value = res.data;

    // 更新流程状态：从 detailUserListMap 中获取第一个人员列表的第一个人的 flowStatus
    const detailUserListMap = res.data.detailUserListMap || {};
    const firstList = Object.values(detailUserListMap).find((list: any) => Array.isArray(list) && list.length > 0);
    const firstPerson = firstList && firstList.length > 0 ? firstList[0] : null;
    currentFlowStatus.value = firstPerson?.flowStatus || res.data.flowStatus || 0;
    console.log('当前流程状态:', currentFlowStatus.value, '（从第一个人员获取）');

    // 更新基本信息（从当前登录用户信息获取）
    const userInfo = userStore.getUserInfo || {};
    console.log('userInfo', userInfo);
    departmentInfo.value = {
      department: userInfo.organizeName || userInfo.departmentName || '',
      evaluator: userInfo.userName || '',
    };

    // 统计信息现在是 computed，不需要手动设置
    // stats 会自动根据 templateDataCache 中的数据计算

    console.log('科室审核详情加载完成:', res.data);
    console.log('detailUserListMap:', res.data.detailUserListMap);
  }

  // 暴露 init 方法给父组件调用
  defineExpose({ init });

  // 加载字典数据
  async function loadDictionaries() {
    try {
      // 人员性质: PersonnelType，人员类别: PersonnelCategory
      const [userProRes, userTypeRes] = await Promise.all([
        getDictionaryDataSelector('PersonnelType').catch(() => ({ data: [] })),
        getDictionaryDataSelector('PersonnelCategory').catch(() => ({ data: [] })),
      ]);

      userProOptions.value = userProRes.data || [];
      userTypeOptions.value = userTypeRes.data || [];

      console.log('人员性质字典(PersonnelType):', userProOptions.value);
      console.log('人员类别字典(PersonnelCategory):', userTypeOptions.value);
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  onMounted(() => {
    // 加载字典数据
    loadDictionaries();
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

    // 底部按钮区域样式
    .form-footer {
      margin-top: 24px;
      padding: 16px 0;
      text-align: center;
      border-top: 1px solid #f0f0f0;

      :deep(.btn-pass) {
        background-color: #fa8c16;
        border-color: #fa8c16;
      }

      :deep(.btn-pass:hover),
      :deep(.btn-pass:focus) {
        background-color: #ffa940;
        border-color: #ffa940;
      }
    }
  }
</style>
