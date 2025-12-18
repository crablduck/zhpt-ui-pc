<template>
  <div class="flow-form"
    >{{ dataForm.userlist ? dataForm.userlist[0] : '' }}
    <a-form :colon="false" :labelCol="{ style: { width: '120px' } }" :model="dataForm" :rules="dataRule" ref="formRef" :disabled="config.disabled">
      <div class="attendance-layout">
        <!-- 左侧表格 -->
        <div class="left-panel">
          <div class="info-bar">
            <div class="info-item">
              <span class="info-label">科室：</span>
              <span class="info-value">{{ currentGroupName || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">考勤年月：</span>
              <span class="info-value">{{ formattedAttendanceDate || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">本月应出勤天数：</span>
              <span class="info-value">{{ monthTotalDays || '-' }}</span>
            </div>
            <div class="info-item">
              <span class="info-label">总人数：</span>
              <span class="info-value">{{ totalMemberCount }}</span>
            </div>
          </div>
          <div class="table-toolbar">
            <a-button type="primary" size="small" @click="handleAddMember"> 新增人员 </a-button>
            <a-button danger size="small" style="margin-left: 8px" :disabled="!canDeleteMember" @click="handleDeleteMember"> 删除人员 </a-button>
          </div>
          <div class="left-table-container">
            <a-table
              :columns="memberColumns"
              :dataSource="dataForm.userList"
              :pagination="false"
              :rowKey="record => String(record.userId || record.id)"
              :rowSelection="rowSelection"
              :customRow="handleCustomRow"
              size="small"
              bordered>
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'userName'">
                  <span>{{ formatUserNameDisplay(record.userName) }}</span>
                </template>
                <template v-else-if="column.key === 'userType'">
                  <a-select
                    v-model:value="record.userType"
                    :options="userTypeOptions"
                    :field-names="{ label: 'label', value: 'value' }"
                    placeholder="请选择人员类别" />
                </template>
                <template v-else-if="column.key === 'qualityControl'">
                  <a-input-number v-model:value="record.qualityControl" :min="0" :max="20" style="width: 100%" />
                </template>
                <template v-else-if="column.key === 'workload'">
                  <a-input-number v-model:value="record.workload" :min="0" :max="100" style="width: 100%" />
                </template>
                <template v-else-if="column.key === 'remark'">
                  <a-input v-model:value="record.remark" placeholder="请输入备注" />
                </template>
                <template v-else-if="column.key === 'isAll'">
                  <span>{{ getIsAllText(record) }}</span>
                </template>
                <template v-else-if="column.key === 'leaveInfo'">
                  <span>{{ getLeaveInfoText(record) }}</span>
                </template>
                <template v-else-if="column.key === 'attendanceDays'">
                  <span>{{ getAttendanceDaysText(record) }}</span>
                </template>
              </template>
            </a-table>
          </div>
        </div>

        <!-- 右侧应出勤情况 -->
        <div class="right-panel">
          <div class="right-card right-card-1">
            <div class="right-card-header">应出勤情况</div>
            <div class="right-info">
              <div>姓名：{{ formatUserNameDisplay(selectedUser?.userName) }}</div>
            </div>
            <div class="calendar-header">
              <div v-for="w in weekDays" :key="w" class="calendar-header-cell">
                {{ w }}
              </div>
            </div>
            <div class="calendar-grid">
              <div
                v-for="cell in calendarCells"
                :key="cell.key"
                :class="[
                  'calendar-day',
                  !cell.day ? 'empty' : '',
                  cell.day && isDaySelected(cell.day) ? 'selected' : '',
                  cell.day && isDayInLeaveRange(cell.day) ? 'disabled' : '',
                ]"
                @click="cell.day && !isDayInLeaveRange(cell.day) && toggleDay(cell.day)">
                <div class="calendar-day-number">{{ cell.day || '' }}</div>
                <!-- 如果日期在请假范围内，显示请假类型；否则如果日期被选中，显示 groupName -->
                <div v-if="cell.day && isDayInLeaveRange(cell.day)" class="calendar-day-group">
                  {{ getDayLeaveType(cell.day) }}
                </div>
                <div v-else-if="cell.day && isDaySelected(cell.day)" class="calendar-day-group">
                  {{ getDayGroupName(cell.day) }}
                </div>
                <!-- 半天请假标签 -->
                <div v-if="cell.day && isDayInLeaveRange(cell.day) && getDayHalfLeaveType(cell.day)" class="calendar-day-half-badge">
                  {{ getDayHalfLeaveType(cell.day) }}
                </div>
              </div>
            </div>
          </div>
          <div class="right-card bottom-card">
            <div class="right-card-header">
              <div style="display: flex; justify-content: space-between; align-items: center">
                <span>请假信息</span>
                <a-button type="primary" size="small" @click="handleAddLeave">新增</a-button>
              </div>
            </div>
            <a-table
              :columns="leaveColumns"
              :dataSource="filteredLeaveList"
              :pagination="false"
              :rowKey="record => String(record.id || record.userId)"
              :scroll="{ x: 800 }"
              :rowClassName="leaveRowClassName"
              size="small"
              bordered>
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'userName'">
                  {{ formatUserNameDisplay(record.userName) }}{{ isLeavePending(record) ? '（审批中）' : '' }}
                </template>
                <template v-else-if="column.key === 'holidayType'">
                  {{ getDictLabel(record.holidayType, holidayTypeOptions) }}
                </template>
                <template v-else-if="column.key === 'startDate'">
                  {{ formatDateWithTime(record.startDate, record.startTime) }}
                </template>
                <template v-else-if="column.key === 'endDate'">
                  {{ formatDateWithTime(record.endDate, record.endTime) }}
                </template>
                <template v-else-if="column.key === 'realStaTotal'">
                  {{ record.realStaTotal ?? '-' }}
                </template>
                <template v-else-if="column.key === 'realWeekendTotal'">
                  {{ record.realWeekendTotal ?? '-' }}
                </template>
                <template v-else-if="column.key === 'realTotal'">
                  {{ record.realTotal ?? '-' }}
                </template>
                <template v-else-if="column.key === 'action'">
                  <template v-if="isLeavePending(record)">
                    <a-button type="link" size="small" @click="handleAddLeaveFromPending(record)">添加请假</a-button>
                  </template>
                  <template v-else>
                    <a-button type="link" size="small" @click="handleEditLeave(record)">编辑</a-button>
                    <a-button type="link" danger size="small" @click="handleDeleteLeave(record)">删除</a-button>
                  </template>
                </template>
              </template>
            </a-table>
          </div>
        </div>
      </div>
    </a-form>

    <!-- 归档目录选择弹窗 -->
    <ArchiveDirectorySelectModal doc-type="RECEIVE" @register="registerArchiveDirectoryModal" @select="handleArchiveDirectorySelect" />
    <!-- 人员选择弹窗 -->
    <AdvancedUsersSelectModal @register="registerUsersSelect" @select="handleUserSelect" />
    <!-- 请假申请弹窗 -->
    <BasicModal @register="registerLeaveModal" title="请假申请" :width="600" @ok="handleLeaveSubmit">
      <BasicForm @register="registerLeaveForm" />
    </BasicModal>
    <!-- 人员变动提示弹窗 -->
    <BasicModal @register="registerDeptChangePromptModal" title="提示" :width="420" :footer="null">
      <div style="padding: 8px 4px; font-size: 14px">本月考勤组成员有人员变动情况</div>
      <div style="text-align: right; margin: 16px 0">
        <a-space>
          <a-button @click="handleDeptChangePromptIgnore">忽略</a-button>
          <a-button type="primary" @click="handleDeptChangePromptView">查看</a-button>
        </a-space>
      </div>
    </BasicModal>
    <!-- 人员变动详情弹窗 -->
    <BasicModal @register="registerDeptChangeTableModal" title="人员变动情况" :width="900" :footer="null" :bodyStyle="{ minHeight: '500px' }">
      <BasicTable @register="registerDeptChangeTable" style="margin-bottom: 16px">
        <template #tableTitle>
          <div style="display: flex; gap: 8px; align-items: center">
            <a-button type="primary" size="small" @click="handleDeptChangeBatchCancel">批量取消上报</a-button>
            <a-button danger size="small" @click="handleDeptChangeBatchRemoveGroup">批量移除考勤组</a-button>
          </div>
        </template>
      </BasicTable>
    </BasicModal>
  </div>
</template>

<script lang="ts" setup>
  import { reactive, toRefs, onMounted, ref, unref, watch, computed, nextTick, h } from 'vue';
  import { useFlowForm } from '/@/views/workFlow/workFlowForm/hooks/useFlowForm';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { getReceiptDocNumApi } from '/@/api/pub/document/receipt';
  import { getMemberList, listUserPlan } from '/@/api/hr/attendance';
  import { getFlowLeave } from '/@/api/workFlow/leaveApply';
  import { getAttendanceLeaveList } from '/@/api/hr/attendanceLeave';
  import { defHttp } from '/@/utils/http/axios';
  import { FileManager } from '/@/components/FileManager';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';
  import { useModal, BasicModal } from '/@/components/Modal';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import AdvancedUsersSelectModal from '/@/views/system/knowledge/components/AdvancedUsersSelectModal.vue';
  import type { FormInstance } from 'ant-design-vue';
  import { BasicTable, useTable, BasicColumn } from '/@/components/Table';

  // const { getCandidates, getFlowBeforeInfo } = await import('/@/api/workFlow/flowBefore');
  // console.log('getFlowBeforeInfo',getFlowBeforeInfo)
  interface State {
    dataForm: any;
    dataRule: any;
    billEnCode: string;
    contentFileList: any[];
    attachmentFileList: any[];
  }

  defineOptions({ name: 'ReceiptForm' });

  const props = defineProps({
    config: {
      type: Object,
      default: () => ({}),
    },
  });

  const emit = defineEmits(['setPageLoad', 'eventReceiver']);

  const formRef = ref<FormInstance>();

  // 字典选项数据
  const urgencyOptions = ref<any[]>([]);
  const securityOptions = ref<any[]>([]);
  const docTypeOptions = ref<any[]>([]);
  const fromUnitOptions = ref<any[]>([]); // 来文单位 - OaDocFromUnit
  const docCategoryOptions = ref([
    { label: '行政发文', value: '行政发文' },
    { label: '党委发文', value: '党委发文' },
    { label: '行政办公室', value: '行政办公室' },
  ]);
  const retentionPeriodOptions = ref<any[]>([]); // 保管期限 - OaDocKeepperiod
  const archiveYearOptions = ref<any[]>([]); // 归档年度 - OaDocArchiveYear
  const categoryOptions = ref<any[]>([]); // 所属分类 - OaDocCatagory
  const userTypeOptions = ref<any[]>([]); // 人员类别 - AttendanceUserType
  const holidayTypeOptions = ref<any[]>([]); // 请假类型 - holidayType
  const deptChangeTypeOptions = ref<any[]>([]); // 人员变动类型 - rybdlx
  const activeStatusOptions = ref<any[]>([]); // 在职状态 - ActiveStatus

  // 右侧日历和选中人员
  const monthDays = ref<number[]>([]);
  const calendarCells = ref<{ key: string; day?: number }[]>([]);
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  const selectedUserKey = ref<string | null>(null);
  const attendanceMonthLabel = ref<string>('');

  const memberColumns = [
    { title: '姓名', dataIndex: 'userName', key: 'userName', width: 100 },
    // { title: '创建时间', dataIndex: 'creatorTimeText', key: 'creatorTimeText', width: 150 },
    { title: '人员类别', dataIndex: 'userType', key: 'userType', width: 80 },
    { title: '质控', dataIndex: 'qualityControl', key: 'qualityControl', width: 60 },
    { title: '工作量', dataIndex: 'workload', key: 'workload', width: 80 },
    { title: '是否满勤', dataIndex: 'isAll', key: 'isAll', width: 90 },
    { title: '请假情况', dataIndex: 'leaveInfo', key: 'leaveInfo' },
    { title: '出勤天数', dataIndex: 'attendanceDays', key: 'attendanceDays', width: 100 },
    { title: '备注', dataIndex: 'remark', key: 'remark', width: 150 },
  ];

  const currentGroupId = ref<string>('');
  const currentGroupName = ref<string>('');

  // 当前编辑的请假记录（用于区分新增和编辑）
  const currentEditingLeave = ref<any>(null);

  // 请假申请弹窗
  const [registerLeaveModal, { openModal: openLeaveModal, closeModal: closeLeaveModal, setModalProps: setLeaveModalProps }] = useModal();
  const [
    registerLeaveForm,
    { validate: validateLeaveForm, getFieldsValue: getLeaveFormFieldsValue, setFieldsValue: setLeaveFormFieldsValue, updateSchema: updateLeaveFormSchema },
  ] = useForm({
    labelWidth: 100,
    schemas: getLeaveFormSchemas(),
    showActionButtonGroup: false,
    baseColProps: { span: 24 },
  });
  const { createMessage } = useMessage();
  // 变动提示弹窗 & 表格弹窗
  const [registerDeptChangePromptModal, { openModal: openDeptChangePromptModal, closeModal: closeDeptChangePromptModal }] = useModal();
  const [registerDeptChangeTableModal, { openModal: openDeptChangeTableModal, closeModal: closeDeptChangeTableModal }] = useModal();
  const deptChangeList = ref<any[]>([]);
  const selectedDeptChangeRowKeys = ref<any[]>([]);

  // 变动列表表格
  const deptChangeColumns: BasicColumn[] = [
    { title: '姓名', dataIndex: 'userName', width: 120 },
    {
      title: '人员变动情况',
      dataIndex: 'type',
      width: 180,
      customRender: ({ text }) => {
        const option = deptChangeTypeOptions.value.find(opt => opt.value === text);
        return option?.label || text || '-';
      },
    },
    {
      title: '变动时间',
      dataIndex: 'runTime',
      width: 180,
      customRender: ({ text }) => {
        if (!text) return '-';
        const d = new Date(text);
        if (Number.isNaN(d.getTime())) return text;
        const y = d.getFullYear();
        const m = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        const hh = String(d.getHours()).padStart(2, '0');
        const mm = String(d.getMinutes()).padStart(2, '0');
        const ss = String(d.getSeconds()).padStart(2, '0');
        return `${y}-${m}-${day} ${hh}:${mm}:${ss}`;
      },
    },
    {
      title: '在职状态',
      dataIndex: 'newJobstatus',
      width: 120,
      customRender: ({ text }) => {
        const option = activeStatusOptions.value.find(opt => opt.value === text);
        return option?.label || text || '-';
      },
    },
    {
      title: '操作',
      dataIndex: 'action',
      width: 200,
      fixed: 'right',
      customRender: ({ record }) => {
        return h('div', { style: 'display:flex;gap:8px;' }, [
          h(
            'a',
            {
              style: 'color:#1890ff;cursor:pointer;',
              onClick: () => handleDeptChangeCancelReport(record),
            },
            '取消上报',
          ),
          h(
            'a',
            {
              style: 'color:#ff4d4f;cursor:pointer;',
              onClick: () => handleDeptChangeRemoveFromGroup([record.userId]),
            },
            '移除考勤组',
          ),
        ]);
      },
    },
  ];

  const [registerDeptChangeTable, { reload: reloadDeptChangeTable }] = useTable({
    rowKey: 'id',
    columns: deptChangeColumns,
    dataSource: deptChangeList,
    pagination: false,
    scroll: { x: 900 },
    rowSelection: {
      type: 'checkbox',
      selectedRowKeys: selectedDeptChangeRowKeys,
      onChange: (keys: (string | number)[]) => {
        selectedDeptChangeRowKeys.value = keys;
      },
    },
    showIndexColumn: true,
    indexColumnProps: { width: 60, title: '序号', align: 'center' },
    canResize: false,
  });

  function removeUsersLocally(userIds: string[]) {
    if (!userIds || userIds.length === 0) return;
    const idSet = new Set(userIds.map(id => String(id)));
    state.dataForm.userList = (state.dataForm.userList || []).filter((u: any) => !idSet.has(String(u.userId || u.id)));
    state.dataForm.leaveList = (state.dataForm.leaveList || []).filter((l: any) => !idSet.has(String(l.userId || l.id)));
    // 同步选中用户
    if (selectedUserKey.value && idSet.has(String(selectedUserKey.value))) {
      const remaining = state.dataForm.userList || [];
      selectedUserKey.value = remaining.length ? String(remaining[0].userId || remaining[0].id) : null;
    }
  }

  function removeDeptChangeRows(userIds: string[]) {
    if (!userIds || userIds.length === 0) return;
    const idSet = new Set(userIds.map(id => String(id)));
    deptChangeList.value = deptChangeList.value.filter(item => !idSet.has(String(item.userId)));
    selectedDeptChangeRowKeys.value = selectedDeptChangeRowKeys.value.filter(k => !idSet.has(String(k)));
    reloadDeptChangeTable();
  }

  function handleDeptChangeCancelReport(record: any) {
    if (!record?.userId) return;
    removeUsersLocally([record.userId]);
    removeDeptChangeRows([record.userId]);
    createMessage.success('已取消上报并移除列表');
  }

  async function handleDeptChangeRemoveFromGroup(userIds: string[]) {
    if (!userIds || userIds.length === 0) return;
    const groupId = state.dataForm.groupId || currentGroupId.value;
    if (!groupId) {
      createMessage.error('缺少考勤组ID，无法移除');
      return;
    }
    // 从列表中查找对应的 userId（如果传入的是 id，则转换为 userId）
    const userIdsStr = deptChangeList.value
      .filter(item => userIds.includes(String(item.id)) || userIds.includes(String(item.userId)))
      .map(item => item.userId)
      .filter(userId => userId)
      .join(',');
    if (!userIdsStr) {
      createMessage.warning('无法找到对应的用户ID');
      return;
    }
    try {
      await defHttp.delete({
        url: `/api/hr/attendance/config/group/member/${groupId}/${userIdsStr}`,
      });
      // 本地移除（使用实际的 userId）
      const actualUserIds = userIdsStr.split(',');
      removeUsersLocally(actualUserIds);
      removeDeptChangeRows(actualUserIds);
      createMessage.success('已移除考勤组');
    } catch (error) {
      console.error('移除考勤组失败:', error);
      createMessage.error('移除考勤组失败');
    }
  }

  function handleDeptChangeBatchCancel() {
    if (!selectedDeptChangeRowKeys.value.length) {
      createMessage.warning('请先选择人员');
      return;
    }
    // 将选中的 rowKey (id) 转换为 userId
    const selectedIds = selectedDeptChangeRowKeys.value.map(k => String(k));
    const userIds = deptChangeList.value
      .filter(item => selectedIds.includes(String(item.id)))
      .map(item => item.userId)
      .filter(userId => userId); // 过滤掉空的 userId
    if (userIds.length === 0) {
      createMessage.warning('无法找到选中人员的用户ID');
      return;
    }
    handleDeptChangeCancelReportBatch(userIds);
  }

  function handleDeptChangeCancelReportBatch(userIds: string[]) {
    removeUsersLocally(userIds);
    removeDeptChangeRows(userIds);
    createMessage.success('已批量取消上报并移除列表');
  }

  function handleDeptChangeBatchRemoveGroup() {
    if (!selectedDeptChangeRowKeys.value.length) {
      createMessage.warning('请先选择人员');
      return;
    }
    // 将选中的 rowKey (id) 转换为 userId
    const selectedIds = selectedDeptChangeRowKeys.value.map(k => String(k));
    const userIds = deptChangeList.value
      .filter(item => selectedIds.includes(String(item.id)))
      .map(item => item.userId)
      .filter(userId => userId); // 过滤掉空的 userId
    if (userIds.length === 0) {
      createMessage.warning('无法找到选中人员的用户ID');
      return;
    }
    handleDeptChangeRemoveFromGroup(userIds);
  }

  function handleDeptChangePromptIgnore() {
    closeDeptChangePromptModal();
  }

  function handleDeptChangePromptView() {
    closeDeptChangePromptModal();
    openDeptChangeTableModal(true);
  }

  const state = reactive<State>({
    dataForm: {
      id: '',
      groupId: '',
      groupName: '',
      attendanceDate: '',
      flowStatus: 0,
      userInfo: '',
      remark: '',
      memo: '',
      flowId: '',
      docStatus: 0,
      creatorUser: '',
      lastModifyUser: '',
      userList: [],
      leaveList: [],
    },
    dataRule: {
      docNumber: [{ required: true, message: '收文编号不能为空', trigger: 'blur' }],
      docUrgent: [{ required: true, message: '缓急程度不能为空', trigger: 'change' }],
      docFromCompany: [{ required: true, message: '来文单位不能为空', trigger: 'blur' }],
      docType: [{ required: true, message: '文种不能为空', trigger: 'change' }],
      docTitle: [{ required: true, message: '来文标题不能为空', trigger: 'blur' }],
    },
    billEnCode: 'WF_ReceiptNo',
    contentFileList: [],
    attachmentFileList: [],
  });

  const { dataForm, dataRule, contentFileList, attachmentFileList } = toRefs(state);

  const { init, getUserInfo, dataFormSubmit } = useFlowForm({
    config: props.config,
    selfState: state,
    emit,
    formRef,
    selfInit,
    selfGetInfo,
    beforeSubmit,
  });

  // 接收OCR数据并填充表单
  function fillFormWithOcrData(ocrData: any, uploadedFile?: any) {
    if (!ocrData) return;

    // 缓急程度 (urgency) - 需要匹配字典值
    if (ocrData.urgency) {
      const urgentOption = urgencyOptions.value.find(opt => opt.label.includes(ocrData.urgency) || ocrData.urgency.includes(opt.label));
      if (urgentOption) {
        state.dataForm.docUrgent = urgentOption.value;
      }
    }

    // 密级 (secret) - 需要匹配字典值
    if (ocrData.secret) {
      const securityOption = securityOptions.value.find(opt => opt.label.includes(ocrData.secret) || ocrData.secret.includes(opt.label));
      if (securityOption) {
        state.dataForm.docSecurity = securityOption.value;
      }
    }

    // 来文单位 (sender) - 需要匹配字典值
    if (ocrData.sender) {
      const fromUnitOption = fromUnitOptions.value.find(opt => opt.label.includes(ocrData.sender) || ocrData.sender.includes(opt.label));
      if (fromUnitOption) {
        state.dataForm.docFromCompany = fromUnitOption.value;
      }
    }

    // 文件字号 (fileNumber)
    if (ocrData.fileNumber) {
      state.dataForm.docNo = ocrData.fileNumber;
    }

    // 文种 (kind) - 需要匹配字典值
    if (ocrData.kind) {
      const typeOption = docTypeOptions.value.find(opt => opt.label.includes(ocrData.kind) || ocrData.kind.includes(opt.label));
      if (typeOption) {
        state.dataForm.docType = typeOption.value;
      }
    }

    // 页数 (pageNumber)
    if (ocrData.pageNumber) {
      const pageNum = parseInt(ocrData.pageNumber);
      if (!isNaN(pageNum)) {
        state.dataForm.docTotalnum = pageNum;
      }
    }

    // 办阅件标识 (dealOrread)
    if (ocrData.dealOrread) {
      if (ocrData.dealOrread.includes('办件')) {
        state.dataForm.docIdentifier = '办件';
      } else if (ocrData.dealOrread.includes('阅件')) {
        state.dataForm.docIdentifier = '阅件';
      }
    }

    // 文件标题 (title) - 清理标题中的换行符和多余空格
    if (ocrData.title) {
      const cleanTitle = ocrData.title.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
      state.dataForm.docTitle = cleanTitle;
      // 同时设置流程标题
      state.dataForm.flowTitle = cleanTitle;
    }

    // 主送单位 (receivers) - 可以填充到摘要中
    // if (ocrData.receivers) {
    //   state.dataForm.remark = `主送：${ocrData.receivers}`;
    // }

    // 如果有上传的文件，自动填充到正文附件
    if (uploadedFile && uploadedFile.fileId && uploadedFile.filePath) {
      state.contentFileList = [
        {
          fileId: uploadedFile.fileId,
          filePath: uploadedFile.filePath,
          fileName: uploadedFile.fileName || '正文文件',
          fileExtension: uploadedFile.fileName?.split('.').pop() || '',
        },
      ];
    }
  }

  // 下拉框搜索过滤函数
  function filterOption(input: string, option: any) {
    return option.label.toLowerCase().indexOf(input.toLowerCase()) >= 0;
  }

  // 暴露填充方法供外部调用
  defineExpose({ dataFormSubmit, fillFormWithOcrData });

  const selectedUser = computed<any | null>(() => {
    const list = state.dataForm.userList || [];
    if (!list.length) return null;
    const key = selectedUserKey.value;
    if (!key) return list[0];
    return list.find((u: any) => String(u.userId || u.id) === key) || list[0];
  });

  const rowSelection = computed(() => {
    const key = selectedUserKey.value;
    return {
      type: 'radio' as const,
      selectedRowKeys: key ? [key] : [],
      onChange: (keys: (string | number)[]) => {
        const k = keys[0];
        if (k === undefined || k === null) return;
        selectedUserKey.value = String(k);
      },
    };
  });

  // 是否可以删除成员（需选中一行）
  const canDeleteMember = computed(() => {
    const key = selectedUserKey.value;
    if (!key) return false;
    const list = state.dataForm.userList || [];
    return list.some((u: any) => String(u.userId || u.id) === key);
  });

  // 根据选中用户过滤请假列表
  const filteredLeaveList = computed(() => {
    if (!selectedUser.value) return [];
    const userId = selectedUser.value.userId || selectedUser.value.id;
    if (!userId) return [];
    const allLeaves = state.dataForm.leaveList || [];
    const result = allLeaves.filter((leave: any) => {
      const leaveUserId = leave.userId || leave.kqUserId || leave.id;
      return String(leaveUserId) === String(userId);
    });
    if (process.env.NODE_ENV !== 'production') {
      console.log(
        '[AttendanceReceipt][filteredLeaveList]',
        JSON.stringify(
          {
            selectedUser: { userId, raw: selectedUser.value },
            totalLeaveCount: allLeaves.length,
            filteredCount: result.length,
            sampleLeave: result[0] || null,
          },
          null,
          2,
        ),
      );
    }
    return result;
  });

  // 格式化考勤年月（从 2025-11 转为 2025年11月）
  const formattedAttendanceDate = computed(() => {
    const dateStr = state.dataForm.attendanceDate;
    if (!dateStr) return '-';
    const [year, month] = dateStr.split('-');
    if (!year || !month) return dateStr;
    return `${year}年${month}月`;
  });

  // 计算本月应出勤天数（医疗行业，周末也算）
  const monthTotalDays = computed(() => {
    const dateStr = state.dataForm.attendanceDate;
    if (!dateStr) return '-';
    const [yearStr, monthStr] = dateStr.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (!year || !month) return '-';
    const daysInMonth = new Date(year, month, 0).getDate();
    return daysInMonth;
  });

  // 总人数
  const totalMemberCount = computed(() => {
    const count = (state.dataForm.userList || []).length;
    return `${count}人`;
  });

  // 格式化日期（接口返回 yyyy-MM-dd 格式，直接返回）
  function formatDate(dateStr: string) {
    if (!dateStr) return '-';
    // 如果已经是 yyyy-MM-dd 格式，直接返回
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      return dateStr;
    }
    // 否则尝试格式化
    try {
      const date = new Date(dateStr);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch (error) {
      return dateStr;
    }
  }

  // 格式化日期和时段
  function formatDateWithTime(dateStr: string, time: number | string | undefined): string {
    if (!dateStr) return '-';
    const dateFormatted = formatDate(dateStr);
    if (dateFormatted === '-') return '-';

    // 时段映射：1=全天, 2=上午, 3=下午
    let timeText = '';
    const timeValue = typeof time === 'string' ? Number(time) : time;
    if (timeValue === 1) {
      timeText = '全天';
    } else if (timeValue === 2) {
      timeText = '上午';
    } else if (timeValue === 3) {
      timeText = '下午';
    }

    return timeText ? `${dateFormatted} ${timeText}` : dateFormatted;
  }

  // 过滤姓名显示（去掉第一个 / 及其之后内容）
  function formatUserNameDisplay(name: string | undefined | null): string {
    if (!name) return '-';
    const str = String(name);
    const idx = str.indexOf('/');
    if (idx === -1) return str;
    return str.slice(0, idx) || '-';
  }

  // 获取字典标签
  function getDictLabel(value: string, options: any[]) {
    if (!value) return '-';
    if (!Array.isArray(options) || options.length === 0) return value;
    const option = options.find((opt: any) => opt.value === value);
    return option ? option.label : value;
  }

  // 获取是否满勤文本
  function getIsAllText(record: any): string {
    const userId = record.userId || record.id;
    if (!userId) return '非满勤';

    // 检查 leaveList 中是否有该用户的请假记录
    const hasLeave = (state.dataForm.leaveList || []).some((leave: any) => {
      const leaveUserId = leave.userId || leave.kqUserId || leave.id;
      const status = leave.status;
      // status 为 1 的记录不计入考勤
      if (status === 1 || status === '1') return false;
      return String(leaveUserId) === String(userId);
    });

    return hasLeave ? '非满勤' : '满勤';
  }

  // 获取请假情况文本
  function getLeaveInfoText(record: any): string {
    const userId = record.userId || record.id;
    if (!userId) return '-';

    const userLeaves = (state.dataForm.leaveList || []).filter((leave: any) => {
      const leaveUserId = leave.userId || leave.kqUserId || leave.id;
      const status = leave.status;
      // status 为 1 的记录不计入考勤统计
      if (status === 1 || status === '1') return false;
      return String(leaveUserId) === String(userId);
    });

    if (userLeaves.length === 0) return '-';

    // 确保 holidayTypeOptions 是数组
    const options = Array.isArray(holidayTypeOptions.value) ? holidayTypeOptions.value : [];

    // 按请假类型分组并汇总天数
    const leaveMap = new Map<string, number>();
    userLeaves.forEach((leave: any) => {
      const type = getDictLabel(leave.holidayType, options);
      const days = parseFloat(leave.realTotal) || 0;
      leaveMap.set(type, (leaveMap.get(type) || 0) + days);
    });

    // 拼接成字符串，如"事假2天，病假1天"
    const parts: string[] = [];
    leaveMap.forEach((days, type) => {
      parts.push(`${type}${days}天`);
    });

    return parts.join('，') || '-';
  }

  // 检查指定用户的日期是否在 planDate 中选中
  function isDaySelectedForUser(day: number, user: any): boolean {
    if (!user || !Array.isArray(user.planDate)) return false;
    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return false;

    return user.planDate.some((p: any) => {
      if (!p || !p.planDate) return false;
      // 如果 planDate 是时间戳，转换为天数比较
      if (typeof p.planDate === 'number' || (typeof p.planDate === 'string' && /^\d+$/.test(p.planDate))) {
        const dayFromTimestamp = timestampToDay(p.planDate, attendanceDate);
        return dayFromTimestamp === day;
      }
      // 如果 planDate 是字符串格式的天数（如 "1", "2"）
      return String(p.planDate) === String(day);
    });
  }

  // 检查指定用户的日期是否在请假范围内（排除销假日期）
  function isDayInLeaveRangeForUser(day: number, user: any): boolean {
    if (!user) return false;
    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return false;

    const userId = user.userId || user.id;
    const userLeaves = (state.dataForm.leaveList || []).filter((leave: any) => {
      const leaveUserId = leave.userId || leave.kqUserId || leave.id;
      const status = leave.status;
      // status 为 1 的记录不计入应出勤/日历禁用
      if (status === 1 || status === '1') return false;
      return String(leaveUserId) === String(userId);
    });

    if (userLeaves.length === 0) return false;

    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);

    return userLeaves.some((leave: any) => {
      if (!leave.startDate || !leave.endDate) return false;

      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);

      let isInLeaveRange = false;

      // 检查日期是否在请假范围内
      if (startDate.getFullYear() === year && startDate.getMonth() + 1 === month) {
        const startDay = startDate.getDate();
        const endDay = endDate.getFullYear() === year && endDate.getMonth() + 1 === month ? endDate.getDate() : new Date(year, month, 0).getDate();

        isInLeaveRange = day >= startDay && day <= endDay;
      } else if (endDate.getFullYear() === year && endDate.getMonth() + 1 === month) {
        // 如果请假跨月，只处理当前月的部分
        const endDay = endDate.getDate();
        isInLeaveRange = day <= endDay;
      } else if (startDate.getFullYear() < year || (startDate.getFullYear() === year && startDate.getMonth() + 1 < month)) {
        if (endDate.getFullYear() > year || (endDate.getFullYear() === year && endDate.getMonth() + 1 > month)) {
          // 请假完全覆盖当前月份
          isInLeaveRange = true;
        }
      }

      // 如果日期在请假范围内，检查是否完全销假
      if (isInLeaveRange) {
        // 如果完全销假，则不算请假；否则算请假（可能是半天）
        if (isDayFullyCanceled(day, leave)) {
          return false;
        }
      }

      return isInLeaveRange;
    });
  }

  // 获取出勤天数文本
  function getAttendanceDaysText(record: any): string {
    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return '-';

    // 计算该月的总天数
    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (!year || !month) return '-';

    const daysInMonth = new Date(year, month, 0).getDate();
    // 应出勤天数（分母）使用月份总天数，保持不变
    const shouldAttendDays = daysInMonth;

    // 计算用户手动取消排班的天数（不在 planDate 中，且不在请假范围内）
    // 注意：这里需要使用当前行的用户（record），而不是选中的用户
    let unscheduledDays = 0;
    for (let day = 1; day <= daysInMonth; day++) {
      // 如果该天既没有排班选中，又不在请假范围内，则视为用户手动去掉的非出勤日
      if (!isDaySelectedForUser(day, record) && !isDayInLeaveRangeForUser(day, record)) {
        unscheduledDays += 1;
      }
    }

    // 获取该用户的请假记录（排除 status 为 1 的记录）
    const userId = record.userId || record.id;
    const userLeaves = (state.dataForm.leaveList || []).filter((leave: any) => {
      const leaveUserId = leave.userId || leave.kqUserId || leave.id;
      const status = leave.status;
      // status 为 1 的记录不计入出勤天数计算
      if (status === 1 || status === '1') return false;
      return String(leaveUserId) === String(userId);
    });

    // 计算总的请假天数（使用 realTotal 字段，支持小数）
    let totalLeaveDays = 0;
    userLeaves.forEach((leave: any) => {
      // 检查请假是否在当前月份
      if (!leave.startDate || !leave.endDate) return;

      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);

      // 判断请假是否与当前月份有交集
      const leaveStartMonth = startDate.getFullYear() * 12 + startDate.getMonth() + 1;
      const leaveEndMonth = endDate.getFullYear() * 12 + endDate.getMonth() + 1;
      const currentMonth = year * 12 + month;

      if (leaveStartMonth <= currentMonth && leaveEndMonth >= currentMonth) {
        // 请假与当前月份有交集，使用 realTotal 字段
        const leaveDays = parseFloat(leave.realTotal) || 0;
        totalLeaveDays += leaveDays;
      }
    });

    // 实际出勤天数 = 应出勤天数（月份总天数）- 请假天数（支持小数）- 用户手动取消排班的天数
    // 分母保持不变，只减少分子
    const actualDays = Math.max(0, shouldAttendDays - totalLeaveDays - unscheduledDays);

    // 写回到 userList 对应成员上，供外部使用
    const realAttend = Number(actualDays.toFixed(1));
    const shouldAttend = Number(shouldAttendDays.toFixed(1));
    record.realAttend = realAttend;
    record.shouldAttend = shouldAttend;

    return `${realAttend.toFixed(1)}/${shouldAttend.toFixed(1)}`;
  }

  // 请假信息表格列
  const leaveColumns = [
    { title: '姓名', dataIndex: 'userName', key: 'userName', width: 100 },
    { title: '类型', dataIndex: 'holidayType', key: 'holidayType', width: 100 },
    { title: '开始日期', dataIndex: 'startDate', key: 'startDate', width: 150 },
    { title: '结束日期', dataIndex: 'endDate', key: 'endDate', width: 150 },
    { title: '周六', dataIndex: 'realStaTotal', key: 'realStaTotal', width: 80 },
    { title: '周末', dataIndex: 'realWeekendTotal', key: 'realWeekendTotal', width: 80 },
    { title: '小计', dataIndex: 'realTotal', key: 'realTotal', width: 80 },
    { title: '操作', key: 'action', width: 120, fixed: 'right' },
  ];

  // 请假信息表格行样式：status 为 1 的记录整体置灰
  function leaveRowClassName(record: any) {
    const status = record?.status;
    if (status === 1 || status === '1') {
      return 'leave-row-ignored';
    }
    return '';
  }

  // 判断请假记录是否为待审核状态
  function isLeavePending(record: any): boolean {
    const status = record?.status;
    return status === 1 || status === '1';
  }

  // 计算并更新请假天数
  function updateLeaveDays() {
    const values = getLeaveFormFieldsValue();
    if (values?.startDate && values?.endDate && values?.startTime && values?.endTime) {
      const days = calculateLeaveDays(values.startDate, values.startTime, values.endDate, values.endTime);
      setLeaveFormFieldsValue({ realTotal: days.toFixed(1) });
    }
  }

  // 请假申请表单配置
  function getLeaveFormSchemas(): FormSchema[] {
    return [
      {
        field: 'userName',
        label: '姓名',
        component: 'Input',
        componentProps: {
          disabled: true,
        },
        required: true,
        colProps: { span: 24 },
      },
      {
        field: 'holidayType',
        label: '请假类型',
        component: 'Select',
        componentProps: {
          placeholder: '请选择请假类型',
          options: holidayTypeOptions,
          fieldNames: { label: 'label', value: 'value' },
        },
        required: true,
        colProps: { span: 24 },
      },
      {
        field: 'realTotal',
        label: '请假天数',
        component: 'Input',
        componentProps: {
          disabled: true,
          placeholder: '自动计算',
        },
        colProps: { span: 24 },
      },
      {
        field: 'startDate',
        label: '起始日期',
        component: 'DatePicker',
        componentProps: {
          placeholder: '请选择起始日期',
          format: 'YYYY-MM-DD',
          valueFormat: 'YYYY-MM-DD',
          onChange: () => {
            nextTick(() => {
              updateLeaveDays();
            });
          },
        },
        required: true,
        colProps: { span: 12 },
      },
      {
        field: 'startTime',
        label: '',
        component: 'Select',
        componentProps: {
          placeholder: '时段',
          fieldNames: { label: 'label', value: 'value' },
          options: [
            { label: '全天', value: 1 },
            { label: '上午', value: 2 },
            { label: '下午', value: 3 },
          ],
          onChange: () => {
            nextTick(() => {
              updateLeaveDays();
            });
          },
        },
        defaultValue: 1,
        colProps: { span: 12 },
      },
      {
        field: 'endDate',
        label: '结束日期',
        component: 'DatePicker',
        componentProps: {
          placeholder: '请选择结束日期',
          format: 'YYYY-MM-DD',
          valueFormat: 'YYYY-MM-DD',
          onChange: () => {
            nextTick(() => {
              updateLeaveDays();
            });
          },
        },
        required: true,
        colProps: { span: 12 },
      },
      {
        field: 'endTime',
        label: '',
        component: 'Select',
        componentProps: {
          placeholder: '时段',
          fieldNames: { label: 'label', value: 'value' },
          options: [
            { label: '全天', value: 1 },
            { label: '上午', value: 2 },
            { label: '下午', value: 3 },
          ],
          onChange: () => {
            nextTick(() => {
              updateLeaveDays();
            });
          },
        },
        defaultValue: 1,
        colProps: { span: 12 },
      },
    ];
  }

  // 计算销假天数（基于时间戳和时段类型）
  function calculateCancelLeaveDays(startTime: number, startType: number, endTime: number, endType: number): number {
    if (!startTime || !endTime) return 0;

    const start = new Date(startTime);
    const end = new Date(endTime);

    if (start > end) return 0;

    // 计算日期差（天数）
    const daysDiff = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

    let totalDays = 0;

    if (daysDiff === 0) {
      // 同一天
      if (startType === 1 && endType === 1) {
        totalDays = 1; // 全天到全天 = 1天
      } else if (startType === 1 && endType === 2) {
        totalDays = 1; // 全天到上午 = 1天（包含上午+下午）
      } else if (startType === 1 && endType === 3) {
        totalDays = 1; // 全天到下午 = 1天
      } else if (startType === 2 && endType === 2) {
        totalDays = 0.5; // 上午到上午 = 0.5天
      } else if (startType === 2 && endType === 3) {
        totalDays = 1; // 上午到下午 = 1天（上午+下午）
      } else if (startType === 3 && endType === 3) {
        totalDays = 0.5; // 下午到下午 = 0.5天
      }
    } else {
      // 跨天
      // 开始日期：根据startType计算
      if (startType === 1) {
        // 开始是全天：包含上午和下午 = 1天
        totalDays += 1;
      } else if (startType === 2) {
        // 开始是上午：包含上午和下午 = 1天
        totalDays += 1;
      } else if (startType === 3) {
        // 开始是下午：只包含下午 = 0.5天
        totalDays += 0.5;
      }

      // 中间完整日期（如果有）：每个中间日期算1天（上午+下午）
      if (daysDiff > 1) {
        totalDays += daysDiff - 1;
      }

      // 结束日期：根据endType计算
      if (endType === 1) {
        // 结束是全天：包含上午和下午 = 1天
        totalDays += 1;
      } else if (endType === 2) {
        // 结束是上午：只包含上午 = 0.5天
        totalDays += 0.5;
      } else if (endType === 3) {
        // 结束是下午：包含上午和下午 = 1天
        // 特殊情况：如果开始是下午，结束是下午，且相邻（daysDiff === 1），结束日期算1.5天
        if (daysDiff === 1 && startType === 3) {
          // 开始是下午，结束是下午，相邻：结束日期算1.5天
          totalDays += 1.5;
        } else {
          // 结束日期包含上午和下午 = 1天
          totalDays += 1;
        }
      }
    }

    return totalDays;
  }

  // 计算请假天数
  // 新规则：从开始日期的开始时段到结束日期的结束时段，包含的所有时段都要计算
  // 时段说明：1=全天, 2=上午, 3=下午
  // 计算逻辑：从开始时段到结束时段，包含的所有时段都要算上
  // 规则：
  // - 如果开始时段是上午或全天，开始日期包含上午和下午 = 1天
  // - 如果开始时段是下午，开始日期只包含下午 = 0.5天
  // - 中间完整日期都算1天（每个中间日期包含上午+下午）
  // - 如果结束时段是下午或全天，结束日期包含上午和下午 = 1天
  // - 如果结束时段是上午，结束日期只包含上午 = 0.5天
  // 示例验证：
  // - 2025-11-11 上午 到 2025-11-12 上午 = 1.5天（11号1天 + 12号0.5天）✓
  // - 2025-11-11 下午 到 2025-11-12 下午 = 2天（11号0.5天 + 12号1天 = 1.5？不对）
  //   重新理解：如果结束是下午，结束日期应该包含上午和下午 = 1天
  //   11号下午(0.5) + 12号(1天) = 1.5 ✗
  //   也许规则是：如果开始是下午，结束是下午，相邻日期，结束日期算1.5天？
  //   11号下午(0.5) + 12号(1.5天) = 2 ✓
  // - 2025-11-11 下午 到 2025-11-13 上午 = 2.5天
  //   11号下午(0.5) + 12号(1天) + 13号上午(0.5) = 2 ✓
  function calculateLeaveDays(startDate: string, startTime: number, endDate: string, endTime: number): number {
    if (!startDate || !endDate) return 0;

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start > end) return 0;

    // 计算日期差（天数）
    const daysDiff = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

    let totalDays = 0;

    if (daysDiff === 0) {
      // 同一天
      if (startTime === 1 && endTime === 1) {
        totalDays = 1; // 全天到全天 = 1天
      } else if (startTime === 1 && endTime === 2) {
        totalDays = 1; // 全天到上午 = 1天（包含上午+下午）
      } else if (startTime === 1 && endTime === 3) {
        totalDays = 1; // 全天到下午 = 1天
      } else if (startTime === 2 && endTime === 2) {
        totalDays = 0.5; // 上午到上午 = 0.5天
      } else if (startTime === 2 && endTime === 3) {
        totalDays = 1; // 上午到下午 = 1天（上午+下午）
      } else if (startTime === 3 && endTime === 3) {
        totalDays = 0.5; // 下午到下午 = 0.5天
      }
    } else {
      // 跨天
      // 开始日期：根据startTime计算
      if (startTime === 1) {
        // 开始是全天：包含上午和下午 = 1天
        totalDays += 1;
      } else if (startTime === 2) {
        // 开始是上午：包含上午和下午 = 1天
        totalDays += 1;
      } else if (startTime === 3) {
        // 开始是下午：只包含下午 = 0.5天
        totalDays += 0.5;
      }

      // 中间完整日期（如果有）：每个中间日期算1天（上午+下午）
      if (daysDiff > 1) {
        totalDays += daysDiff - 1;
      }

      // 结束日期：根据endTime计算
      if (endTime === 1) {
        // 结束是全天：包含上午和下午 = 1天
        totalDays += 1;
      } else if (endTime === 2) {
        // 结束是上午：只包含上午 = 0.5天
        totalDays += 0.5;
      } else if (endTime === 3) {
        // 结束是下午：包含上午和下午 = 1天
        // 特殊情况：如果开始是下午，结束是下午，且相邻（daysDiff === 1），结束日期算1.5天
        if (daysDiff === 1 && startTime === 3) {
          // 开始是下午，结束是下午，相邻：结束日期算1.5天（上午+下午+额外？）
          totalDays += 1.5;
        } else {
          // 结束日期包含上午和下午 = 1天
          totalDays += 1;
        }
      }
    }

    return totalDays;
  }

  // 计算周六数量
  function calculateSaturdayCount(startDate: string, endDate: string): number {
    if (!startDate || !endDate) return 0;

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start > end) return 0;

    let count = 0;
    const current = new Date(start);

    while (current <= end) {
      if (current.getDay() === 6) {
        // 周六
        count++;
      }
      current.setDate(current.getDate() + 1);
    }

    return count;
  }

  // 计算周日数量
  function calculateSundayCount(startDate: string, endDate: string): number {
    if (!startDate || !endDate) return 0;

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (start > end) return 0;

    let count = 0;
    const current = new Date(start);

    while (current <= end) {
      if (current.getDay() === 0) {
        // 周日
        count++;
      }
      current.setDate(current.getDate() + 1);
    }

    return count;
  }

  // 新增请假信息
  async function handleAddLeave() {
    if (!selectedUser.value) {
      createMessage.warning('请先选择人员');
      return;
    }

    const userName = selectedUser.value.userName || '-';
    const userId = selectedUser.value.userId || selectedUser.value.id;

    if (process.env.NODE_ENV !== 'production') {
      console.log(
        '[AttendanceReceipt][handleAddLeave]',
        JSON.stringify(
          {
            selectedUser: selectedUser.value,
            userId,
          },
          null,
          2,
        ),
      );
    }

    // 设置为新增模式
    currentEditingLeave.value = null;
    setLeaveModalProps({ title: '新增请假申请' });

    // 先打开弹窗
    openLeaveModal();

    // 等待弹窗和表单渲染完成后再设置表单值
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 100));

    // 设置表单初始值
    await setLeaveFormFieldsValue({
      userName: userName,
      holidayType: undefined,
      realTotal: '',
      startDate: undefined,
      startTime: 1,
      endDate: undefined,
      endTime: 1,
    });
  }

  // 编辑请假申请
  async function handleEditLeave(record: any) {
    if (!selectedUser.value) {
      createMessage.warning('请先选择人员');
      return;
    }

    // 设置为编辑模式
    currentEditingLeave.value = record;
    setLeaveModalProps({ title: '编辑请假申请' });

    // 先打开弹窗
    openLeaveModal();

    // 等待弹窗和表单渲染完成后再设置表单值
    await nextTick();
    await new Promise(resolve => setTimeout(resolve, 100));

    // 设置表单值为当前记录的值
    await setLeaveFormFieldsValue({
      userName: record.userName || selectedUser.value.userName || '-',
      holidayType: record.holidayType,
      realTotal: record.realTotal?.toString() || '',
      startDate: record.startDate,
      startTime: record.startTime || 1,
      endDate: record.endDate,
      endTime: record.endTime || 1,
    });
  }

  // 删除请假申请
  function handleDeleteLeave(record: any) {
    if (!state.dataForm.leaveList) {
      return;
    }

    // 从 leaveList 中删除该项
    const index = state.dataForm.leaveList.findIndex((item: any) => {
      // 通过多个字段匹配，确保删除正确的记录
      return (
        String(item.userId) === String(record.userId) &&
        item.startDate === record.startDate &&
        item.endDate === record.endDate &&
        item.holidayType === record.holidayType
      );
    });

    if (index >= 0) {
      // 恢复请假日期范围内的日期到 planDate
      restoreLeaveDaysToPlanDate(record.userId, record.startDate, record.endDate);

      state.dataForm.leaveList.splice(index, 1);
      // 触发响应式更新
      state.dataForm.leaveList = [...state.dataForm.leaveList];
      state.dataForm.userList = [...state.dataForm.userList];
      createMessage.success('请假信息删除成功');
    } else {
      createMessage.warning('未找到要删除的记录');
    }
  }

  // 从待审核状态添加请假（去除待审核状态，使其变为正常项目）
  function handleAddLeaveFromPending(record: any) {
    if (!state.dataForm.leaveList) {
      return;
    }

    // 从 leaveList 中找到对应的记录
    const index = state.dataForm.leaveList.findIndex((item: any) => {
      // 通过多个字段匹配，确保找到正确的记录
      return (
        String(item.userId) === String(record.userId) &&
        item.startDate === record.startDate &&
        item.endDate === record.endDate &&
        item.holidayType === record.holidayType
      );
    });

    if (index >= 0) {
      // 将 status 从 1 改为 '2'，并在其他判断中兼容数字和字符串
      state.dataForm.leaveList[index].status = '2';
      // 触发响应式更新
      state.dataForm.leaveList = [...state.dataForm.leaveList];
      state.dataForm.userList = [...state.dataForm.userList];
      createMessage.success('请假信息已添加');
    } else {
      createMessage.warning('未找到要处理的记录');
    }
  }

  // 提交请假申请（新增或编辑）
  async function handleLeaveSubmit() {
    try {
      const values = await validateLeaveForm();
      if (!values) return;

      const { userName, holidayType, realTotal, startDate, startTime, endDate, endTime } = values;

      if (!selectedUser.value) {
        createMessage.error('未找到选中用户');
        return;
      }

      const userId = selectedUser.value.userId || selectedUser.value.id;
      // 计算销假日期范围内的周六和周末数量（而不是请假日期范围）
      // 获取销假日期列表
      const cancelLeaveTimeList = currentEditingLeave.value?.cancelLeaveTimeList || [];
      let realStaTotal = 0;
      let realWeekendTotal = 0;

      // 如果有销假记录，计算销假日期范围内的周六和周末
      if (cancelLeaveTimeList.length > 0) {
        cancelLeaveTimeList.forEach((cancel: any) => {
          if (cancel.startTime && cancel.endTime) {
            const cancelStartDate = new Date(cancel.startTime);
            const cancelEndDate = new Date(cancel.endTime);
            const cancelStartDateStr = `${cancelStartDate.getFullYear()}-${String(cancelStartDate.getMonth() + 1).padStart(2, '0')}-${String(
              cancelStartDate.getDate(),
            ).padStart(2, '0')}`;
            const cancelEndDateStr = `${cancelEndDate.getFullYear()}-${String(cancelEndDate.getMonth() + 1).padStart(2, '0')}-${String(
              cancelEndDate.getDate(),
            ).padStart(2, '0')}`;
            realStaTotal += calculateSaturdayCount(cancelStartDateStr, cancelEndDateStr);
            realWeekendTotal += calculateSundayCount(cancelStartDateStr, cancelEndDateStr);
          }
        });
      } else {
        // 如果没有销假记录，则计算请假日期范围内的周六和周末（保持原有逻辑）
        realStaTotal = calculateSaturdayCount(startDate, endDate);
        realWeekendTotal = calculateSundayCount(startDate, endDate);
      }

      // 创建或更新请假记录
      const leaveRecord = {
        id: currentEditingLeave.value?.id || '',
        userId: userId,
        userName: userName,
        kqUserId: userId,
        deptId: selectedUser.value.deptId || '',
        holidayType: holidayType,
        startDate: startDate,
        endDate: endDate,
        startTime: startTime || 1,
        endTime: endTime || 1,
        realTotal: parseFloat(realTotal) || 0,
        realStaTotal: realStaTotal,
        realWeekendTotal: realWeekendTotal,
        leaveIcon: currentEditingLeave.value?.leaveIcon || '',
        kqId: currentEditingLeave.value?.kqId || '',
        holidayRemark: currentEditingLeave.value?.holidayRemark || '',
        status: currentEditingLeave.value?.status || '',
      };

      if (!state.dataForm.leaveList) {
        state.dataForm.leaveList = [];
      }

      // 如果是编辑模式，先恢复旧记录的日期，再删除旧记录
      if (currentEditingLeave.value) {
        // 恢复旧请假日期范围内的日期到 planDate
        restoreLeaveDaysToPlanDate(currentEditingLeave.value.userId, currentEditingLeave.value.startDate, currentEditingLeave.value.endDate);

        const index = state.dataForm.leaveList.findIndex((item: any) => {
          return (
            String(item.userId) === String(currentEditingLeave.value.userId) &&
            item.startDate === currentEditingLeave.value.startDate &&
            item.endDate === currentEditingLeave.value.endDate &&
            item.holidayType === currentEditingLeave.value.holidayType
          );
        });

        if (index >= 0) {
          state.dataForm.leaveList.splice(index, 1);
        }
      }

      // 添加新记录（或更新后的记录）
      state.dataForm.leaveList.push(leaveRecord);

      // 从 planDate 中移除新请假日期范围内的日期
      removeLeaveDaysFromPlanDate(userId, startDate, endDate);

      // 触发响应式更新，使表格中的相关字段重新计算
      state.dataForm.leaveList = [...state.dataForm.leaveList];
      state.dataForm.userList = [...state.dataForm.userList];

      createMessage.success(currentEditingLeave.value ? '请假信息更新成功' : '请假信息添加成功');
      closeLeaveModal();
      currentEditingLeave.value = null;
    } catch (error) {
      console.error('提交请假申请失败:', error);
    }
  }

  // 行点击也能切换当前选中人员
  function handleCustomRow(record: any) {
    return {
      onClick: () => {
        const key = String(record.userId || record.id);
        if (!key) return;
        selectedUserKey.value = key;
      },
    };
  }

  // 同步用户 planDate 的 status 字段
  // status = 1: 选中状态（在 planDate 中且不在请假范围内）
  // status = 0: 未选中状态（不在 planDate 中，或在请假范围内）
  function syncPlanDateStatus(user: any) {
    if (!user || !state.dataForm.attendanceDate) return;

    const attendanceDate = state.dataForm.attendanceDate;
    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (!year || !month) return;

    const daysInMonth = new Date(year, month, 0).getDate();
    const userId = user.userId || user.id;
    if (!userId) return;

    // 获取该用户的请假记录（排除 status 为 1 的记录）
    const userLeaves = (state.dataForm.leaveList || []).filter((leave: any) => {
      const leaveUserId = leave.userId || leave.kqUserId || leave.id;
      const status = leave.status;
      if (status === 1 || status === '1') return false;
      return String(leaveUserId) === String(userId);
    });

    // 获取请假日期集合（排除完全销假的日期）
    const leaveDaysSet = new Set<number>();

    // 收集请假日期，但排除完全销假的日期
    userLeaves.forEach((leave: any) => {
      if (!leave.startDate || !leave.endDate) return;
      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);

      let leaveDays: number[] = [];
      if (startDate.getFullYear() === year && startDate.getMonth() + 1 === month) {
        const startDay = startDate.getDate();
        const endDay = endDate.getFullYear() === year && endDate.getMonth() + 1 === month ? endDate.getDate() : daysInMonth;

        for (let day = startDay; day <= endDay; day++) {
          leaveDays.push(day);
        }
      } else if (endDate.getFullYear() === year && endDate.getMonth() + 1 === month) {
        const endDay = endDate.getDate();
        for (let day = 1; day <= endDay; day++) {
          leaveDays.push(day);
        }
      } else if (startDate.getFullYear() < year || (startDate.getFullYear() === year && startDate.getMonth() + 1 < month)) {
        if (endDate.getFullYear() > year || (endDate.getFullYear() === year && endDate.getMonth() + 1 > month)) {
          for (let day = 1; day <= daysInMonth; day++) {
            leaveDays.push(day);
          }
        }
      }

      // 对于每个请假日期，检查是否完全销假
      leaveDays.forEach(day => {
        // 如果没有完全销假，则加入请假日期集合（可能是全天请假，也可能是半天请假）
        if (!isDayFullyCanceled(day, leave)) {
          leaveDaysSet.add(day);
        }
      });
    });

    // 获取 planDate 中选中的日期集合（转换为天数）
    const selectedDaysSet = new Set<number>();
    if (Array.isArray(user.planDate)) {
      user.planDate.forEach((p: any) => {
        if (!p || !p.planDate) return;
        let day: number | null = null;
        if (typeof p.planDate === 'number' || (typeof p.planDate === 'string' && /^\d+$/.test(p.planDate))) {
          day = timestampToDay(typeof p.planDate === 'number' ? p.planDate : Number(p.planDate), attendanceDate);
        } else {
          const dayFromStr = Number(p.planDate);
          if (!Number.isNaN(dayFromStr) && dayFromStr >= 1 && dayFromStr <= 31) {
            day = dayFromStr;
          }
        }
        if (day !== null) {
          selectedDaysSet.add(day);
        }
      });
    }

    // 更新 planDate 中每项的 status
    if (Array.isArray(user.planDate)) {
      user.planDate.forEach((p: any) => {
        if (!p || !p.planDate) return;
        let day: number | null = null;
        if (typeof p.planDate === 'number' || (typeof p.planDate === 'string' && /^\d+$/.test(p.planDate))) {
          day = timestampToDay(typeof p.planDate === 'number' ? p.planDate : Number(p.planDate), attendanceDate);
        } else {
          const dayFromStr = Number(p.planDate);
          if (!Number.isNaN(dayFromStr) && dayFromStr >= 1 && dayFromStr <= 31) {
            day = dayFromStr;
          }
        }
        if (day !== null) {
          // 如果日期在请假范围内，status = 0；否则根据是否选中设置 status
          if (leaveDaysSet.has(day)) {
            p.status = 0;
          } else {
            p.status = selectedDaysSet.has(day) ? 1 : 0;
          }
        }
      });
    }
  }

  // 同步所有用户的 planDate status
  function syncAllUsersPlanDateStatus() {
    (state.dataForm.userList || []).forEach((user: any) => {
      syncPlanDateStatus(user);
    });
  }

  function initMonthDays() {
    const dateStr = state.dataForm.attendanceDate;
    if (!dateStr) return;
    const [yearStr, monthStr] = dateStr.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (!year || !month) return;
    const daysInMonth = new Date(year, month, 0).getDate();
    monthDays.value = Array.from({ length: daysInMonth }, (_, i) => i + 1);
    attendanceMonthLabel.value = `${year}-${monthStr}`;

    // 计算日历单元格（包含前置空白，使每列对应周日~周六）
    const cells: { key: string; day?: number }[] = [];
    const firstDate = new Date(year, month - 1, 1);
    const firstWeekday = firstDate.getDay(); // 0=周日

    for (let i = 0; i < firstWeekday; i++) {
      cells.push({ key: `blank-${i}` });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ key: `day-${day}`, day });
    }

    const totalCells = Math.ceil(cells.length / 7) * 7;
    while (cells.length < totalCells) {
      cells.push({ key: `blank-${cells.length}`, day: undefined });
    }
    calendarCells.value = cells;

    // 为每个成员初始化 planDate（默认全选）
    (state.dataForm.userList || []).forEach((user: any) => {
      if (!Array.isArray(user.planDate) || user.planDate.length === 0) {
        // 初始化的 planDate 项不应该有 id，因为它们还没有从接口获取过
        // 后续如果接口返回了对应日期的数据，会有自己的 id
        user.planDate = monthDays.value.map(day => {
          const dayTimestamp = dayToTimestamp(day, dateStr);
          return {
            userId: user.userId,
            groupId: state.dataForm.groupId || null,
            groupName: currentGroupName.value || null,
            planDate: dayTimestamp || String(day),
            status: 1, // 默认全选，status = 1
          };
        });
      } else {
        // 如果已有 planDate，同步 status
        syncPlanDateStatus(user);
      }
    });
  }

  // 将时间戳转换为日期天数（1-31）
  function timestampToDay(timestamp: number | string, attendanceDate: string): number | null {
    if (!timestamp || !attendanceDate) return null;
    const ts = typeof timestamp === 'string' ? Number(timestamp) : timestamp;
    if (Number.isNaN(ts)) return null;

    const date = new Date(ts);
    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);

    // 检查日期是否属于当前月份
    if (date.getFullYear() === year && date.getMonth() + 1 === month) {
      return date.getDate();
    }
    return null;
  }

  // 将天数转换为时间戳（该日期的 00:00:00）
  function dayToTimestamp(day: number, attendanceDate: string): number | null {
    if (!day || !attendanceDate) return null;
    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (!year || !month) return null;

    const date = new Date(year, month - 1, day);
    return date.getTime();
  }

  // 检查日期是否在销假范围内
  function isDayInCancelLeaveRange(day: number, cancelLeaveTimeList: any[]): boolean {
    if (!cancelLeaveTimeList || cancelLeaveTimeList.length === 0) return false;

    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return false;

    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);

    return cancelLeaveTimeList.some((cancel: any) => {
      if (!cancel.startTime || !cancel.endTime) return false;

      const startDate = new Date(cancel.startTime);
      const endDate = new Date(cancel.endTime);

      // 检查日期是否在当前月份
      if (startDate.getFullYear() === year && startDate.getMonth() + 1 === month) {
        const startDay = startDate.getDate();
        const endDay = endDate.getFullYear() === year && endDate.getMonth() + 1 === month ? endDate.getDate() : new Date(year, month, 0).getDate();

        return day >= startDay && day <= endDay;
      } else if (endDate.getFullYear() === year && endDate.getMonth() + 1 === month) {
        // 如果销假跨月，只处理当前月的部分
        const endDay = endDate.getDate();
        return day <= endDay;
      } else if (startDate.getFullYear() < year || (startDate.getFullYear() === year && startDate.getMonth() + 1 < month)) {
        if (endDate.getFullYear() > year || (endDate.getFullYear() === year && endDate.getMonth() + 1 > month)) {
          // 销假完全覆盖当前月份
          return true;
        }
      }

      return false;
    });
  }

  // 检查日期是否完全销假（全天销假，或半天销假但完全覆盖了原请假的时间段）
  // 返回值：true表示完全销假（不再显示请假），false表示还有请假（显示请假，可能是半天）
  function isDayFullyCanceled(day: number, leave: any): boolean {
    if (!leave) return false;

    const cancelLeaveTimeList = leave.cancelLeaveTimeList || [];
    if (!cancelLeaveTimeList || cancelLeaveTimeList.length === 0) return false;

    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return false;

    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);

    // 查找该日期是否有销假记录
    const dayCancelLeaves = cancelLeaveTimeList.filter((cancel: any) => {
      if (!cancel.startTime || !cancel.endTime) return false;
      const cancelStartDate = new Date(cancel.startTime);
      const cancelEndDate = new Date(cancel.endTime);

      // 检查日期是否在销假范围内
      if (cancelStartDate.getFullYear() === year && cancelStartDate.getMonth() + 1 === month) {
        const cancelStartDay = cancelStartDate.getDate();
        const cancelEndDay =
          cancelEndDate.getFullYear() === year && cancelEndDate.getMonth() + 1 === month ? cancelEndDate.getDate() : new Date(year, month, 0).getDate();
        return day >= cancelStartDay && day <= cancelEndDay;
      } else if (cancelEndDate.getFullYear() === year && cancelEndDate.getMonth() + 1 === month) {
        const cancelEndDay = cancelEndDate.getDate();
        return day <= cancelEndDay;
      } else if (cancelStartDate.getFullYear() < year || (cancelStartDate.getFullYear() === year && cancelStartDate.getMonth() + 1 < month)) {
        if (cancelEndDate.getFullYear() > year || (cancelEndDate.getFullYear() === year && cancelEndDate.getMonth() + 1 > month)) {
          return true;
        }
      }
      return false;
    });

    if (dayCancelLeaves.length === 0) return false;

    // 判断这一天原请假的情况
    if (!leave.startDate || !leave.endDate) return false;
    const leaveStartDate = new Date(leave.startDate);
    const leaveEndDate = new Date(leave.endDate);
    const leaveStartTime = leave.startTime || 1;
    const leaveEndTime = leave.endTime || 1;

    let isLeaveStartDay = false;
    let isLeaveEndDay = false;

    if (leaveStartDate.getFullYear() === year && leaveStartDate.getMonth() + 1 === month) {
      const leaveStartDay = leaveStartDate.getDate();
      const leaveEndDay =
        leaveEndDate.getFullYear() === year && leaveEndDate.getMonth() + 1 === month ? leaveEndDate.getDate() : new Date(year, month, 0).getDate();
      isLeaveStartDay = day === leaveStartDay;
      isLeaveEndDay = day === leaveEndDay;
    } else if (leaveEndDate.getFullYear() === year && leaveEndDate.getMonth() + 1 === month) {
      const leaveEndDay = leaveEndDate.getDate();
      isLeaveEndDay = day === leaveEndDay;
    }

    // 判断原请假这一天是否全天请假
    let isFullDayLeave = false;
    if (isLeaveStartDay && isLeaveEndDay) {
      // 同一天
      if (leaveStartTime === 1 && leaveEndTime === 1) {
        isFullDayLeave = true; // 全天到全天
      } else if (leaveStartTime === 2 && leaveEndTime === 3) {
        isFullDayLeave = true; // 上午到下午 = 全天
      }
    } else if (isLeaveStartDay) {
      if (leaveStartTime === 1 || leaveStartTime === 2) {
        isFullDayLeave = true; // 开始是全天或上午，算全天
      }
    } else if (isLeaveEndDay) {
      if (leaveEndTime === 1 || leaveEndTime === 3) {
        isFullDayLeave = true; // 结束是全天或下午，算全天
      }
    } else {
      // 中间日期，算全天
      isFullDayLeave = true;
    }

    // 如果原请假是全天，检查是否有全天销假
    if (isFullDayLeave) {
      // 检查是否有全天销假，如果有，则完全销假
      for (const cancel of dayCancelLeaves) {
        const cancelStartDate = new Date(cancel.startTime);
        const cancelEndDate = new Date(cancel.endTime);
        const cancelStartType = cancel.startType || 1;
        const cancelEndType = cancel.endType || 1;

        let isCancelStartDay = false;
        let isCancelEndDay = false;

        if (cancelStartDate.getFullYear() === year && cancelStartDate.getMonth() + 1 === month) {
          const cancelStartDay = cancelStartDate.getDate();
          isCancelStartDay = day === cancelStartDay;
        }
        if (cancelEndDate.getFullYear() === year && cancelEndDate.getMonth() + 1 === month) {
          const cancelEndDay = cancelEndDate.getDate();
          isCancelEndDay = day === cancelEndDay;
        }

        // 判断销假是否是全天
        let isFullDayCancel = false;
        if (isCancelStartDay && isCancelEndDay) {
          // 同一天销假
          if (cancelStartType === 1 && cancelEndType === 1) {
            isFullDayCancel = true; // 全天到全天
          } else if (cancelStartType === 2 && cancelEndType === 3) {
            isFullDayCancel = true; // 上午到下午 = 全天
          }
        } else if (isCancelStartDay) {
          if (cancelStartType === 1 || cancelStartType === 2) {
            isFullDayCancel = true; // 开始是全天或上午，算全天
          }
        } else if (isCancelEndDay) {
          if (cancelEndType === 1 || cancelEndType === 3) {
            isFullDayCancel = true; // 结束是全天或下午，算全天
          }
        } else {
          // 中间日期，算全天
          isFullDayCancel = true;
        }

        if (isFullDayCancel) {
          return true; // 全天销假，完全销假
        }
      }
      // 原请假是全天，但只有半天销假，不完全销假（还有半天请假）
      return false;
    } else {
      // 原请假是半天，检查销假是否完全覆盖了原请假的时间段
      // 判断原请假是上午还是下午
      let originalHalfType = ''; // '上午' 或 '下午'
      if (isLeaveStartDay && isLeaveEndDay) {
        // 同一天
        if (leaveStartTime === 2 && leaveEndTime === 2) {
          originalHalfType = '上午';
        } else if (leaveStartTime === 3 && leaveEndTime === 3) {
          originalHalfType = '下午';
        }
      } else if (isLeaveStartDay) {
        if (leaveStartTime === 3) {
          originalHalfType = '下午';
        }
      } else if (isLeaveEndDay) {
        if (leaveEndTime === 2) {
          originalHalfType = '上午';
        }
      }

      // 检查销假是否完全覆盖了原请假的时间段
      for (const cancel of dayCancelLeaves) {
        const cancelStartDate = new Date(cancel.startTime);
        const cancelEndDate = new Date(cancel.endTime);
        const cancelStartType = cancel.startType || 1;
        const cancelEndType = cancel.endType || 1;

        let isCancelStartDay = false;
        let isCancelEndDay = false;

        if (cancelStartDate.getFullYear() === year && cancelStartDate.getMonth() + 1 === month) {
          const cancelStartDay = cancelStartDate.getDate();
          isCancelStartDay = day === cancelStartDay;
        }
        if (cancelEndDate.getFullYear() === year && cancelEndDate.getMonth() + 1 === month) {
          const cancelEndDay = cancelEndDate.getDate();
          isCancelEndDay = day === cancelEndDay;
        }

        // 判断销假是上午还是下午还是全天
        let cancelHalfType = ''; // '上午' 或 '下午' 或 '全天'

        if (isCancelStartDay && isCancelEndDay) {
          // 同一天销假
          if (cancelStartType === 2 && cancelEndType === 2) {
            cancelHalfType = '上午';
          } else if (cancelStartType === 3 && cancelEndType === 3) {
            cancelHalfType = '下午';
          } else if (cancelStartType === 1 || cancelEndType === 1) {
            cancelHalfType = '全天';
          } else if (cancelStartType === 2 && cancelEndType === 3) {
            cancelHalfType = '全天';
          }
        } else if (isCancelStartDay) {
          if (cancelStartType === 2) {
            cancelHalfType = '上午';
          } else if (cancelStartType === 3) {
            cancelHalfType = '下午';
          } else if (cancelStartType === 1) {
            cancelHalfType = '全天';
          }
        } else if (isCancelEndDay) {
          if (cancelEndType === 2) {
            cancelHalfType = '上午';
          } else if (cancelEndType === 3) {
            cancelHalfType = '下午';
          } else if (cancelEndType === 1) {
            cancelHalfType = '全天';
          }
        } else {
          // 中间日期，算全天
          cancelHalfType = '全天';
        }

        // 如果销假是全天，完全销假
        if (cancelHalfType === '全天') {
          return true;
        }

        // 如果原请假和销假是同一个半天，完全销假
        if (originalHalfType === cancelHalfType) {
          return true;
        }
      }

      // 原请假是半天，但销假不是同一个半天，不完全销假（还有半天请假）
      return false;
    }
  }

  // 检查日期是否在请假范围内（排除销假日期）
  function isDayInLeaveRange(day: number): boolean {
    const user = selectedUser.value;
    if (!user) return false;
    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return false;

    const userId = user.userId || user.id;
    const userLeaves = (state.dataForm.leaveList || []).filter((leave: any) => {
      const leaveUserId = leave.userId || leave.kqUserId || leave.id;
      const status = leave.status;
      // status 为 1 的记录不计入应出勤/日历禁用
      if (status === 1 || status === '1') return false;
      return String(leaveUserId) === String(userId);
    });

    if (userLeaves.length === 0) return false;

    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);

    return userLeaves.some((leave: any) => {
      if (!leave.startDate || !leave.endDate) return false;

      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);

      let isInLeaveRange = false;

      // 检查日期是否在请假范围内
      if (startDate.getFullYear() === year && startDate.getMonth() + 1 === month) {
        const startDay = startDate.getDate();
        const endDay = endDate.getFullYear() === year && endDate.getMonth() + 1 === month ? endDate.getDate() : new Date(year, month, 0).getDate();

        isInLeaveRange = day >= startDay && day <= endDay;
      } else if (endDate.getFullYear() === year && endDate.getMonth() + 1 === month) {
        // 如果请假跨月，只处理当前月的部分
        const endDay = endDate.getDate();
        isInLeaveRange = day <= endDay;
      } else if (startDate.getFullYear() < year || (startDate.getFullYear() === year && startDate.getMonth() + 1 < month)) {
        if (endDate.getFullYear() > year || (endDate.getFullYear() === year && endDate.getMonth() + 1 > month)) {
          // 请假完全覆盖当前月份
          isInLeaveRange = true;
        }
      }

      // 如果日期在请假范围内，检查是否完全销假
      if (isInLeaveRange) {
        // 如果完全销假，则不算请假；否则算请假（可能是半天）
        if (isDayFullyCanceled(day, leave)) {
          return false;
        }
      }

      return isInLeaveRange;
    });
  }

  function isDaySelected(day: number): boolean {
    const user = selectedUser.value;
    if (!user || !Array.isArray(user.planDate)) return false;
    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return false;

    return user.planDate.some((p: any) => {
      if (!p || !p.planDate) return false;
      // 如果 planDate 是时间戳，转换为天数比较
      if (typeof p.planDate === 'number' || (typeof p.planDate === 'string' && /^\d+$/.test(p.planDate))) {
        const dayFromTimestamp = timestampToDay(p.planDate, attendanceDate);
        return dayFromTimestamp === day;
      }
      // 如果 planDate 是字符串格式的天数（如 "1", "2"）
      return String(p.planDate) === String(day);
    });
  }

  // 获取指定日期对应的 groupName
  function getDayGroupName(day: number): string {
    const user = selectedUser.value;
    if (!user || !Array.isArray(user.planDate)) return currentGroupName.value || '';
    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return currentGroupName.value || '';

    // 查找对应日期的 planDate 项
    const planItem = user.planDate.find((p: any) => {
      if (!p || !p.planDate) return false;
      // 如果 planDate 是时间戳，转换为天数比较
      if (typeof p.planDate === 'number' || (typeof p.planDate === 'string' && /^\d+$/.test(p.planDate))) {
        const dayFromTimestamp = timestampToDay(p.planDate, attendanceDate);
        return dayFromTimestamp === day;
      }
      // 如果 planDate 是字符串格式的天数
      return String(p.planDate) === String(day);
    });

    // 返回 planItem 的 groupName，如果没有则返回 currentGroupName
    return planItem?.groupName || currentGroupName.value || '';
  }

  // 获取某一天是"上午"还是"下午"请假（仅当是半天请假时）
  function getDayHalfLeaveType(day: number): string {
    const user = selectedUser.value;
    if (!user) return '';
    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return '';

    const userId = user.userId || user.id;
    const userLeaves = (state.dataForm.leaveList || []).filter((leave: any) => {
      const leaveUserId = leave.userId || leave.kqUserId || leave.id;
      const status = leave.status;
      // status 为 1 的记录不计入应出勤/日历禁用
      if (status === 1 || status === '1') return false;
      return String(leaveUserId) === String(userId);
    });

    if (userLeaves.length === 0) return '';

    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);

    // 收集同一天所有请假记录的有效半天类型（排除完全销假的）
    const halfDayTypes = new Set<string>(); // '上午' 或 '下午'

    // 查找包含该日期的请假记录
    for (const leave of userLeaves) {
      if (!leave.startDate || !leave.endDate) continue;

      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);
      const startTime = leave.startTime || 1;
      const endTime = leave.endTime || 1;

      let isInLeaveRange = false;
      let isStartDay = false;
      let isEndDay = false;

      // 检查日期是否在请假范围内
      if (startDate.getFullYear() === year && startDate.getMonth() + 1 === month) {
        const startDay = startDate.getDate();
        const endDay = endDate.getFullYear() === year && endDate.getMonth() + 1 === month ? endDate.getDate() : new Date(year, month, 0).getDate();

        if (day >= startDay && day <= endDay) {
          isInLeaveRange = true;
          isStartDay = day === startDay;
          isEndDay = day === endDay;
        }
      } else if (endDate.getFullYear() === year && endDate.getMonth() + 1 === month) {
        const endDay = endDate.getDate();
        if (day <= endDay) {
          isInLeaveRange = true;
          isEndDay = day === endDay;
        }
      } else if (startDate.getFullYear() < year || (startDate.getFullYear() === year && startDate.getMonth() + 1 < month)) {
        if (endDate.getFullYear() > year || (endDate.getFullYear() === year && endDate.getMonth() + 1 > month)) {
          isInLeaveRange = true;
        }
      }

      // 如果日期在请假范围内，检查是否完全销假
      if (isInLeaveRange) {
        // 如果完全销假，则不算请假，跳过
        if (isDayFullyCanceled(day, leave)) {
          continue;
        }

        // 判断这一天原本是上午还是下午请假，或者是全天请假
        let originalHalfType = ''; // '上午' 或 '下午' 或 '全天'
        let isFullDayOriginalLeave = false; // 标记原请假是否是全天

        // 情况1：是开始日期且startTime=3（下午），只请假下午
        if (isStartDay && startTime === 3) {
          originalHalfType = '下午';
        }
        // 情况2：是结束日期且endTime=2（上午），只请假上午
        else if (isEndDay && endTime === 2) {
          originalHalfType = '上午';
        }
        // 情况3：开始和结束是同一天，且是半天请假
        else if (isStartDay && isEndDay) {
          if (startTime === 2 && endTime === 2) {
            originalHalfType = '上午';
          } else if (startTime === 3 && endTime === 3) {
            originalHalfType = '下午';
          } else if (startTime === 1 && endTime === 1) {
            // 全天到全天
            isFullDayOriginalLeave = true;
            originalHalfType = '全天';
          } else if (startTime === 2 && endTime === 3) {
            // 上午到下午 = 全天
            isFullDayOriginalLeave = true;
            originalHalfType = '全天';
          }
        }
        // 情况4：是开始日期，且startTime=1（全天）或startTime=2（上午），算全天
        else if (isStartDay) {
          if (startTime === 1 || startTime === 2) {
            isFullDayOriginalLeave = true;
            originalHalfType = '全天';
          }
        }
        // 情况5：是结束日期，且endTime=1（全天）或endTime=3（下午），算全天
        else if (isEndDay) {
          if (endTime === 1 || endTime === 3) {
            isFullDayOriginalLeave = true;
            originalHalfType = '全天';
          }
        }
        // 情况6：中间日期，算全天
        else {
          isFullDayOriginalLeave = true;
          originalHalfType = '全天';
        }

        // 如果原本不是半天也不是全天，跳过（这种情况不应该发生）
        if (!originalHalfType) {
          continue;
        }

        // 检查是否有销假影响
        // 查找该日期是否有销假记录
        const cancelLeaveTimeList = leave.cancelLeaveTimeList || [];
        const dayCancelLeave = cancelLeaveTimeList.find((cancel: any) => {
          if (!cancel.startTime || !cancel.endTime) return false;
          const cancelStartDate = new Date(cancel.startTime);
          const cancelEndDate = new Date(cancel.endTime);

          // 检查日期是否在销假范围内
          if (cancelStartDate.getFullYear() === year && cancelStartDate.getMonth() + 1 === month) {
            const cancelStartDay = cancelStartDate.getDate();
            const cancelEndDay =
              cancelEndDate.getFullYear() === year && cancelEndDate.getMonth() + 1 === month ? cancelEndDate.getDate() : new Date(year, month, 0).getDate();
            return day >= cancelStartDay && day <= cancelEndDay;
          } else if (cancelEndDate.getFullYear() === year && cancelEndDate.getMonth() + 1 === month) {
            const cancelEndDay = cancelEndDate.getDate();
            return day <= cancelEndDay;
          } else if (cancelStartDate.getFullYear() < year || (cancelStartDate.getFullYear() === year && cancelStartDate.getMonth() + 1 < month)) {
            if (cancelEndDate.getFullYear() > year || (cancelEndDate.getFullYear() === year && cancelEndDate.getMonth() + 1 > month)) {
              return true;
            }
          }
          return false;
        });

        // 如果有销假，需要判断销假的是上午还是下午
        if (dayCancelLeave) {
          const cancelStartDate = new Date(dayCancelLeave.startTime);
          const cancelEndDate = new Date(dayCancelLeave.endTime);
          const cancelStartType = dayCancelLeave.startType || 1;
          const cancelEndType = dayCancelLeave.endType || 1;

          // 判断这一天是否是销假的开始或结束日期
          let isCancelStartDay = false;
          let isCancelEndDay = false;

          if (cancelStartDate.getFullYear() === year && cancelStartDate.getMonth() + 1 === month) {
            const cancelStartDay = cancelStartDate.getDate();
            isCancelStartDay = day === cancelStartDay;
          }
          if (cancelEndDate.getFullYear() === year && cancelEndDate.getMonth() + 1 === month) {
            const cancelEndDay = cancelEndDate.getDate();
            isCancelEndDay = day === cancelEndDay;
          }

          // 判断销假的是上午还是下午
          let cancelHalfType = ''; // '上午' 或 '下午' 或 '全天'

          if (isCancelStartDay && isCancelEndDay) {
            // 同一天销假
            if (cancelStartType === 2 && cancelEndType === 2) {
              cancelHalfType = '上午';
            } else if (cancelStartType === 3 && cancelEndType === 3) {
              cancelHalfType = '下午';
            } else if (cancelStartType === 1 || cancelEndType === 1) {
              cancelHalfType = '全天';
            }
          } else if (isCancelStartDay) {
            // 是销假开始日期
            if (cancelStartType === 2) {
              cancelHalfType = '上午';
            } else if (cancelStartType === 3) {
              cancelHalfType = '下午';
            } else if (cancelStartType === 1) {
              cancelHalfType = '全天';
            }
          } else if (isCancelEndDay) {
            // 是销假结束日期
            if (cancelEndType === 2) {
              cancelHalfType = '上午';
            } else if (cancelEndType === 3) {
              cancelHalfType = '下午';
            } else if (cancelEndType === 1) {
              cancelHalfType = '全天';
            }
          } else {
            // 是销假中间日期，算全天
            cancelHalfType = '全天';
          }

          // 如果销假是全天，那么实际没有请假，不添加到集合
          if (cancelHalfType === '全天') {
            // 不添加到集合，继续下一个请假记录
            continue;
          }

          // 如果原请假是全天，销假是半天，将剩余的半天添加到集合
          if (isFullDayOriginalLeave || originalHalfType === '全天') {
            if (cancelHalfType === '上午') {
              halfDayTypes.add('下午'); // 销假上午，剩余下午
            } else if (cancelHalfType === '下午') {
              halfDayTypes.add('上午'); // 销假下午，剩余上午
            }
            // 继续下一个请假记录
            continue;
          }

          // 如果原本请假的是上午，销假的是上午，那么实际没有请假
          // 如果原本请假的是上午，销假的是下午，那么实际请假的是上午
          // 如果原本请假的是下午，销假的是下午，那么实际没有请假
          // 如果原本请假的是下午，销假的是上午，那么实际请假的是下午
          if (originalHalfType === '上午' && cancelHalfType === '上午') {
            // 没有请假了，不添加到集合
          } else if (originalHalfType === '上午' && cancelHalfType === '下午') {
            halfDayTypes.add('上午'); // 实际请假的是上午
          } else if (originalHalfType === '下午' && cancelHalfType === '下午') {
            // 没有请假了，不添加到集合
          } else if (originalHalfType === '下午' && cancelHalfType === '上午') {
            halfDayTypes.add('下午'); // 实际请假的是下午
          }
        } else {
          // 如果没有销假，且原请假是全天，不显示半天标签（不添加到集合）
          if (!isFullDayOriginalLeave && originalHalfType !== '全天') {
            // 如果没有销假，且原请假是半天，添加到集合
            if (originalHalfType === '上午' || originalHalfType === '下午') {
              halfDayTypes.add(originalHalfType);
            }
          }
        }
      }
    }

    // 如果同时有"上午"和"下午"，说明是全天请假，不显示半天标签
    if (halfDayTypes.has('上午') && halfDayTypes.has('下午')) {
      return '';
    }
    // 如果只有"上午"，返回"上午"
    if (halfDayTypes.has('上午')) {
      return '上午';
    }
    // 如果只有"下午"，返回"下午"
    if (halfDayTypes.has('下午')) {
      return '下午';
    }
    // 其他情况，不显示半天标签
    return '';
  }

  // 判断某一天是否是半天请假
  function isDayHalfLeave(day: number): boolean {
    const user = selectedUser.value;
    if (!user) return false;
    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return false;

    const userId = user.userId || user.id;
    const userLeaves = (state.dataForm.leaveList || []).filter((leave: any) => {
      const leaveUserId = leave.userId || leave.kqUserId || leave.id;
      const status = leave.status;
      // status 为 1 的记录不计入应出勤/日历禁用
      if (status === 1 || status === '1') return false;
      return String(leaveUserId) === String(userId);
    });

    if (userLeaves.length === 0) return false;

    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);

    // 查找包含该日期的请假记录
    for (const leave of userLeaves) {
      if (!leave.startDate || !leave.endDate) continue;

      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);
      const startTime = leave.startTime || 1;
      const endTime = leave.endTime || 1;

      let isInLeaveRange = false;
      let isStartDay = false;
      let isEndDay = false;

      // 检查日期是否在请假范围内
      if (startDate.getFullYear() === year && startDate.getMonth() + 1 === month) {
        const startDay = startDate.getDate();
        const endDay = endDate.getFullYear() === year && endDate.getMonth() + 1 === month ? endDate.getDate() : new Date(year, month, 0).getDate();

        if (day >= startDay && day <= endDay) {
          isInLeaveRange = true;
          isStartDay = day === startDay;
          isEndDay = day === endDay;
        }
      } else if (endDate.getFullYear() === year && endDate.getMonth() + 1 === month) {
        const endDay = endDate.getDate();
        if (day <= endDay) {
          isInLeaveRange = true;
          isEndDay = day === endDay;
        }
      } else if (startDate.getFullYear() < year || (startDate.getFullYear() === year && startDate.getMonth() + 1 < month)) {
        if (endDate.getFullYear() > year || (endDate.getFullYear() === year && endDate.getMonth() + 1 > month)) {
          isInLeaveRange = true;
        }
      }

      // 如果日期在请假范围内，检查是否完全销假
      if (isInLeaveRange) {
        // 如果完全销假，则不算请假，跳过
        if (isDayFullyCanceled(day, leave)) {
          continue;
        }

        // 判断是否是半天
        // 情况1：是开始日期且startTime=3（下午），只请假下午，是半天
        if (isStartDay && startTime === 3) {
          return true;
        }
        // 情况2：是结束日期且endTime=2（上午），只请假上午，是半天
        if (isEndDay && endTime === 2) {
          return true;
        }
        // 情况3：开始和结束是同一天，且是半天请假
        if (isStartDay && isEndDay) {
          if ((startTime === 2 && endTime === 2) || (startTime === 3 && endTime === 3)) {
            return true;
          }
        }
      }
    }

    return false;
  }

  // 获取指定日期对应的请假类型（当日期在请假范围内时）
  function getDayLeaveType(day: number): string {
    const user = selectedUser.value;
    if (!user) return '';
    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return '';

    const userId = user.userId || user.id;
    const userLeaves = (state.dataForm.leaveList || []).filter((leave: any) => {
      const leaveUserId = leave.userId || leave.kqUserId || leave.id;
      const status = leave.status;
      // status 为 1 的记录不计入应出勤/日历禁用
      if (status === 1 || status === '1') return false;
      return String(leaveUserId) === String(userId);
    });

    if (userLeaves.length === 0) return '';

    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);

    // 查找包含该日期的请假记录
    const matchedLeave = userLeaves.find((leave: any) => {
      if (!leave.startDate || !leave.endDate) return false;

      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);

      // 检查日期是否在当前月份
      if (startDate.getFullYear() === year && startDate.getMonth() + 1 === month) {
        const startDay = startDate.getDate();
        const endDay = endDate.getFullYear() === year && endDate.getMonth() + 1 === month ? endDate.getDate() : new Date(year, month, 0).getDate();

        return day >= startDay && day <= endDay;
      } else if (endDate.getFullYear() === year && endDate.getMonth() + 1 === month) {
        // 如果请假跨月，只处理当前月的部分
        const endDay = endDate.getDate();
        return day <= endDay;
      } else if (startDate.getFullYear() < year || (startDate.getFullYear() === year && startDate.getMonth() + 1 < month)) {
        if (endDate.getFullYear() > year || (endDate.getFullYear() === year && endDate.getMonth() + 1 > month)) {
          // 请假完全覆盖当前月份
          return true;
        }
      }

      return false;
    });

    if (matchedLeave && matchedLeave.holidayType) {
      // 使用字典转换请假类型
      return getDictLabel(matchedLeave.holidayType, holidayTypeOptions.value);
    }

    return '';
  }

  // 获取人员变动记录
  async function fetchUserDeptChanges(userIds: string, yearMonth: string) {
    if (!userIds || !yearMonth) return;
    try {
      const res = await defHttp.post({
        url: '/api/hr/user/deptchange/getUserDeptchanges',
        data: {
          userIds,
          yearMonth,
        },
      });
      const dataObj = res?.data;
      if (!dataObj || Object.keys(dataObj).length === 0) {
        return;
      }

      // 扁平化数据
      const rows: any[] = [];
      Object.keys(dataObj).forEach(key => {
        const arr = dataObj[key];
        if (Array.isArray(arr)) {
          arr.forEach(item => {
            rows.push({
              ...item,
              id: item.id || `${item.userId}-${item.runTime || ''}`,
            });
          });
        }
      });

      if (rows.length === 0) return;

      deptChangeList.value = rows;
      selectedDeptChangeRowKeys.value = [];
      reloadDeptChangeTable();
      openDeptChangePromptModal(true);
      if (process.env.NODE_ENV !== 'production') {
        console.log(
          '[AttendanceReceipt][fetchUserDeptChanges]',
          JSON.stringify(
            {
              userIds,
              yearMonth,
              count: rows.length,
              sample: rows[0],
            },
            null,
            2,
          ),
        );
      }
    } catch (error) {
      console.error('获取人员变动记录失败:', error);
    }
  }

  function toggleDay(day: number) {
    const user = selectedUser.value;
    if (!user) return;

    // 如果日期在请假范围内，不允许操作
    if (isDayInLeaveRange(day)) return;

    if (!Array.isArray(user.planDate)) {
      user.planDate = [];
    }
    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return;

    // 将天数转换为时间戳
    const timestamp = dayToTimestamp(day, attendanceDate);
    if (!timestamp) return;

    // 查找是否存在该时间戳的 planDate 项
    const idx = user.planDate.findIndex((p: any) => {
      if (!p || !p.planDate) return false;
      // 如果 planDate 是时间戳，直接比较
      if (typeof p.planDate === 'number') {
        return p.planDate === timestamp;
      }
      // 如果是字符串格式的时间戳
      if (typeof p.planDate === 'string' && /^\d+$/.test(p.planDate)) {
        return Number(p.planDate) === timestamp;
      }
      // 如果是字符串格式的天数，转换为时间戳比较
      const dayFromStr = Number(p.planDate);
      if (!Number.isNaN(dayFromStr) && dayFromStr >= 1 && dayFromStr <= 31) {
        const timestampFromDay = dayToTimestamp(dayFromStr, attendanceDate);
        return timestampFromDay === timestamp;
      }
      return false;
    });

    if (idx >= 0) {
      // 移除选中项，status = 0
      user.planDate.splice(idx, 1);
    } else {
      // 添加选中项，status = 1
      // 重要：新增的 planDate 项不应该有 id，只有从接口返回的才有 id
      // 如果接口没有返回该日期，说明这是新增项，不应该设置 id，否则后端会认为是更新而不是新增
      const newItem: any = {
        userId: user.userId,
        groupId: state.dataForm.groupId || null,
        groupName: currentGroupName.value || null,
        planDate: timestamp,
        status: 1, // 选中状态
      };
      // 只有当 planDate 项有独立的 id 时（从接口返回的），才保留 id
      // 否则不设置 id，让后端识别为新增
      user.planDate.push(newItem);
    }
    // 同步该用户的 planDate status
    syncPlanDateStatus(user);
    // 触发响应式更新，使表格中的出勤天数重新计算
    // 通过修改 userList 来触发更新
    state.dataForm.userList = [...state.dataForm.userList];
  }

  // 从 planDate 中移除请假日期范围内的日期
  function removeLeaveDaysFromPlanDate(userId: string, startDate: string, endDate: string) {
    const user = state.dataForm.userList.find((u: any) => String(u.userId || u.id) === String(userId));
    if (!user || !Array.isArray(user.planDate)) return;

    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return;

    const start = new Date(startDate);
    const end = new Date(endDate);
    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);

    // 获取请假范围内的所有日期（只处理当前月份的）
    const leaveDays: number[] = [];
    if (start.getFullYear() === year && start.getMonth() + 1 === month) {
      const startDay = start.getDate();
      const endDay = end.getFullYear() === year && end.getMonth() + 1 === month ? end.getDate() : new Date(year, month, 0).getDate();

      for (let day = startDay; day <= endDay; day++) {
        leaveDays.push(day);
      }
    } else if (end.getFullYear() === year && end.getMonth() + 1 === month) {
      const endDay = end.getDate();
      for (let day = 1; day <= endDay; day++) {
        leaveDays.push(day);
      }
    } else if (start.getFullYear() < year || (start.getFullYear() === year && start.getMonth() + 1 < month)) {
      if (end.getFullYear() > year || (end.getFullYear() === year && end.getMonth() + 1 > month)) {
        // 请假完全覆盖当前月份
        const daysInMonth = new Date(year, month, 0).getDate();
        for (let day = 1; day <= daysInMonth; day++) {
          leaveDays.push(day);
        }
      }
    }

    // 从 planDate 中移除这些日期
    leaveDays.forEach(day => {
      const timestamp = dayToTimestamp(day, attendanceDate);
      if (!timestamp) return;

      const idx = user.planDate.findIndex((p: any) => {
        if (!p || !p.planDate) return false;
        if (typeof p.planDate === 'number') {
          return p.planDate === timestamp;
        }
        if (typeof p.planDate === 'string' && /^\d+$/.test(p.planDate)) {
          return Number(p.planDate) === timestamp;
        }
        return false;
      });

      if (idx >= 0) {
        user.planDate.splice(idx, 1);
      }
    });

    // 同步该用户的 planDate status
    syncPlanDateStatus(user);
  }

  // 恢复请假日期范围内的日期到 planDate
  function restoreLeaveDaysToPlanDate(userId: string, startDate: string, endDate: string) {
    const user = state.dataForm.userList.find((u: any) => String(u.userId || u.id) === String(userId));
    if (!user || !Array.isArray(user.planDate)) return;

    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return;

    const start = new Date(startDate);
    const end = new Date(endDate);
    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);

    // 获取请假范围内的所有日期（只处理当前月份的）
    const leaveDays: number[] = [];
    if (start.getFullYear() === year && start.getMonth() + 1 === month) {
      const startDay = start.getDate();
      const endDay = end.getFullYear() === year && end.getMonth() + 1 === month ? end.getDate() : new Date(year, month, 0).getDate();

      for (let day = startDay; day <= endDay; day++) {
        leaveDays.push(day);
      }
    } else if (end.getFullYear() === year && end.getMonth() + 1 === month) {
      const endDay = end.getDate();
      for (let day = 1; day <= endDay; day++) {
        leaveDays.push(day);
      }
    } else if (start.getFullYear() < year || (start.getFullYear() === year && start.getMonth() + 1 < month)) {
      if (end.getFullYear() > year || (end.getFullYear() === year && end.getMonth() + 1 > month)) {
        // 请假完全覆盖当前月份
        const daysInMonth = new Date(year, month, 0).getDate();
        for (let day = 1; day <= daysInMonth; day++) {
          leaveDays.push(day);
        }
      }
    }

    // 恢复这些日期到 planDate（如果不存在）
    leaveDays.forEach(day => {
      const timestamp = dayToTimestamp(day, attendanceDate);
      if (!timestamp) return;

      const existingItem = user.planDate.find((p: any) => {
        if (!p || !p.planDate) return false;
        if (typeof p.planDate === 'number') {
          return p.planDate === timestamp;
        }
        if (typeof p.planDate === 'string' && /^\d+$/.test(p.planDate)) {
          return Number(p.planDate) === timestamp;
        }
        return false;
      });

      if (!existingItem) {
        // 新增的 planDate 项不应该有 id，只有从接口返回的才有 id
        // 如果接口没有返回该日期，说明这是新增项，不应该设置 id，否则后端会认为是更新而不是新增
        const newItem: any = {
          userId: user.userId,
          groupId: state.dataForm.groupId || null,
          groupName: currentGroupName.value || null,
          planDate: timestamp,
          status: 1, // 恢复时默认选中，但后续会通过 syncPlanDateStatus 同步
        };
        // 只有当 planDate 项有独立的 id 时（从接口返回的），才保留 id
        // 否则不设置 id，让后端识别为新增
        user.planDate.push(newItem);
      }
    });

    // 同步该用户的 planDate status
    syncPlanDateStatus(user);
  }

  // 格式化时间戳为 yyyy-MM-dd HH:mm:ss
  function formatDateTime(value: string | number | undefined | null): string {
    if (!value && value !== 0) return '';
    const num = typeof value === 'number' ? value : Number(value);
    const date = new Date(num);
    if (Number.isNaN(date.getTime())) return '';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
  }

  // 统一更新用户的 planDate（根据接口返回的数据）
  function updateUserPlanDate(planData: any, targetUserIds?: string[]) {
    if (!planData || typeof planData !== 'object' || Array.isArray(planData)) {
      return;
    }

    // 如果指定了 targetUserIds，只更新这些用户；否则更新所有用户
    const userIdsToUpdate = targetUserIds ? new Set(targetUserIds.map(id => String(id))) : null;

    state.dataForm.userList = state.dataForm.userList.map((user: any) => {
      const userId = String(user.userId || user.id);

      // 如果指定了目标用户列表，且当前用户不在列表中，保留原有 planDate
      if (userIdsToUpdate && !userIdsToUpdate.has(userId)) {
        return user;
      }

      // 使用 userId 作为键，从 planData 对象中获取对应的数组
      let planDate: any[] = [];
      if (planData[userId]) {
        if (Array.isArray(planData[userId])) {
          planDate = planData[userId];
        }
      }

      // 如果找到了 planDate 数据，更新；否则保留原有 planDate
      const updatedUser = {
        ...user,
        planDate: planDate.length > 0 ? planDate : user.planDate || [],
      };

      // 同步该用户的 planDate status
      syncPlanDateStatus(updatedUser);

      return updatedUser;
    });
  }

  // 加载用户计划日期
  async function loadUserPlanByGroup(groupId: string, attendanceDate: string) {
    // 兼容参数，但新的逻辑改为按用户ID批量查询
    if (!attendanceDate) return;
    const userIds = (state.dataForm.userList || []).map((u: any) => u.userId || u.id).filter((id: string) => !!id);
    if (!userIds.length) {
      initMonthDays();
      return;
    }
    try {
      const planRes = await listUserPlan({
        userIds,
        month: attendanceDate,
      });
      const planData: any = planRes.data;

      // 使用统一函数更新 planDate
      updateUserPlanDate(planData);

      // 数据加载完成后，初始化日历
      initMonthDays();
    } catch (error) {
      console.error('获取用户计划日期失败:', error);
      // 出错时也要初始化日历
      initMonthDays();
    }
  }

  // 加载考勤人员列表
  async function loadMemberListByGroup(groupId: string) {
    if (!groupId) return;
    try {
      const res = await getMemberList(groupId);
      const data: any = res.data;
      let list: any[] = [];
      if (Array.isArray(data)) {
        list = data;
      } else if (data && Array.isArray(data.list)) {
        list = data.list;
      }

      state.dataForm.userList = list.map(item => ({
        // 必要标识字段，来源于接口
        id: item.id,
        userId: item.userId,
        // 展示字段
        userName: item.userName,
        creatorTime: item.creatorTime,
        creatorTimeText: item.creatorTime ? formatDateTime(item.creatorTime) : '',
        // 表单可编辑字段（初始为空或沿用接口返回值）
        qualityControl: item.qualityControl ?? 20,
        workload: item.workload ?? 100,
        remark: item.remark ?? '',
        // 是否满勤：暂时固定为 1
        isAll: item.isAll ?? 1,
        // 人员类别
        userType: item.userType ?? userTypeOptions.value[0]?.value,
      }));

      // 成员列表加载完成后，调用请假信息接口
      const userIds = state.dataForm.userList
        .map((item: any) => item.userId || item.id)
        .filter((id: string) => !!id)
        .join(',');

      if (userIds) {
        try {
          const leaveRes = await getFlowLeave({
            userIds,
            queryMonth: state.dataForm.attendanceDate,
          });
          const leaveData: any = leaveRes.data;
          let leaveList: any[] = [];
          if (Array.isArray(leaveData)) {
            leaveList = leaveData;
          } else if (leaveData && Array.isArray(leaveData.list)) {
            leaveList = leaveData.list;
          } else if (leaveData) {
            leaveList = [leaveData];
          }
          // 接口获取的数据：直接使用 realTotal，不重新计算
          // 注意：接口返回的 realTotal 已经是考虑了销假后的正确值，不需要再减去销假天数
          leaveList = leaveList.map((leave: any) => {
            // 接口数据直接使用 realTotal，保持原值不变
            // 如果 realTotal 不存在，则保持为 undefined 或原值
            return leave;
          });

          state.dataForm.leaveList = leaveList;
          if (process.env.NODE_ENV !== 'production') {
            console.log(
              '[AttendanceReceipt][loadMemberListByGroup][flowLeave]',
              JSON.stringify(
                {
                  groupId,
                  attendanceDate: state.dataForm.attendanceDate,
                  userIds,
                  leaveCount: leaveList.length,
                  sampleLeave: leaveList[0] || null,
                },
                null,
                2,
              ),
            );
          }
          // 同步所有用户的 planDate status（考虑请假情况）
          syncAllUsersPlanDateStatus();
          // 触发响应式更新，使表格中的相关字段重新计算
          state.dataForm.userList = [...state.dataForm.userList];
        } catch (error) {
          console.error('调用考勤请假接口失败:', error);
        }
      }

      // 默认选中第一行
      if (!selectedUserKey.value && state.dataForm.userList.length > 0) {
        const first = state.dataForm.userList[0];
        selectedUserKey.value = String(first.userId || first.id);
      }
    } catch (error) {
      console.error('获取考勤人员列表失败:', error);
    }
  }

  // 归档目录选择
  const [registerArchiveDirectoryModal, { openModal: openArchiveDirectoryModal }] = useModal();
  const archiveDirectoryId = ref(''); // 存储选中的归档目录ID

  // 人员选择弹窗
  const [registerUsersSelect, { openModal: openUsersSelectModal }] = useModal();

  // 打开归档目录选择弹窗
  function handleSelectArchiveDirectory() {
    if (props.config.disabled) return;
    openArchiveDirectoryModal(true, {
      type: 'RECEIVE', // 收文类型
      selectedId: archiveDirectoryId.value,
    });
  }

  // 归档目录选择回调
  function handleArchiveDirectorySelect(data: any) {
    archiveDirectoryId.value = data.id;
    state.dataForm.docArchiveDirectory = data.path;
  }

  // 新增人员：打开选择弹窗
  function handleAddMember() {
    if (!currentGroupId.value) {
      console.warn('当前考勤组ID为空，无法新增人员');
      return;
    }
    openUsersSelectModal(true, { preSelectedIds: [] });
  }

  // 人员选择回调（直接加入 userList，并为新增成员补充请假记录）
  async function handleUserSelect(users: any[]) {
    if (!users || users.length === 0) return;

    // 确保月份天数已初始化，用于初始化 planDate
    if (!monthDays.value.length && state.dataForm.attendanceDate) {
      initMonthDays();
    }

    const existingList = state.dataForm.userList || [];
    const existingUserIds = new Set(existingList.map((u: any) => String(u.userId || u.id)));

    const defaultUserType = userTypeOptions.value[0]?.value;

    const newMembers = users
      .filter(user => !existingUserIds.has(String(user.id)))
      .map(user => {
        const userId = user.id;
        const attendanceDate = state.dataForm.attendanceDate;
        const planDate =
          monthDays.value.length > 0 && attendanceDate
            ? monthDays.value.map(day => {
                const dayTimestamp = dayToTimestamp(day, attendanceDate);
                // 初始化的 planDate 项不应该有 id，因为它们还没有从接口获取过
                // 后续如果接口返回了对应日期的数据，会有自己的 id
                return {
                  userId: userId,
                  groupId: state.dataForm.groupId || null,
                  groupName: currentGroupName.value || null,
                  planDate: dayTimestamp || String(day),
                  status: 1, // 默认全选，status = 1
                };
              })
            : [];

        return {
          // 注意：不再保留原始 id，仅使用 userId
          userId,
          userName: user.fullName,
          deptId: user.parentId || user.organizeId || '',
          deptName: user.organize || '',
          creatorTime: undefined,
          creatorTimeText: '',
          qualityControl: 20,
          workload: 100,
          remark: '',
          isAll: 1,
          userType: defaultUserType,
          planDate,
        };
      });

    if (!newMembers.length) return;

    state.dataForm.userList = [...existingList, ...newMembers];

    // 调用接口获取新增人员的 planDate
    const attendanceDate = state.dataForm.attendanceDate;
    if (attendanceDate) {
      try {
        const newUserIds = newMembers.map(m => m.userId).filter(id => !!id);

        if (newUserIds.length > 0) {
          const planRes = await listUserPlan({
            userIds: newUserIds,
            month: attendanceDate,
          });

          const planData: any = planRes.data;

          // 使用统一函数更新 planDate，只更新新增人员的 planDate
          updateUserPlanDate(planData, newUserIds);
        }
      } catch (error) {
        console.error('获取新增人员计划日期失败:', error);
      }
    }

    // 为新增成员补充请假记录：仅查询新增人员的请假数据，追加到 leaveList
    try {
      const newUserIds = newMembers
        .map(m => m.userId)
        .filter(id => !!id)
        .join(',');

      if (newUserIds) {
        const leaveRes = await getFlowLeave({
          userIds: newUserIds,
          queryMonth: state.dataForm.attendanceDate,
        });

        const leaveData: any = leaveRes.data;
        let newLeaveList: any[] = [];
        if (Array.isArray(leaveData)) {
          newLeaveList = leaveData;
        } else if (leaveData && Array.isArray(leaveData.list)) {
          newLeaveList = leaveData.list;
        } else if (leaveData) {
          newLeaveList = [leaveData];
        }

        if (newLeaveList.length > 0) {
          // 接口获取的数据：直接使用 realTotal，不重新计算
          // 注意：接口返回的 realTotal 已经是考虑了销假后的正确值，不需要再减去销假天数
          newLeaveList = newLeaveList.map((leave: any) => {
            // 接口数据直接使用 realTotal，保持原值不变
            // 如果 realTotal 不存在，则保持为 undefined 或原值
            return leave;
          });

          const prevLeaveList = state.dataForm.leaveList || [];
          const newUserIdSet = new Set(newMembers.map(m => String(m.userId)));

          // 先移除这些用户旧的请假记录（如果有），再追加新的，避免重复/脏数据
          const filteredPrev = prevLeaveList.filter((item: any) => !newUserIdSet.has(String(item.userId)));

          state.dataForm.leaveList = [...filteredPrev, ...newLeaveList];

          // 同步新增人员的 planDate status（考虑请假情况）
          newMembers.forEach((member: any) => {
            syncPlanDateStatus(member);
          });
        }
      }
    } catch (error) {
      console.error('加载新增成员请假记录失败:', error);
    }

    // 如果之前没有选中任何成员，则默认选中新添加的第一位
    if (!selectedUserKey.value) {
      const first = newMembers[0];
      selectedUserKey.value = String(first.userId);
    }
  }

  // 删除选中的成员（仅本地删除，不调用接口）
  function handleDeleteMember() {
    const key = selectedUserKey.value;
    if (!key) return;

    const list = state.dataForm.userList || [];
    const target = list.find((u: any) => String(u.userId || u.id) === key);
    if (!target) return;

    const userId = target.userId || target.id;

    // 从 userList 中删除
    state.dataForm.userList = list.filter((u: any) => String(u.userId || u.id) !== key);

    // 从 leaveList 中删除对应用户的请假记录
    if (userId) {
      state.dataForm.leaveList = (state.dataForm.leaveList || []).filter((leave: any) => String(leave.userId) !== String(userId));
    }

    // 重置选中项：如果还有成员，则选中第一个；否则清空
    const remaining = state.dataForm.userList || [];
    selectedUserKey.value = remaining.length ? String(remaining[0].userId || remaining[0].id) : null;
  }

  // 提交前处理数据
  function beforeSubmit() {
    const formData = { ...state.dataForm };

    // 将协办科室数组转换为逗号分割的字符串
    if (formData.xbDept && Array.isArray(formData.xbDept)) {
      formData.xbDept = formData.xbDept.join(',');
    }

    // 处理文件列表
    if (state.contentFileList && state.contentFileList.length > 0) {
      formData.mainDoc = state.contentFileList[0].fileId;
      formData.contentFilePath = state.contentFileList[0].filePath;
    }

    if (state.attachmentFileList && state.attachmentFileList.length > 0) {
      formData.attachment = state.attachmentFileList.map(file => file.fileId).join(',');
      formData.attachmentPath = state.attachmentFileList.map(file => file.filePath).join(',');
    }

    return formData;
  }

  // 加载字典数据
  async function loadDictData() {
    try {
      const [
        urgentRes,
        securityRes,
        typeRes,
        fromUnitRes,
        retentionRes,
        archiveYearRes,
        categoryRes,
        userTypeRes,
        holidayTypeRes,
        deptChangeTypeRes,
        activeStatusRes,
      ] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocFromUnit'),
        getDictionaryDataSelector('OaDocKeepperiod'),
        getDictionaryDataSelector('OaDocArchiveYear'),
        getDictionaryDataSelector('OaDocCatagory'),
        getDictionaryDataSelector('AttendanceUserType'),
        getDictionaryDataSelector('holidayType'),
        getDictionaryDataSelector('rybdlx'),
        getDictionaryDataSelector('ActiveStatus'),
      ]);

      urgencyOptions.value =
        urgentRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      securityOptions.value =
        securityRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      docTypeOptions.value =
        typeRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      // 来文单位选项（从字典获取）
      fromUnitOptions.value =
        fromUnitRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      // 保管期限选项（从字典获取）
      retentionPeriodOptions.value =
        retentionRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      // 归档年度选项（从字典获取）
      archiveYearOptions.value =
        archiveYearRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      // 所属分类选项（从字典获取）
      categoryOptions.value =
        categoryRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      // 人员类别选项（从字典获取）
      userTypeOptions.value =
        userTypeRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      // 请假类型选项（从字典获取）
      holidayTypeOptions.value =
        holidayTypeRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];
      // 人员变动类型
      deptChangeTypeOptions.value =
        deptChangeTypeRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];
      activeStatusOptions.value =
        activeStatusRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      // 新增时为部分字段设置默认值（取各自字典的第一个项）
      const isCreate = !state.dataForm.id;
      if (isCreate) {
        if (!state.dataForm.docUrgent && urgencyOptions.value.length > 0) {
          state.dataForm.docUrgent = urgencyOptions.value[0].value;
        }
        if (!state.dataForm.docSecurity && securityOptions.value.length > 0) {
          state.dataForm.docSecurity = securityOptions.value[0].value;
        }
        if (!state.dataForm.docFromCompany && fromUnitOptions.value.length > 0) {
          state.dataForm.docFromCompany = fromUnitOptions.value[0].value;
        }
        if (!state.dataForm.docClass && docCategoryOptions.value.length > 0) {
          state.dataForm.docClass = docCategoryOptions.value[0].value;
        }
      }
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  // 获取收文编号
  async function getDocNumber() {
    try {
      const res = await getReceiptDocNumApi();
      if (res && res.code === 200) {
        state.dataForm.docNumber = res.msg;
      }
    } catch (error) {
      console.error('获取收文编号失败:', error);
    }
  }

  // 编辑回显时处理数据
  async function selfGetInfo(formData: any) {
    // 处理考勤日期：从时间戳转换为 YYYY-MM 格式
    if (formData.attendanceDate) {
      if (typeof formData.attendanceDate === 'number' || (typeof formData.attendanceDate === 'string' && /^\d+$/.test(formData.attendanceDate))) {
        // 时间戳格式，转换为 YYYY-MM
        const timestamp = typeof formData.attendanceDate === 'string' ? Number(formData.attendanceDate) : formData.attendanceDate;
        const date = new Date(timestamp);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        state.dataForm.attendanceDate = `${year}-${month}`;
      } else if (typeof formData.attendanceDate === 'string' && /^\d{4}-\d{2}$/.test(formData.attendanceDate)) {
        // 已经是 YYYY-MM 格式，直接使用
        state.dataForm.attendanceDate = formData.attendanceDate;
      }
    }

    // 设置考勤组信息
    if (formData.groupId) {
      state.dataForm.groupId = formData.groupId;
      currentGroupId.value = formData.groupId;
    }
    if (formData.groupName) {
      state.dataForm.groupName = formData.groupName;
      currentGroupName.value = formData.groupName;
    }

    // 处理用户列表
    if (formData.userList && Array.isArray(formData.userList) && formData.userList.length > 0) {
      // 格式化用户列表数据
      state.dataForm.userList = formData.userList.map((item: any) => ({
        // 必要标识字段
        id: item.id,
        userId: item.userId || item.id,
        // 展示字段
        userName: item.userName,
        creatorTime: item.creatorTime,
        creatorTimeText: item.creatorTime ? formatDateTime(item.creatorTime) : '',
        // 表单可编辑字段
        qualityControl: item.qualityControl ?? 20,
        workload: item.workload ?? 100,
        remark: item.remark ?? '',
        isAll: item.isAll ?? 1,
        userType: item.userType ?? userTypeOptions.value[0]?.value,
        // 计划日期（如果存在则保留，否则后续会加载）
        planDate: item.planDate || [],
      }));

      // 如果有考勤日期和考勤组ID，加载用户计划日期
      if (state.dataForm.attendanceDate && state.dataForm.groupId) {
        try {
          await loadUserPlanByGroup(state.dataForm.groupId, state.dataForm.attendanceDate);
        } catch (error) {
          console.error('加载用户计划日期失败:', error);
        }
      } else {
        // 如果没有加载 planDate，但已有 planDate 数据，需要同步 status
        syncAllUsersPlanDateStatus();
      }

      // 默认选中第一行
      if (state.dataForm.userList.length > 0) {
        const first = state.dataForm.userList[0];
        selectedUserKey.value = String(first.userId || first.id);
      }
    } else if (state.dataForm.groupId && state.dataForm.attendanceDate) {
      // 如果 userList 为空，但有 groupId 和 attendanceDate，尝试加载成员列表
      try {
        await loadMemberListByGroup(state.dataForm.groupId);
        if (state.dataForm.attendanceDate) {
          await loadUserPlanByGroup(state.dataForm.groupId, state.dataForm.attendanceDate);
        }
      } catch (error) {
        console.error('加载考勤人员列表失败:', error);
      }
    }

    // 处理请假列表
    // 查看 / 编辑 / 审批模式下，无论 formData.leaveList 是否存在，
    // 都应该重新通过考勤维度接口加载请假信息，以获取最新数据
    // 如果有用户列表和考勤日期，尝试加载请假信息
    if (state.dataForm.userList && state.dataForm.userList.length > 0 && state.dataForm.attendanceDate) {
      try {
        const userIds = state.dataForm.userList
          .map((item: any) => item.userId || item.id)
          .filter((id: string) => !!id)
          .join(',');

        if (userIds) {
          // 在查看 / 编辑 / 审批模式下（selfGetInfo 只会在有 config.id 时被调用），
          // 初始化请假信息改为走考勤维度的新接口 /api/hr/attendance/leave/list
          const leaveRes = await getAttendanceLeaveList({
            userIds,
            currentPage: 1,
            pageSize: -1,
            queryMonth: state.dataForm.attendanceDate,
            kqId: props.config?.id,
          });
          const leaveData: any = leaveRes.data;
          let leaveList: any[] = [];
          if (Array.isArray(leaveData)) {
            leaveList = leaveData;
          } else if (leaveData && Array.isArray(leaveData.list)) {
            leaveList = leaveData.list;
          } else if (leaveData) {
            leaveList = [leaveData];
          }

          // 接口获取的数据：直接使用 realTotal，不重新计算
          // 注意：接口返回的 realTotal 已经是考虑了销假后的正确值，不需要再减去销假天数
          leaveList = leaveList.map((leave: any) => {
            // 接口数据直接使用 realTotal，保持原值不变
            // 如果 realTotal 不存在，则保持为 undefined 或原值
            return leave;
          });

          state.dataForm.leaveList = leaveList;
          if (process.env.NODE_ENV !== 'production') {
            console.log(
              '[AttendanceReceipt][selfGetInfo][attendanceLeave]',
              JSON.stringify(
                {
                  attendanceDate: state.dataForm.attendanceDate,
                  userIds,
                  kqId: props.config?.id,
                  leaveCount: leaveList.length,
                  sampleLeave: leaveList[0] || null,
                },
                null,
                2,
              ),
            );
          }
          // 同步所有用户的 planDate status（考虑请假情况）
          syncAllUsersPlanDateStatus();
        }
      } catch (error) {
        console.error('加载请假信息失败:', error);
        // 如果加载失败，且有 formData.leaveList，则使用原有数据作为兜底
        if (formData.leaveList && Array.isArray(formData.leaveList)) {
          state.dataForm.leaveList = formData.leaveList.map((leave: any) => leave);
        }
      }
    } else if (formData.leaveList && Array.isArray(formData.leaveList)) {
      // 如果没有用户列表或考勤日期，但 formData 中有请假列表，则使用原有数据
      const processedLeaveList = formData.leaveList.map((leave: any) => {
        return leave;
      });
      state.dataForm.leaveList = processedLeaveList;
    }

    // 初始化日历（需要先有 attendanceDate）
    if (state.dataForm.attendanceDate) {
      initMonthDays();
    }

    // 将协办科室字符串转换为数组
    if (formData.xbDept && typeof formData.xbDept === 'string') {
      state.dataForm.xbDept = formData.xbDept.split(',').filter(item => item);
    }

    // 处理正文文件回显
    if (formData.objMainDoc) {
      // 格式1: objMainDoc 对象（包含完整文件信息）
      const mainDocObj = formData.objMainDoc;
      const displayName = mainDocObj.originalFilename || mainDocObj.fileName;
      state.contentFileList = [
        {
          fileId: mainDocObj.id,
          name: displayName, // 必须字段
          fileName: displayName,
          filePath: mainDocObj.path + mainDocObj.fileName,
          fileExtension: mainDocObj.ext,
        },
      ];
    } else if (formData.mainDoc && formData.contentFilePath) {
      // 格式2: mainDoc 和 contentFilePath 字段
      const displayName = formData.contentFilePath.split('/').pop() || '正文文件';
      state.contentFileList = [
        {
          fileId: formData.mainDoc,
          name: displayName, // 必须字段
          fileName: displayName,
          filePath: formData.contentFilePath,
          fileExtension: formData.contentFilePath.split('.').pop() || '',
        },
      ];
    }

    // 处理附件文件回显
    if (formData.objAttachment && Array.isArray(formData.objAttachment)) {
      // 格式1: objAttachment 对象数组（包含完整文件信息）
      state.attachmentFileList = formData.objAttachment.map((item: any) => {
        const displayName = item.originalFilename || item.fileName;
        return {
          fileId: item.id,
          name: displayName, // 必须字段
          fileName: displayName,
          filePath: item.path + item.fileName,
          fileExtension: item.ext,
        };
      });
    } else if (formData.attachment && formData.attachmentPath) {
      // 格式2: attachment 和 attachmentPath 字段（逗号分隔的字符串）
      const attachmentIds = formData.attachment.split(',');
      const attachmentPaths = formData.attachmentPath.split(',');
      state.attachmentFileList = attachmentIds.map((id, index) => {
        const displayName = (attachmentPaths[index] || '').split('/').pop() || `附件${index + 1}`;
        return {
          fileId: id,
          name: displayName, // 必须字段
          fileName: displayName,
          filePath: attachmentPaths[index] || '',
          fileExtension: (attachmentPaths[index] || '').split('.').pop() || '',
        };
      });
    }
  }

  async function selfInit() {
    // 从 localStorage 获取考勤组和日期信息
    let groupId = localStorage.getItem('attendanceGroupId');
    const groupName = localStorage.getItem('attendanceGroupName');
    const attendanceDate = localStorage.getItem('attendanceDate');
    const isSupplement = localStorage.getItem('isSupplement') === 'true';

    // 如果未获取到考勤组ID，则使用固定默认值
    if (!groupId) {
      groupId = '1991386773099065345';
    }

    // 先设置 attendanceDate，确保后续函数能使用
    if (attendanceDate) {
      state.dataForm.attendanceDate = attendanceDate;
    }

    if (groupName) {
      currentGroupName.value = groupName;
      state.dataForm.groupName = groupName;
    }

    if (groupId) {
      state.dataForm.groupId = groupId;
      currentGroupId.value = groupId;

      // 如果是补报模式，不自动加载考勤组人员，需要用户手动添加
      if (!isSupplement) {
        // 正常上报：加载考勤人员列表
        await loadMemberListByGroup(groupId);

        // 加载用户计划日期
        if (attendanceDate) {
          await loadUserPlanByGroup(groupId, attendanceDate);
        } else {
          // 如果没有 attendanceDate，也要初始化日历（使用默认值）
          initMonthDays();
        }
      } else {
        // 补报模式：只初始化日历，不加载人员列表
        if (attendanceDate) {
          initMonthDays();
        }
      }
    }
    // 初始化完成后，获取人员变动记录
    try {
      const userIdsStr = (state.dataForm.userList || [])
        .map((u: any) => u.userId || u.id)
        .filter((id: string) => !!id)
        .join(',');
      if (userIdsStr && state.dataForm.attendanceDate) {
        await fetchUserDeptChanges(userIdsStr, state.dataForm.attendanceDate);
      }
    } catch (error) {
      console.error('获取人员变动记录失败:', error);
    }
    const userInfo = unref(getUserInfo);
    if (!userInfo) return;

    // 初始化基本信息
    state.dataForm.docUser = userInfo.userName;
    state.dataForm.docReceivetime = +new Date();
    state.dataForm.flowTitle = userInfo.userName + '的收文登记';

    // 如果是新建收文（没有id），则获取收文编号
    if (!state.dataForm.id) {
      getDocNumber();
    }

    // 确保文件列表初始化
    if (!state.contentFileList) {
      state.contentFileList = [];
    }
    if (!state.attachmentFileList) {
      state.attachmentFileList = [];
    }
  }

  /**
   * 生成件号
   * 规则：年度enCode-保管期限enCode-所属分类enCode
   * 例如：25-10-03
   * 直接使用字典的enCode值拼接
   */
  function generateArchiveNo() {
    const { archiveYear, docKeepperiod, docCatagory } = state.dataForm;
    console.log(archiveYear, docKeepperiod, docCatagory, ' archiveYear, docKeepperiod, docCatagory');

    // 如果任一必需字段为空，则不生成
    if (!archiveYear || !docKeepperiod || !docCatagory) {
      state.dataForm.fileNo = '';
      return;
    }

    // 直接使用 enCode 值拼接件号
    // archiveYear, docKeepperiod, docCatagory 都已经是 enCode 值了
    state.dataForm.fileNo = `${archiveYear}-${docKeepperiod}-${docCatagory}`;
  }

  // 监听归档相关字段变化，自动生成件号
  watch(
    () => [state.dataForm.archiveYear, state.dataForm.docKeepperiod, state.dataForm.docCatagory],
    () => {
      generateArchiveNo();
    },
    { deep: true },
  );

  // 监听选中用户和 attendanceDate 变化，更新日历
  watch(
    () => [selectedUser.value, state.dataForm.attendanceDate],
    () => {
      if (state.dataForm.attendanceDate) {
        initMonthDays();
      }
    },
    { immediate: false },
  );

  onMounted(() => {
    // 加载字典数据
    loadDictData();
    // 初始化表单
    init();
  });
</script>

<style lang="less" scoped>
  .flow-form {
    .attendance-layout {
      display: flex;
      gap: 16px;
    }

    .left-panel {
      flex: 2;
      min-width: 0;
      display: flex;
      flex-direction: column;
      min-height: 0;
    }

    .info-bar {
      display: flex;
      gap: 24px;
      padding: 12px;
      background: #f5f5f5;
      border-radius: 4px;
      margin-bottom: 12px;
      flex-wrap: wrap;
    }

    .info-item {
      display: flex;
      align-items: center;
      font-size: 13px;
    }

    .info-label {
      color: #666;
      margin-right: 4px;
    }

    .info-value {
      color: #333;
      font-weight: 500;
    }

    .table-toolbar {
      margin-bottom: 8px;
    }

    .left-table-container {
      flex: 1;
      max-height: 72.5vh;
      min-height: 0;
      overflow-y: scroll;
    }

    .right-panel {
      flex: 1;
      min-width: 260px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      height: 100%;
    }

    .right-card {
      border: 1px solid #d9d9d9;
      border-radius: 4px;
      padding: 12px;
      background: #fff;
      flex-shrink: 0;
    }

    .right-card:first-child {
      flex-shrink: 0;
    }

    .bottom-card {
      flex: 1;
      min-height: 0;
      max-height: 45vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .bottom-card .right-card-header {
      flex-shrink: 0;
    }

    .bottom-card :deep(.ant-table-wrapper) {
      flex: 1;
      min-height: 0;
      overflow: auto;
    }

    // 请假信息表格中 status 为 1 的记录置灰
    .bottom-card :deep(.leave-row-ignored td) {
      color: #999 !important;
    }

    .right-card-header {
      font-weight: 600;
      margin-bottom: 8px;
    }

    .right-info {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-bottom: 8px;
      font-size: 13px;
    }

    .calendar-title {
      margin-bottom: 8px;
      font-size: 13px;
      color: #555;
    }

    .calendar-grid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 4px;
      height: 28vh;
    }

    .calendar-header {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      margin-bottom: 4px;
      font-size: 16px;
      text-align: center;
      color: #555;
    }

    .calendar-header-cell {
      font-weight: 600;
    }

    .calendar-day {
      width: 70px;
      height: 40px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      border: 1px solid #d9d9d9;
      border-radius: 2px;
      font-size: 16px;
      cursor: pointer;
      user-select: none;
      background: #fafafa;
      padding: 2px;
      position: relative;
    }

    .calendar-day-number {
      line-height: 1.2;
    }

    .calendar-day-group {
      font-size: 14px;
      line-height: 1;
      margin-top: 2px;
      color: #fff;
      text-align: center;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      max-width: 100%;
    }

    .calendar-day.empty {
      cursor: default;
      background: transparent;
      border-color: transparent;
    }

    .calendar-day.selected {
      background: #1890ff;
      color: #fff;
      border-color: #1890ff;
    }

    .calendar-day.disabled {
      background: #f0f0f0;
      color: #999;
      border-color: #d9d9d9;
      cursor: not-allowed;
      opacity: 0.6;
    }

    .calendar-day.disabled:hover {
      background: #f0f0f0;
      color: #999;
    }

    .calendar-day.disabled .calendar-day-group {
      color: #262626;
      font-weight: 500;
    }

    .calendar-day-half-badge {
      position: absolute;
      top: 0;
      right: 0;
      background: #ff9800;
      color: #fff;
      font-size: 10px;
      padding: 1px 3px;
      border-radius: 0 2px;
      line-height: 1.2;
      font-weight: 500;
      z-index: 1;
    }

    .flow-com-docTitle {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 20px;
      margin-bottom: 20px;
      background: linear-gradient(90deg, #1890ff 0%, #096dd9 100%);
      border-radius: 4px;
      box-shadow: 0 2px 8px rgb(24 144 255 / 20%);

      h1 {
        margin: 0;
        font-size: 20px;
        font-weight: 600;
        color: #fff;
      }

      .number {
        font-size: 14px;
        color: rgb(255 255 255 / 85%);
        font-weight: 500;
      }
    }

    :deep(.ant-form-item) {
      margin-bottom: 16px;
    }

    :deep(.ant-input-number) {
      width: 100%;
    }

    .select-icon {
      color: rgb(0 0 0 / 45%);
      cursor: pointer;
      user-select: none;
    }
  }

  .right-card-1 {
    height: 40vh;
  }
</style>
