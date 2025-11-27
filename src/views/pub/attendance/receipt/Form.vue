<template>
  <div class="flow-form">
    <a-form :colon="false" :labelCol="{ style: { width: '120px' } }" :model="dataForm" :rules="dataRule" ref="formRef" :disabled="config.disabled">
      <div class="attendance-layout">
        <!-- 左侧表格 -->
        <div class="left-panel">
          <div class="table-toolbar">
            <a-button type="primary" size="small" @click="handleAddMember"> 新增人员 </a-button>
          </div>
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
              <template v-if="column.key === 'userType'">
                <a-select
                  v-model:value="record.userType"
                  :options="userTypeOptions"
                  :field-names="{ label: 'label', value: 'value' }"
                  placeholder="请选择人员类别" />
              </template>
              <template v-if="column.key === 'qualityControl'">
                <a-input-number v-model:value="record.qualityControl" :min="0" :max="20" style="width: 100%" />
              </template>
              <template v-else-if="column.key === 'workload'">
                <a-input-number v-model:value="record.workload" :min="0" :max="100" style="width: 100%" />
              </template>
              <template v-else-if="column.key === 'remark'">
                <a-input v-model:value="record.remark" placeholder="请输入备注" />
              </template>
              <template v-else-if="column.key === 'isAll'">
                <span>{{ record.isAll === 1 ? '满勤' : '非满勤' }}</span>
              </template>
            </template>
          </a-table>
        </div>

        <!-- 右侧应出勤情况 -->
        <div class="right-panel">
          <div class="right-card">
            <div class="right-card-header">应出勤情况</div>
            <div class="right-info">
              <div>姓名：{{ selectedUser?.userName || '-' }}</div>
              <div>科室：{{ selectedUser?.deptName || '-' }}</div>
            </div>
            <div class="calendar-title" v-if="attendanceMonthLabel">考勤月份：{{ attendanceMonthLabel }}</div>
            <div class="calendar-header">
              <div v-for="w in weekDays" :key="w" class="calendar-header-cell">
                {{ w }}
              </div>
            </div>
            <div class="calendar-grid">
              <div
                v-for="cell in calendarCells"
                :key="cell.key"
                :class="['calendar-day', !cell.day ? 'empty' : '', cell.day && isDaySelected(cell.day) ? 'selected' : '']"
                @click="cell.day && toggleDay(cell.day)">
                {{ cell.day || '' }}
              </div>
            </div>
          </div>
          <div class="right-card bottom-card">
            <!-- 预留下半部分 -->
          </div>
        </div>
      </div>
    </a-form>

    <!-- 归档目录选择弹窗 -->
    <ArchiveDirectorySelectModal doc-type="RECEIVE" @register="registerArchiveDirectoryModal" @select="handleArchiveDirectorySelect" />
    <!-- 人员选择弹窗 -->
    <AdvancedUsersSelectModal @register="registerUsersSelect" @select="handleUserSelect" />
  </div>
</template>

<script lang="ts" setup>
  import { reactive, toRefs, onMounted, ref, unref, watch, computed } from 'vue';
  import { useFlowForm } from '/@/views/workFlow/workFlowForm/hooks/useFlowForm';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { getReceiptDocNumApi } from '/@/api/pub/document/receipt';
  import { getMemberList, addMember } from '/@/api/hr/attendance';
  import { defHttp } from '/@/utils/http/axios';
  import { FileManager } from '/@/components/FileManager';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';
  import { useModal } from '/@/components/Modal';
  import AdvancedUsersSelectModal from '/@/views/system/knowledge/components/AdvancedUsersSelectModal.vue';
  import type { FormInstance } from 'ant-design-vue';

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

  // 右侧日历和选中人员
  const monthDays = ref<number[]>([]);
  const calendarCells = ref<{ key: string; day?: number }[]>([]);
  const weekDays = ['日', '一', '二', '三', '四', '五', '六'];
  const selectedUserKey = ref<string | null>(null);
  const attendanceMonthLabel = ref<string>('');

  const memberColumns = [
    { title: '姓名', dataIndex: 'userName', key: 'userName' },
    { title: '创建时间', dataIndex: 'creatorTimeText', key: 'creatorTimeText' },
    { title: '人员类别', dataIndex: 'userType', key: 'userType' },
    { title: '质控', dataIndex: 'qualityControl', key: 'qualityControl' },
    { title: '工作量', dataIndex: 'workload', key: 'workload' },
    { title: '备注', dataIndex: 'remark', key: 'remark' },
    { title: '是否满勤', dataIndex: 'isAll', key: 'isAll' },
  ];

  const currentGroupId = ref<string>('');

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

    console.log('OCR识别数据:', ocrData);
    console.log('上传的文件:', uploadedFile);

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

    console.log('表单数据已填充:', state.dataForm);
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
        user.planDate = monthDays.value.map(day => ({
          id: user.userId || user.id || '',
          userId: user.userId,
          planDate: String(day),
        }));
      }
    });
  }

  function isDaySelected(day: number): boolean {
    const user = selectedUser.value;
    if (!user || !Array.isArray(user.planDate)) return false;
    const dayStr = String(day);
    return user.planDate.some((p: any) => p.planDate === dayStr);
  }

  function toggleDay(day: number) {
    const user = selectedUser.value;
    if (!user) return;
    if (!Array.isArray(user.planDate)) {
      user.planDate = [];
    }
    const dayStr = String(day);
    const idx = user.planDate.findIndex((p: any) => p.planDate === dayStr);
    if (idx >= 0) {
      user.planDate.splice(idx, 1);
    } else {
      user.planDate.push({
        id: user.userId || user.id || '',
        userId: user.userId,
        planDate: dayStr,
      });
    }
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

      // 成员列表加载完成后，调用请假信息接口（暂时仅打印返回）
      const userIds = state.dataForm.userList
        .map((item: any) => item.id || item.userId)
        .filter((id: string) => !!id)
        .join(',');

      if (userIds) {
        try {
          const leaveRes = await defHttp.get({
            url: '/api/workflow/Form/LeaveApply/flowLeave',
            params: { userIds },
          });
          console.log('考勤请假接口返回数据:', leaveRes);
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
        } catch (error) {
          console.error('调用考勤请假接口失败:', error);
        }
      }

      // 初始化月份天数和 planDate
      initMonthDays();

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

  // 人员选择回调
  async function handleUserSelect(users: any[]) {
    if (!users || users.length === 0) return;

    try {
      const payload = users.map(user => ({
        userId: user.id,
        userName: user.fullName,
        deptId: user.parentId || user.organizeId || '',
        deptName: user.organize || '',
      }));

      await addMember(currentGroupId.value, payload);
      // 重新加载成员列表
      await loadMemberListByGroup(currentGroupId.value);
    } catch (error) {
      console.error('添加人员失败:', error);
    }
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
      const [urgentRes, securityRes, typeRes, fromUnitRes, retentionRes, archiveYearRes, categoryRes, userTypeRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocFromUnit'),
        getDictionaryDataSelector('OaDocKeepperiod'),
        getDictionaryDataSelector('OaDocArchiveYear'),
        getDictionaryDataSelector('OaDocCatagory'),
        getDictionaryDataSelector('AttendanceUserType'),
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
        console.log('获取收文编号成功:', res.msg);
      }
    } catch (error) {
      console.error('获取收文编号失败:', error);
    }
  }

  // 编辑回显时处理数据
  function selfGetInfo(formData: any) {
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

  function selfInit() {
    // 从 localStorage 获取考勤组和日期信息
    let groupId = localStorage.getItem('attendanceGroupId');
    const attendanceDate = localStorage.getItem('attendanceDate');

    // 如果未获取到考勤组ID，则使用固定默认值
    if (!groupId) {
      groupId = '1991386773099065345';
    }

    if (groupId) {
      state.dataForm.groupId = groupId;
      currentGroupId.value = groupId;
      // 加载考勤人员列表
      loadMemberListByGroup(groupId);
    }
    if (attendanceDate) {
      state.dataForm.attendanceDate = attendanceDate;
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
    }

    .right-panel {
      flex: 1;
      min-width: 260px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .right-card {
      border: 1px solid #d9d9d9;
      border-radius: 4px;
      padding: 12px;
      background: #fff;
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
    }

    .calendar-header {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      margin-bottom: 4px;
      font-size: 12px;
      text-align: center;
      color: #555;
    }

    .calendar-header-cell {
      font-weight: 600;
    }

    .calendar-day {
      height: 26px;
      display: flex;
      align-items: center;
      justify-content: center;
      border: 1px solid #d9d9d9;
      border-radius: 2px;
      font-size: 12px;
      cursor: pointer;
      user-select: none;
      background: #fafafa;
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

    .bottom-card {
      min-height: 80px;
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
</style>
