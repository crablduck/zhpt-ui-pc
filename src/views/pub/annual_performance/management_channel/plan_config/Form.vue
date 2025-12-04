<template>
  <div class="plan-config-form">
    <a-form :colon="false" :labelCol="{ style: { width: '120px' } }" :model="dataForm" :rules="dataRule" ref="formRef">
      <a-row :gutter="16">
        <!-- 第一行 -->
        <a-col :span="8">
          <a-form-item label="年度" name="assessmentYear">
            <a-select 
              v-model:value="dataForm.assessmentYear" 
              placeholder="请选择年度"
              :options="yearOptions"
              :field-names="{ label: 'fullName', value: 'id' }">
            </a-select>
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="考评科室名称" name="deptName">
            <a-input v-model:value="dataForm.deptName" placeholder="请输入考评科室名称" />
          </a-form-item>
        </a-col>

        <a-col v-if="showHasCheckGroup" :span="8">
          <a-form-item label="设立考评小组" name="hasCheckGroup">
            <a-select 
              v-model:value="dataForm.hasCheckGroup" 
              placeholder="请选择"
              :options="yesNoOptions"
              :field-names="{ label: 'fullName', value: 'id' }">
            </a-select>
          </a-form-item>
        </a-col>

        <!-- 第二行 -->
        <a-col :span="8">
          <a-form-item label="科室成员" name="deptMemberCount">
            <a-input-number v-model:value="dataForm.deptMemberCount" :min="0" placeholder="科室成员数" style="width: 100%" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="考评组成员" name="checkGroupMemberCount">
            <a-input-number v-model:value="dataForm.checkGroupMemberCount" :min="0" placeholder="考评组成员数" style="width: 100%" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="参评人数" name="participantCount">
            <a-input-number v-model:value="dataForm.participantCount" :min="0" placeholder="参评人数" style="width: 100%" disabled />
          </a-form-item>
        </a-col>

        <!-- 第三行 -->
        <a-col :span="8">
          <a-form-item label="不参评人数" name="nonParticipantCount">
            <a-input-number v-model:value="dataForm.nonParticipantCount" :min="0" placeholder="不参评人数" style="width: 100%" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="不定等次" name="undeterminedGradeCount">
            <a-input-number v-model:value="dataForm.undeterminedGradeCount" :min="0" placeholder="不定等次" style="width: 100%" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="不参加评价" name="notParticipatingCount">
            <a-input-number v-model:value="dataForm.notParticipatingCount" :min="0" placeholder="不参加评价" style="width: 100%" disabled />
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>

    <!-- Tabs 区域 -->
    <a-tabs v-model:activeKey="activeTab" class="member-tabs">
      <a-tab-pane key="members" tab="科室成员">
        <div class="table-toolbar">
          <a-space>
            <zhpt-user-select
              v-model:value="selectedUserIds"
              :multiple="true"
              :selectType="'all'"
              buttonType="button"
              modalTitle="新增人员"
              @change="handleUserSelectChange" />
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
                :options="yesNoTextOptions"
                :field-names="{ label: 'fullName', value: 'id' }"
                @change="(val) => handleIsAssessmentChange(record, val)"
              >
              </a-select>
            </template>
            <!-- 不考评类型 -->
            <template v-else-if="column.key === 'notAssessType'">
              <a-select
                v-model:value="record.notAssessType"
                style="width: 100%"
                :disabled="record.isAssessment === '是'"
                :options="record.isAssessment === '是' ? notAssessTypeAllOptions : notAssessTypeOptions"
                :field-names="{ label: 'fullName', value: 'id' }"
              >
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
  import { getAssessmentConfigPageList, createAssessmentDeptpool, updateAssessmentDeptpool } from '/@/api/hr/assessment';
  import ZhptUserSelect from '/@/components/Zhpt/Organize/src/UserSelect.vue';

  defineOptions({ name: 'PlanConfigForm' });

  const emit = defineEmits(['success']);

  const formRef = ref();
  const activeTab = ref('members');
  const isEditMode = ref(false);

  // 注册智能分析 Modal
  const [registerAnalysisModal, { openModal: openAnalysisModal }] = useModal();

  // 年度选项，从 year_config 接口获取
  const yearOptions = ref<any[]>([]);

  // 是否选项
  const yesNoOptions = ref([
    { fullName: '是', id: '1' },
    { fullName: '否', id: '0' },
  ]);

  const yesNoTextOptions = ref([
    { fullName: '是', id: '是' },
    { fullName: '否', id: '否' },
  ]);

  // 不考评类型选项
  // 全量类型（含“无”），用于展示和“是”场景
  const notAssessTypeAllOptions = ref([
    { fullName: '无', id: '无' },
    { fullName: '不定等次', id: '不定等次' },
    { fullName: '不参加评价', id: '不参加评价' },
  ]);

  // 仅“不考评”场景（是否考评=否）可选的类型
  const notAssessTypeOptions = ref([
    { fullName: '不定等次', id: '不定等次' },
    { fullName: '不参加评价', id: '不参加评价' },
  ]);

  // 是否显示“设立考评小组”选项：
  // 新增时不显示；编辑时，仅当科室类型为自有科室（deptType !== 1）时显示
  const showHasCheckGroup = computed(() => {
    if (!isEditMode.value) return false;
    return dataForm.deptType !== 1;
  });

  // 表单数据
  const dataForm = reactive({
    id: '',
    assessmentYear: 2025,
    deptName: '',
    deptId: '', // 科室ID（从详情接口获取）
    deptType: 1, // 科室类型：0-自有科室，1-考评专用科室（新增默认 1）
    hasCheckGroup: '0',
    deptMemberCount: 0,
    checkGroupMemberCount: 0,
    participantCount: 0,
    nonParticipantCount: 0,
    undeterminedGradeCount: 0,
    notParticipatingCount: 0,
  });

  // 表单验证规则
  const dataRule = {
    assessmentYear: [{ required: true, message: '请选择年度', trigger: 'change' }],
    deptName: [{ required: true, message: '请输入考评科室名称', trigger: 'blur' }],
    hasCheckGroup: [{ required: true, message: '请选择是否设立考评小组', trigger: 'change' }],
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
      dataForm.deptMemberCount = memberList.value.length;
      dataForm.checkGroupMemberCount = assessmentGroupList.value.length;
      dataForm.participantCount = memberList.value.filter((item) => item.isAssessment === '是').length;
      dataForm.nonParticipantCount = memberList.value.filter((item) => item.isAssessment === '否').length;
      dataForm.undeterminedGradeCount = uncertainLevelList.value.length;
      dataForm.notParticipatingCount = notParticipateList.value.length;
    },
    { deep: true, immediate: true }
  );

  // 选人组件相关
  const selectedUserIds = ref<string[]>([]);

  function handleIsAssessmentChange(record: any, value: string) {
    record.isAssessment = value;
    if (value === '是') {
      record.notAssessType = '无';
      record.notAssessReason = '';
    } else if (!record.notAssessType) {
      record.notAssessType = '不定等次';
    }
  }

  // 选人组件 change 事件（用户确认选择后触发）
  function handleUserSelectChange(userIds: string[], selectedUsers: any[]) {
    if (!userIds || userIds.length === 0) {
      return;
    }

    // 过滤已存在的成员
    const existingIds = memberList.value.map(m => m.id);
    const newUsers = selectedUsers.filter(user => !existingIds.includes(user.id));

    if (newUsers.length === 0) {
      message.warning('选择的人员已存在');
      selectedUserIds.value = [];
      return;
    }

    // 添加新成员到列表
    const newMembers = newUsers.map(user => {
      const rawName = user.realName || user.fullName || '';
      const displayName = rawName ? rawName.split('/')[0] : '';
      return {
        id: user.id,
        employeeNo: user.staffNumber || user.staffNumber || '',
        name: displayName,
        gender: user.gender === '1' ? '男' : '女',
        mobile: user.mobilePhone || '',
        isAssessment: '是',
        notAssessType: '无',
        notAssessReason: '',
        inAssessmentGroup: false,
      };
    });

    memberList.value.push(...newMembers);
    message.success(`成功添加 ${newMembers.length} 个成员`);
    
    // 清空选中状态
    selectedUserIds.value = [];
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
    // 一旦有成员加入考评组，自动将“设立考评小组”标记为是
    if (dataForm.hasCheckGroup !== '1') {
      dataForm.hasCheckGroup = '1';
    }
    message.success('已加入考评组');
  }

  // 移出考评组
  function handleRemoveFromGroup(_record: any, index: number) {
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
  function init(data?: any, defaultTab: string = 'members') {
    isEditMode.value = !!(data && data.id);

    if (data?.id) {
      // 编辑模式 - 从详情接口获取的数据
      Object.assign(dataForm, {
        id: data.id,
        assessmentYear: data.assessmentYear,
        deptName: data.deptName,
        deptId: data.deptId || '', // 科室ID
        deptType: data.deptType ?? 1,
        // 考评专用科室默认设立考评小组
        hasCheckGroup: (data.deptType ?? 1) === 1 ? '1' : String(data.hasCheckGroup),
        deptMemberCount: data.deptMemberCount || 0,
        checkGroupMemberCount: data.checkGroupMemberCount || 0,
        participantCount: data.participantCount || 0,
        nonParticipantCount: data.nonParticipantCount || 0,
        undeterminedGradeCount: data.undeterminedGradeCount || 0,
        notParticipatingCount: data.notParticipatingCount || 0,
      });
      
      // 加载科室成员列表（从详情接口返回的 deptUserMember）
      if (data.deptUserMember && Array.isArray(data.deptUserMember)) {
        memberList.value = data.deptUserMember.map(member => ({
          id: member.id,
          // 工号直接使用后端的 staffNumber
          employeeNo: member.staffNumber || '',
          // 姓名字段去掉 realName 中斜杠后的账号，只保留姓名部分
          name: member.realName ? member.realName.split('/')[0] : '',
          gender: member.gender === '1' ? '男' : '女',
          mobile: member.mobilePhone,
          isAssessment: member.isJoin === 1 ? '是' : '否',
          notAssessType: member.notJoinType === 0 ? '无' : (
            member.notJoinType === 1 ? '不定等次' : '不参加评价'
          ),
          notAssessReason: member.notJoinReason || '',
          inAssessmentGroup: false, // 默认不在考评组
        }));
      }
      
      // 如果有考评小组成员，标记在考评组中
      if (data.checkGroupMember?.checkUserList && Array.isArray(data.checkGroupMember.checkUserList)) {
        const checkGroupUserIds = data.checkGroupMember.checkUserList.map(u => u.userId);
        memberList.value.forEach(member => {
          if (checkGroupUserIds.includes(member.id)) {
            member.inAssessmentGroup = true;
          }
        });
      }
    } else {
      // 新增模式：考评专用科室，且默认设立考评小组
      Object.assign(dataForm, {
        id: '',
        assessmentYear: 2025,
        deptName: '',
        deptId: '',
        deptType: 1,
        hasCheckGroup: '1',
        deptMemberCount: 0,
        checkGroupMemberCount: 0,
        participantCount: 0,
        nonParticipantCount: 0,
        undeterminedGradeCount: 0,
        notParticipatingCount: 0,
      });
      memberList.value = [];
    }
    // 设置默认激活的 Tab
    activeTab.value = defaultTab || 'members';
  }

  // 提交表单
  async function handleSubmit() {
    try {
      await formRef.value.validate();

      // 组装科室成员列表（deptUserMember）
      const deptUserMember = memberList.value.map((member, index) => {
        // 不考评类型映射：无-0，不定等次-1，不参加评价-2
        let notJoinType = 0;
        if (member.notAssessType === '不定等次') notJoinType = 1;
        if (member.notAssessType === '不参加评价') notJoinType = 2;

        return {
          id: member.id || undefined,
          deptPoolId: dataForm.id || undefined,
          assessmentYear: dataForm.assessmentYear,
          userId: member.id, // 新增时为用户ID，编辑时后端可根据已有ID处理
          staffNumber: member.employeeNo,
          realName: member.name,
          gender: member.gender === '男' ? '1' : '2',
          mobilePhone: member.mobile,
          deptId: dataForm.deptId || undefined,
          deptName: dataForm.deptName,
          isJoin: member.isAssessment === '是' ? 1 : 0,
          assessmentType: 0,
          notJoinType,
          notJoinReason: member.notAssessReason,
          sortSeq: index + 1,
        };
      });

      // 组装考评小组成员（checkGroupMember）
      let checkGroupMember: any = undefined;
      if (dataForm.hasCheckGroup === '1' && assessmentGroupList.value.length > 0) {
        const checkUserList = assessmentGroupList.value.map((member, index) => ({
          groupId: undefined,
          deptPoolId: dataForm.id || undefined,
          assessmentYear: dataForm.assessmentYear,
          userId: member.id,
          staffNumber: member.employeeNo,
          realName: member.name,
          gender: member.gender === '男' ? '1' : '2',
          mobilePhone: member.mobile,
          deptId: dataForm.deptId || undefined,
          deptName: dataForm.deptName,
          isJoin: 1,
          assessmentType: 0,
          notJoinType: 0,
          notJoinReason: '',
          sortSeq: index + 1,
        }));

        checkGroupMember = {
          groupId: undefined,
          groupName: `${dataForm.deptName}考评小组`,
          deptId: dataForm.deptId || undefined,
          assessmentYear: dataForm.assessmentYear,
          groupDesc: '',
          memberCount: checkUserList.length,
          status: 1,
          checkUserList,
        };
      }

      // hasCheckGroup 字段从 1/0 转换为数字 1/0
      const hasCheckGroupValue = dataForm.hasCheckGroup === '1' ? 1 : 0;

      // 组装提交数据，符合 HrYearAssessmentDeptpoolCrForm
      const payload: any = {
        id: dataForm.id || undefined,
        assessmentYear: dataForm.assessmentYear,
        deptName: dataForm.deptName,
        deptId: dataForm.deptId || undefined,
        deptType: dataForm.deptType ?? 1,
        hasCheckGroup: hasCheckGroupValue,
        deptMemberCount: dataForm.deptMemberCount,
        checkGroupMemberCount: dataForm.checkGroupMemberCount,
        participantCount: dataForm.participantCount,
        nonParticipantCount: dataForm.nonParticipantCount,
        undeterminedGradeCount: dataForm.undeterminedGradeCount,
        notParticipatingCount: dataForm.notParticipatingCount,
        // 经理、人号码等暂不在当前表单里，先不传
        checkGroupMember,
        deptUserMember,
        forceAdjust: 0,
      };

      // 调用新增或更新接口
      if (dataForm.id) {
        await updateAssessmentDeptpool(dataForm.id, payload);
      } else {
        await createAssessmentDeptpool(payload);
      }

      message.success('保存成功');
      emit('success');
      return true;
    } catch (error) {
      console.error('提交表单失败:', error);
      message.error('保存失败');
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
        dataForm.assessmentYear = yearOptions.value[0].id;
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

    // 隐藏 zhpt-user-select 按钮下方的已选标签，只保留按钮
    :deep(.select-tag-list .tags) {
      display: none;
    }
  }
</style>
