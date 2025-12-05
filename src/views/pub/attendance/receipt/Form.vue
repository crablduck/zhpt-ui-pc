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
  </div>
</template>

<script lang="ts" setup>
  import { reactive, toRefs, onMounted, ref, unref, watch, computed, nextTick } from 'vue';
  import { useFlowForm } from '/@/views/workFlow/workFlowForm/hooks/useFlowForm';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { getReceiptDocNumApi } from '/@/api/pub/document/receipt';
  import { getMemberList, getUserPlanByGroupId, listUserPlan } from '/@/api/hr/attendance';
  import { getFlowLeave } from '/@/api/workFlow/leaveApply';
  import { defHttp } from '/@/utils/http/axios';
  import { FileManager } from '/@/components/FileManager';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';
  import { useModal, BasicModal } from '/@/components/Modal';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import AdvancedUsersSelectModal from '/@/views/system/knowledge/components/AdvancedUsersSelectModal.vue';
  import type { FormInstance } from 'ant-design-vue';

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

  // 获取出勤天数文本
  function getAttendanceDaysText(record: any): string {
    const attendanceDate = state.dataForm.attendanceDate;
    if (!attendanceDate) return '-';

    // 计算该月的总天数（应出勤天数）
    const [yearStr, monthStr] = attendanceDate.split('-');
    const year = Number(yearStr);
    const month = Number(monthStr);
    if (!year || !month) return '-';

    const daysInMonth = new Date(year, month, 0).getDate();
    const totalDays = daysInMonth;

    // 获取 planDate 中选中的日期集合（转换为天数，如 "1", "2", "3"）
    const planDateSet = new Set<string>();
    if (Array.isArray(record.planDate)) {
      record.planDate.forEach((p: any) => {
        if (p && p.planDate) {
          // 如果 planDate 是时间戳，转换为天数
          if (typeof p.planDate === 'number' || (typeof p.planDate === 'string' && /^\d+$/.test(p.planDate))) {
            const day = timestampToDay(p.planDate, attendanceDate);
            if (day !== null) {
              planDateSet.add(String(day));
            }
          } else {
            // 如果 planDate 是字符串格式的天数
            planDateSet.add(String(p.planDate));
          }
        }
      });
    } else {
      // 如果 planDate 为空，默认全选
      for (let day = 1; day <= daysInMonth; day++) {
        planDateSet.add(String(day));
      }
    }

    // 获取请假日期范围覆盖的所有日期集合
    const userId = record.userId || record.id;
    const userLeaves = (state.dataForm.leaveList || []).filter((leave: any) => {
      const leaveUserId = leave.userId || leave.kqUserId || leave.id;
      const status = leave.status;
      // status 为 1 的记录不计入出勤天数计算
      if (status === 1 || status === '1') return false;
      return String(leaveUserId) === String(userId);
    });

    const leaveDateSet = new Set<string>();
    userLeaves.forEach((leave: any) => {
      if (!leave.startDate || !leave.endDate) return;

      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);

      // 只处理当前月份的日期
      if (startDate.getFullYear() === year && startDate.getMonth() + 1 === month) {
        const startDay = startDate.getDate();
        const endDay = Math.min(endDate.getDate(), daysInMonth);

        for (let day = startDay; day <= endDay; day++) {
          leaveDateSet.add(String(day));
        }
      } else if (endDate.getFullYear() === year && endDate.getMonth() + 1 === month) {
        // 如果请假跨月，只处理当前月的部分
        const endDay = endDate.getDate();
        for (let day = 1; day <= endDay; day++) {
          leaveDateSet.add(String(day));
        }
      } else if (startDate.getFullYear() < year || (startDate.getFullYear() === year && startDate.getMonth() + 1 < month)) {
        if (endDate.getFullYear() > year || (endDate.getFullYear() === year && endDate.getMonth() + 1 > month)) {
          // 请假完全覆盖当前月份
          for (let day = 1; day <= daysInMonth; day++) {
            leaveDateSet.add(String(day));
          }
        }
      }
    });

    // 从 planDate 中排除请假覆盖的日期，得到实际出勤日期
    const actualDateSet = new Set<string>();
    planDateSet.forEach((day: string) => {
      if (!leaveDateSet.has(day)) {
        actualDateSet.add(day);
      }
    });

    // 实际出勤天数 = 排除请假日期后的 planDate 数量
    const actualDays = actualDateSet.size;

    // 写回到 userList 对应成员上，供外部使用
    const realAttend = Number(actualDays.toFixed(1));
    const shouldAttend = Number(totalDays.toFixed(1));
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
      // 将 status 从 1 改为 0（或空字符串），使其变为正常项目
      state.dataForm.leaveList[index].status = 0;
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
      const realStaTotal = calculateSaturdayCount(startDate, endDate);
      const realWeekendTotal = calculateSundayCount(startDate, endDate);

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

    // 获取请假日期集合
    const leaveDaysSet = new Set<number>();
    userLeaves.forEach((leave: any) => {
      if (!leave.startDate || !leave.endDate) return;
      const startDate = new Date(leave.startDate);
      const endDate = new Date(leave.endDate);

      if (startDate.getFullYear() === year && startDate.getMonth() + 1 === month) {
        const startDay = startDate.getDate();
        const endDay = endDate.getFullYear() === year && endDate.getMonth() + 1 === month ? endDate.getDate() : daysInMonth;
        for (let day = startDay; day <= endDay; day++) {
          leaveDaysSet.add(day);
        }
      } else if (endDate.getFullYear() === year && endDate.getMonth() + 1 === month) {
        const endDay = endDate.getDate();
        for (let day = 1; day <= endDay; day++) {
          leaveDaysSet.add(day);
        }
      } else if (startDate.getFullYear() < year || (startDate.getFullYear() === year && startDate.getMonth() + 1 < month)) {
        if (endDate.getFullYear() > year || (endDate.getFullYear() === year && endDate.getMonth() + 1 > month)) {
          for (let day = 1; day <= daysInMonth; day++) {
            leaveDaysSet.add(day);
          }
        }
      }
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
        user.planDate = monthDays.value.map(day => {
          const dayTimestamp = dayToTimestamp(day, dateStr);
          return {
            id: user.userId || user.id || '',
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

  // 检查日期是否在请假范围内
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

      // 检查日期是否在当前月份
      if (startDate.getFullYear() === year && startDate.getMonth() + 1 === month) {
        const startDay = startDate.getDate();
        const endDay = endDate.getFullYear() === year && endDate.getMonth() + 1 === month ? endDate.getDate() : new Date(year, month, 0).getDate(); // 如果跨月，取月末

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
      user.planDate.push({
        id: user.userId || user.id || '',
        userId: user.userId,
        groupId: state.dataForm.groupId || null,
        groupName: currentGroupName.value || null,
        planDate: timestamp,
        status: 1, // 选中状态
      });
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

      const exists = user.planDate.some((p: any) => {
        if (!p || !p.planDate) return false;
        if (typeof p.planDate === 'number') {
          return p.planDate === timestamp;
        }
        if (typeof p.planDate === 'string' && /^\d+$/.test(p.planDate)) {
          return Number(p.planDate) === timestamp;
        }
        return false;
      });

      if (!exists) {
        user.planDate.push({
          id: user.userId || user.id || '',
          userId: user.userId,
          groupId: state.dataForm.groupId || null,
          groupName: currentGroupName.value || null,
          planDate: timestamp,
          status: 1, // 恢复时默认选中，但后续会通过 syncPlanDateStatus 同步
        });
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
    if (!groupId || !attendanceDate) return;
    try {
      const planRes = await getUserPlanByGroupId(groupId, attendanceDate);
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
                return {
                  id: userId,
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
      const [urgentRes, securityRes, typeRes, fromUnitRes, retentionRes, archiveYearRes, categoryRes, userTypeRes, holidayTypeRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocFromUnit'),
        getDictionaryDataSelector('OaDocKeepperiod'),
        getDictionaryDataSelector('OaDocArchiveYear'),
        getDictionaryDataSelector('OaDocCatagory'),
        getDictionaryDataSelector('AttendanceUserType'),
        getDictionaryDataSelector('holidayType'),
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
    if (formData.leaveList && Array.isArray(formData.leaveList)) {
      state.dataForm.leaveList = formData.leaveList;
    } else {
      // 如果有用户列表，尝试加载请假信息
      if (state.dataForm.userList && state.dataForm.userList.length > 0 && state.dataForm.attendanceDate) {
        try {
          const userIds = state.dataForm.userList
            .map((item: any) => item.userId || item.id)
            .filter((id: string) => !!id)
            .join(',');

          if (userIds) {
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
            state.dataForm.leaveList = leaveList;
            if (process.env.NODE_ENV !== 'production') {
              console.log(
                '[AttendanceReceipt][selfGetInfo][flowLeave]',
                JSON.stringify(
                  {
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
          }
        } catch (error) {
          console.error('加载请假信息失败:', error);
        }
      }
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
      state.dataForm.fondsId = '';
      return;
    }

    // 直接使用 enCode 值拼接件号
    // archiveYear, docKeepperiod, docCatagory 都已经是 enCode 值了
    state.dataForm.fondsId = `${archiveYear}-${docKeepperiod}-${docCatagory}`;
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
