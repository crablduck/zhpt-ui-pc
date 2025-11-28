<template>
  <div class="plan-config-form">
    <a-form :colon="false" :labelCol="{ style: { width: '120px' } }" :model="dataForm" :rules="dataRule" ref="formRef">
      <a-row :gutter="16">
        <!-- 第一行 -->
        <a-col :span="8">
          <a-form-item label="年度" name="year">
            <a-select 
              v-model:value="dataForm.year" 
              placeholder="请选择年度"
              :options="yearOptions"
              :field-names="{ label: 'fullName', value: 'id' }">
            </a-select>
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="考评科室名称" name="departmentName">
            <a-input v-model:value="dataForm.departmentName" placeholder="请输入考评科室名称" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="设立考评小组" name="hasAssessmentGroup">
            <a-select 
              v-model:value="dataForm.hasAssessmentGroup" 
              placeholder="请选择"
              :options="yesNoOptions"
              :field-names="{ label: 'fullName', value: 'id' }">
            </a-select>
          </a-form-item>
        </a-col>

        <!-- 第二行 -->
        <a-col :span="8">
          <a-form-item label="科室成员" name="memberCount">
            <a-input-number v-model:value="dataForm.memberCount" :min="0" placeholder="科室成员数" style="width: 100%" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="考评组成员" name="assessmentGroupCount">
            <a-input-number v-model:value="dataForm.assessmentGroupCount" :min="0" placeholder="考评组成员数" style="width: 100%" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="参评人数" name="assessmentCount">
            <a-input-number v-model:value="dataForm.assessmentCount" :min="0" placeholder="参评人数" style="width: 100%" disabled />
          </a-form-item>
        </a-col>

        <!-- 第三行 -->
        <a-col :span="8">
          <a-form-item label="不参评人数" name="notAssessCount">
            <a-input-number v-model:value="dataForm.notAssessCount" :min="0" placeholder="不参评人数" style="width: 100%" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="不定等次" name="uncertainLevel">
            <a-input-number v-model:value="dataForm.uncertainLevel" :min="0" placeholder="不定等次" style="width: 100%" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="不参加评价" name="notParticipate">
            <a-input-number v-model:value="dataForm.notParticipate" :min="0" placeholder="不参加评价" style="width: 100%" disabled />
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>

    <!-- Tabs 区域 -->
    <a-tabs v-model:activeKey="activeTab" class="member-tabs">
      <a-tab-pane key="members" tab="科室成员">
        <div class="table-toolbar">
          <a-space>
            <a-button type="primary" @click="handleAddMember">
              新增人员
            </a-button>
            <a-button type="primary" @click="handleIntelligentAnalysis">
              考评人员智能分析
            </a-button>
          </a-space>
        </div>

        <a-table
          :columns="memberColumns"
          :data-source="memberList"
          :pagination="false"
          bordered
          size="middle"
          row-key="id">
          <template #bodyCell="{ column, record, index }">
            <!-- 是否考评 -->
            <template v-if="column.key === 'isAssessment'">
              <a-select 
                v-model:value="record.isAssessment" 
                style="width: 100%"
                :options="yesNoOptions"
                :field-names="{ label: 'fullName', value: 'id' }">
              </a-select>
            </template>
            <!-- 不考评类型 -->
            <template v-else-if="column.key === 'notAssessType'">
              <a-select 
                v-model:value="record.notAssessType" 
                style="width: 100%" 
                :disabled="record.isAssessment === '是'"
                :options="notAssessTypeOptions"
                :field-names="{ label: 'fullName', value: 'id' }">
              </a-select>
            </template>
            <!-- 不考评原因 -->
            <template v-else-if="column.key === 'notAssessReason'">
              <a-input v-model:value="record.notAssessReason" :disabled="record.isAssessment === '是'" />
            </template>
            <!-- 操作 -->
            <template v-else-if="column.key === 'action'">
              <a-space>
                <a v-if="record.inAssessmentGroup" @click="handleRemoveFromGroup(record, index)">移出考评组</a>
                <a v-else @click="handleAddToGroup(record, index)">加入考评组</a>
                <a @click="handleDeleteMember(index)" style="color: #ff4d4f">删除</a>
              </a-space>
            </template>
          </template>
        </a-table>
      </a-tab-pane>

      <a-tab-pane key="assessmentGroup" tab="考评小组">
        <a-table
          :columns="assessmentGroupColumns"
          :data-source="assessmentGroupList"
          :pagination="false"
          bordered
          size="middle"
          row-key="id">
          <template #bodyCell="{ column, index }">
            <template v-if="column.key === 'action'">
              <a @click="handleRemoveFromAssessmentGroup(index)" style="color: #ff4d4f">移出</a>
            </template>
          </template>
        </a-table>
      </a-tab-pane>

      <a-tab-pane key="uncertainLevel" tab="不定等次">
        <a-table
          :columns="uncertainLevelColumns"
          :data-source="uncertainLevelList"
          :pagination="false"
          bordered
          size="middle"
          row-key="id" />
      </a-tab-pane>

      <a-tab-pane key="notParticipate" tab="不参与评价">
        <a-table
          :columns="notParticipateColumns"
          :data-source="notParticipateList"
          :pagination="false"
          bordered
          size="middle"
          row-key="id" />
      </a-tab-pane>
    </a-tabs>

    <!-- 智能分析弹窗 -->
    <IntelligentAnalysisModal @register="registerAnalysisModal" @success="handleAnalysisSuccess" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, reactive, computed, watch, onMounted } from 'vue';
  import { message } from 'ant-design-vue';
  import { useModal } from '/@/components/Modal';
  import IntelligentAnalysisModal from './components/IntelligentAnalysisModal.vue';
  import { getAssessmentConfigPageList } from '/@/api/hr/assessment';

  defineOptions({ name: 'PlanConfigForm' });

  const emit = defineEmits(['success']);

  const formRef = ref();
  const activeTab = ref('members');

  // 注册智能分析 Modal
  const [registerAnalysisModal, { openModal: openAnalysisModal }] = useModal();

  // 年度选项，从 year_config 接口获取
  const yearOptions = ref<any[]>([]);

  // 是否选项
  const yesNoOptions = ref([
    { fullName: '是', id: '是' },
    { fullName: '否', id: '否' },
  ]);

  // 不考评类型选项
  const notAssessTypeOptions = ref([
    { fullName: '无', id: '无' },
    { fullName: '不定等次', id: '不定等次' },
    { fullName: '不参加评价', id: '不参加评价' },
  ]);

  // 表单数据
  const dataForm = reactive({
    id: '',
    year: 2025,
    departmentName: '',
    hasAssessmentGroup: '否',
    memberCount: 0,
    assessmentGroupCount: 0,
    assessmentCount: 0,
    notAssessCount: 0,
    uncertainLevel: 0,
    notParticipate: 0,
  });

  // 表单验证规则
  const dataRule = {
    year: [{ required: true, message: '请选择年度', trigger: 'change' }],
    departmentName: [{ required: true, message: '请输入考评科室名称', trigger: 'blur' }],
    hasAssessmentGroup: [{ required: true, message: '请选择是否设立考评小组', trigger: 'change' }],
  };

  // 科室成员列表
  const memberList = ref([
    {
      id: '1',
      employeeNo: 'x0103',
      name: '郑建洪',
      gender: '男',
      mobile: '13509439958',
      isAssessment: '是',
      notAssessType: '无',
      notAssessReason: '',
      inAssessmentGroup: true,
    },
    {
      id: '2',
      employeeNo: 'x0011',
      name: '吴霞',
      gender: '女',
      mobile: '13509439958',
      isAssessment: '否',
      notAssessType: '不定等次',
      notAssessReason: '入职不满一年，不定等次',
      inAssessmentGroup: false,
    },
    {
      id: '3',
      employeeNo: 'x0004',
      name: '蔡莉妹',
      gender: '女',
      mobile: '13509439958',
      isAssessment: '否',
      notAssessType: '不参加评价',
      notAssessReason: '领导层不参加评价，由综合分组进行定级',
      inAssessmentGroup: false,
    },
  ]);

  // 科室成员表格列
  const memberColumns = [
    { title: '工号', dataIndex: 'employeeNo', width: 100, align: 'center' },
    { title: '姓名', dataIndex: 'name', width: 100, align: 'center' },
    { title: '性别', dataIndex: 'gender', width: 80, align: 'center' },
    { title: '手机号码', dataIndex: 'mobile', width: 120, align: 'center' },
    { title: '是否考评', dataIndex: 'isAssessment', key: 'isAssessment', width: 100, align: 'center' },
    { title: '不考评类型', dataIndex: 'notAssessType', key: 'notAssessType', width: 120, align: 'center' },
    { title: '不考评原因', dataIndex: 'notAssessReason', key: 'notAssessReason', width: 200, align: 'center' },
    { title: '操作', key: 'action', width: 180, align: 'center', fixed: 'right' },
  ];

  // 考评小组列表（从科室成员中筛选）
  const assessmentGroupList = computed(() => {
    return memberList.value.filter((item) => item.inAssessmentGroup);
  });

  // 考评小组表格列
  const assessmentGroupColumns = [
    { title: '工号', dataIndex: 'employeeNo', width: 100, align: 'center' },
    { title: '姓名', dataIndex: 'name', width: 100, align: 'center' },
    { title: '性别', dataIndex: 'gender', width: 80, align: 'center' },
    { title: '手机号码', dataIndex: 'mobile', width: 120, align: 'center' },
    { title: '操作', key: 'action', width: 100, align: 'center', fixed: 'right' },
  ];

  // 不定等次列表（从科室成员中筛选）
  const uncertainLevelList = computed(() => {
    return memberList.value.filter((item) => item.notAssessType === '不定等次');
  });

  // 不定等次表格列
  const uncertainLevelColumns = [
    { title: '工号', dataIndex: 'employeeNo', width: 100, align: 'center' },
    { title: '姓名', dataIndex: 'name', width: 100, align: 'center' },
    { title: '性别', dataIndex: 'gender', width: 80, align: 'center' },
    { title: '手机号码', dataIndex: 'mobile', width: 120, align: 'center' },
    { title: '不考评原因', dataIndex: 'notAssessReason', width: 200, align: 'center' },
  ];

  // 不参与评价列表（从科室成员中筛选）
  const notParticipateList = computed(() => {
    return memberList.value.filter((item) => item.notAssessType === '不参加评价');
  });

  // 不参与评价表格列
  const notParticipateColumns = [
    { title: '工号', dataIndex: 'employeeNo', width: 100, align: 'center' },
    { title: '姓名', dataIndex: 'name', width: 100, align: 'center' },
    { title: '性别', dataIndex: 'gender', width: 80, align: 'center' },
    { title: '手机号码', dataIndex: 'mobile', width: 120, align: 'center' },
    { title: '不考评原因', dataIndex: 'notAssessReason', width: 200, align: 'center' },
  ];

  // 监听成员列表变化，自动更新统计数据
  watch(
    memberList,
    () => {
      dataForm.memberCount = memberList.value.length;
      dataForm.assessmentGroupCount = assessmentGroupList.value.length;
      dataForm.assessmentCount = memberList.value.filter((item) => item.isAssessment === '是').length;
      dataForm.notAssessCount = memberList.value.filter((item) => item.isAssessment === '否').length;
      dataForm.uncertainLevel = uncertainLevelList.value.length;
      dataForm.notParticipate = notParticipateList.value.length;
    },
    { deep: true, immediate: true }
  );

  // 新增人员
  function handleAddMember() {
    console.log('新增人员');
    // TODO: 打开人员选择对话框
    message.info('新增人员功能待实现');
  }

  // 考评人员智能分析
  function handleIntelligentAnalysis() {
    console.log('考评人员智能分析');
    openAnalysisModal(true, { departmentId: dataForm.id });
  }

  // 智能分析成功回调
  function handleAnalysisSuccess() {
    console.log('智能分析完成');
    // TODO: 刷新成员列表
    message.success('已应用智能分析结果');
  }

  // 加入考评组
  function handleAddToGroup(record: any, index: number) {
    if (record.isAssessment === '否') {
      message.warning('该成员不参与考评，无法加入考评组');
      return;
    }
    memberList.value[index].inAssessmentGroup = true;
    message.success('已加入考评组');
  }

  // 移出考评组
  function handleRemoveFromGroup(record: any, index: number) {
    memberList.value[index].inAssessmentGroup = false;
    message.success('已移出考评组');
  }

  // 从考评小组标签页移出
  function handleRemoveFromAssessmentGroup(index: number) {
    const member = assessmentGroupList.value[index];
    const memberIndex = memberList.value.findIndex((item) => item.id === member.id);
    if (memberIndex !== -1) {
      memberList.value[memberIndex].inAssessmentGroup = false;
      message.success('已移出考评组');
    }
  }

  // 删除成员
  function handleDeleteMember(index: number) {
    memberList.value.splice(index, 1);
    message.success('删除成功');
  }

  // 初始化表单
  function init(data?: any) {
    if (data?.id) {
      // 编辑模式
      Object.assign(dataForm, data);
      // TODO: 加载成员列表数据
    } else {
      // 新增模式
      Object.assign(dataForm, {
        id: '',
        year: 2025,
        departmentName: '',
        hasAssessmentGroup: '否',
        memberCount: 0,
        assessmentGroupCount: 0,
        assessmentCount: 0,
        notAssessCount: 0,
        uncertainLevel: 0,
        notParticipate: 0,
      });
      memberList.value = [];
    }
  }

  // 提交表单
  async function handleSubmit() {
    try {
      await formRef.value.validate();
      console.log('提交表单:', dataForm, memberList.value);
      // TODO: 调用接口保存数据
      message.success('保存成功');
      emit('success');
      return true;
    } catch (error) {
      console.error('表单验证失败:', error);
      return false;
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
      yearOptions.value = list.map(item => ({
        fullName: String(item.assessmentYear),
        id: item.assessmentYear,
      }));
      // 如果有数据且表单是新增模式，设置默认值
      if (yearOptions.value.length > 0 && !dataForm.id) {
        dataForm.year = yearOptions.value[0].id;
      }
    } catch (error) {
      console.error('加载年份选项失败:', error);
    }
  }

  onMounted(() => {
    loadYearOptions();
  });

  defineExpose({ init, handleSubmit });
</script>

<style lang="less" scoped>
  .plan-config-form {
    padding: 20px;

    .member-tabs {
      margin-top: 20px;

      .table-toolbar {
        margin-bottom: 16px;
      }
    }

    :deep(.ant-form-item) {
      margin-bottom: 16px;
    }

    :deep(.ant-table) {
      font-size: 13px;
    }
  }
</style>
