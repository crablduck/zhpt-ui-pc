<template>
  <div class="flow-form">
    <div class="flow-com-title">
      <h1>公告申请</h1>
      <span class="number">流程编码：{{ dataForm.billNo }}</span>
    </div>
    <a-form :colon="false" :labelCol="{ style: { width: '100px' } }" :model="dataForm" :rules="dataRule" ref="formRef" :disabled="config.disabled">
      <a-row>
        <a-col :span="24" v-if="judgeShow('subject')">
          <a-form-item label="公告标题" name="subject">
            <a-input v-model:value="dataForm.subject" placeholder="请输入公告标题" :disabled="judgeWrite('subject')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('bulletinType')">
          <a-form-item label="公告类型" name="bulletinType">
            <a-select v-model:value="dataForm.bulletinType" placeholder="请选择公告类型" :disabled="judgeWrite('bulletinType')">
              <a-select-option value="1">通知公告</a-select-option>
              <a-select-option value="2">一般公告</a-select-option>
              <a-select-option value="3">重要公告</a-select-option>
              <a-select-option value="4">规章制度</a-select-option>
            </a-select>
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('deptId')">
          <a-form-item label="发布处室" name="deptId">
            <zhpt-dep-select v-model:value="dataForm.deptId" placeholder="请选择发布处室" :disabled="judgeWrite('deptId')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('userId')">
          <a-form-item label="发布人" name="userId">
            <zhpt-users-select v-model:value="dataForm.userId" placeholder="请选择发布人" :disabled="judgeWrite('userId')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('draftTime')">
          <a-form-item label="发布时间" name="draftTime">
            <zhpt-date-picker 
              v-model:value="dataForm.draftTime" 
              format="YYYY-MM-DD HH:mm:ss" 
              placeholder="选择日期时间" 
              showTime 
              :disabled="judgeWrite('draftTime')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('deadline')">
          <a-form-item label="截止期限" name="deadline">
            <a-select v-model:value="dataForm.deadline" placeholder="请选择截止期限" :disabled="judgeWrite('deadline')">
              <a-select-option value="forever">永久</a-select-option>
              <a-select-option value="1day">1天</a-select-option>
              <a-select-option value="3days">3天</a-select-option>
              <a-select-option value="7days">7天</a-select-option>
              <a-select-option value="30days">30天</a-select-option>
              <a-select-option value="custom">自定义</a-select-option>
            </a-select>
          </a-form-item>
        </a-col>
        <a-col :span="24" v-if="judgeShow('range')">
          <a-form-item label="公告范围" name="range">
            <a-radio-group v-model:value="dataForm.range" :disabled="judgeWrite('range')">
              <a-radio value="0">所有人</a-radio>
              <a-radio value="1">本科室</a-radio>
              <a-radio value="2">特定人群</a-radio>
              <a-radio value="3">群组</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        <a-col :span="24" v-if="judgeShow('specificUsers') && dataForm.range === '2'">
          <a-form-item label="特定人员" name="specificUsers">
            <zhpt-users-select 
              v-model:value="dataForm.specificUsers" 
              placeholder="请选择特定人员" 
              :multiple="true"
              :disabled="judgeWrite('specificUsers')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('isTop')">
          <a-form-item label="是否置顶" name="isTop">
            <a-radio-group v-model:value="dataForm.isTop" :disabled="judgeWrite('isTop')">
              <a-radio value="1">是</a-radio>
              <a-radio value="0">否</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('topDeadline') && dataForm.isTop === '1'">
          <a-form-item label="置顶期限" name="topDeadline">
            <zhpt-date-picker 
              v-model:value="dataForm.topDeadline" 
              format="YYYY-MM-DD HH:mm:ss" 
              placeholder="选择日期时间" 
              showTime 
              :disabled="judgeWrite('topDeadline')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('needFeedback')">
          <a-form-item label="是否需要反馈" name="needFeedback">
            <a-radio-group v-model:value="dataForm.needFeedback" :disabled="judgeWrite('needFeedback')">
              <a-radio value="1">是</a-radio>
              <a-radio value="0">否</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('feedbackScope') && dataForm.needFeedback === '1'">
          <a-form-item label="需反馈人员" name="feedbackScope">
            <a-radio-group v-model:value="dataForm.feedbackScope" :disabled="judgeWrite('feedbackScope')">
              <a-radio value="0">全院</a-radio>
              <a-radio value="1">本科室</a-radio>
              <a-radio value="2">特定人群</a-radio>
              <a-radio value="3">群组</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        <a-col :span="24" v-if="judgeShow('feedbackUsers') && dataForm.needFeedback === '1' && dataForm.feedbackScope === '2'">
          <a-form-item label="需反馈人员" name="feedbackUsers">
            <zhpt-users-select 
              v-model:value="dataForm.feedbackUsers" 
              placeholder="请选择需反馈人员" 
              :multiple="true"
              :disabled="judgeWrite('feedbackUsers')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('watermark')">
          <a-form-item label="是否安全水印" name="watermark">
            <a-radio-group v-model:value="dataForm.watermark" :disabled="judgeWrite('watermark')">
              <a-radio value="1">是</a-radio>
              <a-radio value="0">否</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('attachmentDownload')">
          <a-form-item label="附件是否可下载" name="attachmentDownload">
            <a-radio-group v-model:value="dataForm.attachmentDownload" :disabled="judgeWrite('attachmentDownload')">
              <a-radio value="1">是</a-radio>
              <a-radio value="0">否</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        <a-col :span="24" v-if="judgeShow('attachments')">
          <a-form-item label="附件" name="attachments">
            <zhpt-upload-file v-model:value="fileList" type="workFlow" :disabled="judgeWrite('attachments')" />
          </a-form-item>
        </a-col>
        <a-col :span="24" v-if="judgeShow('content')">
          <a-form-item label="公告内容" name="content">
            <zhpt-editor v-model:value="dataForm.content" placeholder="请输入公告详细内容" :disabled="judgeWrite('content')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('isSync')">
          <a-form-item label="是否同步" name="isSync">
            <a-radio-group v-model:value="dataForm.isSync" :disabled="judgeWrite('isSync')">
              <a-radio value="0">否</a-radio>
              <a-radio value="1">是</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('isSms')">
          <a-form-item label="是否短信" name="isSms">
            <a-radio-group v-model:value="dataForm.isSms" :disabled="judgeWrite('isSms')">
              <a-radio value="0">否</a-radio>
              <a-radio value="1">是</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('flowStatus')">
          <a-form-item label="流程状态" name="flowStatus">
            <a-input v-model:value="dataForm.flowStatusName" placeholder="流程状态" disabled />
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>
  </div>
</template>

<script lang="ts" setup>
  import { reactive, toRefs, onMounted, ref, unref } from 'vue';
  import { useFlowForm } from '/@/views/workFlow/workFlowForm/hooks/useFlowForm';
  import formValidate from '/@/utils/formValidate';
  import type { FormInstance } from 'ant-design-vue';

  interface State {
    dataForm: any;
    dataRule: any;
    billEnCode: string;
    fileList: any[];
  }

  defineOptions({ name: 'AnnouncementApply' });
  const props = defineProps({
    config: {
      type: Object,
      default: () => ({})
    }
  });
  const emit = defineEmits(['setPageLoad', 'eventReceiver']);

  const formRef = ref<FormInstance>();
  const state = reactive<State>({
    dataForm: {
      flowId: '',
      id: '',
      billNo: '',
      flowTitle: '',
      flowUrgent: 1,
      applyUser: '',
      applyDate: 0,
      applyDept: '',
      // 公告相关字段
      subject: '',
      bulletinType: '2', // 默认一般公告
      deptId: '',
      userId: '',
      draftTime: '',
      deadline: 'forever',
      range: '0',
      specificUsers: [],
      content: '',
      isTop: '0',
      topDeadline: '',
      needFeedback: '0',
      feedbackScope: '0',
      feedbackUsers: [],
      watermark: '0',
      attachments: '',
      attachmentDownload: '1',
      // 新增字段
      isSync: '0',
      isSms: '0',
      topSort: 0,
      isArchive: '0',
      enabledMark: '1',
      creatorUserId: '',
      creatorTime: 0,
      flowStatus: '0',
      flowStatusName: '',
      scanTotal: 0,
      draftUser: '',
      draftDept: '',
      rangeName: '',
      bulletinTypeName: '',
    },
    dataRule: {
      flowTitle: [{ required: true, message: '流程标题不能为空', trigger: 'blur' }],
      subject: [{ required: true, message: '公告标题不能为空', trigger: 'blur' }],
      bulletinType: [{ required: true, message: '请选择公告类型', trigger: 'change' }],
      draftTime: [{ required: true, message: '请选择发布时间', trigger: 'change' }],
      range: [{ required: true, message: '请选择公告范围', trigger: 'change' }],
      // content: [{ required: true, message: '请输入公告内容', trigger: 'blur' }],
      specificUsers: [{ required: true, message: '请选择特定人员', trigger: 'change' }],
      topDeadline: [{ required: true, message: '请选择置顶期限', trigger: 'change' }],
      feedbackScope: [{ required: true, message: '请选择需反馈人员范围', trigger: 'change' }],
      feedbackUsers: [{ required: true, message: '请选择需反馈人员', trigger: 'change' }],
    },
    billEnCode: 'WF_AnnouncementApplyNo',
    fileList: [],
  });
  const { dataForm, dataRule, fileList } = toRefs(state);
  const { init, getUserInfo, judgeShow, judgeWrite, dataFormSubmit } = useFlowForm({
    config: props.config,
    selfState: state,
    emit,
    formRef,
    selfInit,
    // 自定义数据处理函数
    beforeSubmit: (data) => {
      // 确保flowTitle与subject一致
      if (!data.flowTitle || data.flowTitle === unref(getUserInfo).userName + '的公告申请') {
        data.flowTitle = data.subject || '公告申请';
      }
      // 处理附件字段
      if (state.fileList && state.fileList.length > 0) {
        data.attachments = state.fileList.map(file => file.id || file.uid).join(',');
      }
      // 处理日期字段
      if (data.draftTime) {
        data.draftTime = typeof data.draftTime === 'object' ? +data.draftTime : data.draftTime;
      }
      if (data.topDeadline) {
        data.topDeadline = typeof data.topDeadline === 'object' ? +data.topDeadline : data.topDeadline;
      }
      // 确保必要的字段存在
      data.creatorUserId = data.creatorUserId || unref(getUserInfo).userId;
      data.creatorTime = data.creatorTime || +new Date();
      data.draftUser = data.draftUser || unref(getUserInfo).userName;
      data.draftDept = data.draftDept || unref(getUserInfo).organizeName;
      data.rangeName = data.rangeName || '所有人';
      // 设置默认值
      data.isSync = data.isSync || '0';
      data.isSms = data.isSms || '0';
      data.topSort = data.topSort || 0;
      data.isArchive = data.isArchive || '0';
      data.enabledMark = data.enabledMark || '1';
      data.scanTotal = data.scanTotal || 0;
      data.flowStatus = data.flowStatus || '0';
      return data;
    },
  });

  defineExpose({ dataFormSubmit });

  function selfInit() {
    const userInfo = unref(getUserInfo);
    state.dataForm.applyDate = +new Date();
    state.dataForm.flowTitle = userInfo.userName + '的公告申请';
    state.dataForm.applyUser = userInfo.userName + '/' + userInfo.userAccount;
    state.dataForm.applyDept = userInfo.organizeName;
    // 公告相关字段初始化
    state.dataForm.deptId = userInfo.departmentId || userInfo.organizeId;
    state.dataForm.userId = userInfo.userId;
    state.dataForm.creatorUserId = userInfo.userId;
    state.dataForm.draftTime = +new Date();
    state.dataForm.creatorTime = +new Date();
    state.dataForm.draftUser = userInfo.userName;
    state.dataForm.draftDept = userInfo.organizeName;
    state.dataForm.rangeName = '所有人';
    // 确保附件列表初始化
    if (!state.fileList) {
      state.fileList = [];
    }
  }

  onMounted(() => {
    init();
  });
</script>