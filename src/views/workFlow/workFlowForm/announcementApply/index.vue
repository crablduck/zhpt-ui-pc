<template>
  <div class="flow-form">
    <div class="flow-com-title">
      <h1>公告申请</h1>
      <span class="number">流程编码：{{ dataForm.billNo }}</span>
    </div>
    <a-form :colon="false" :labelCol="{ style: { width: '100px' } }" :model="dataForm" :rules="dataRule" ref="formRef" :disabled="config.disabled">
      <a-row>
        <a-col :span="12" v-if="judgeShow('title')">
          <a-form-item label="流程标题" name="title">
            <a-input v-model:value="dataForm.title" placeholder="流程标题" :disabled="judgeWrite('title')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('applyUser')">
          <a-form-item label="申请人员" name="applyUser">
            <a-input v-model:value="dataForm.applyUser" placeholder="申请人员" readonly :disabled="judgeWrite('applyUser')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('applyDate')">
          <a-form-item label="申请日期" name="applyDate">
            <zhpt-date-picker v-model:value="dataForm.applyDate" placeholder="申请日期" disabled />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('applyDept')">
          <a-form-item label="申请部门" name="applyDept">
            <a-input v-model:value="dataForm.applyDept" placeholder="申请部门" readonly :disabled="judgeWrite('applyDept')" />
          </a-form-item>
        </a-col>
        <a-col :span="24" v-if="judgeShow('title')">
          <a-form-item label="公告标题" name="title">
            <a-input v-model:value="dataForm.title" placeholder="请输入公告标题" :disabled="judgeWrite('title')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('type')">
          <a-form-item label="公告类型" name="type">
            <a-select v-model:value="dataForm.type" placeholder="请选择公告类型" :disabled="judgeWrite('type')">
              <a-select-option value="1">通知公告</a-select-option>
              <a-select-option value="2">一般公告</a-select-option>
              <a-select-option value="3">重要公告</a-select-option>
            </a-select>
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('department')">
          <a-form-item label="发布处室" name="department">
            <zhpt-dep-select v-model:value="dataForm.department" placeholder="请选择发布处室" :disabled="judgeWrite('department')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('publisher')">
          <a-form-item label="发布人" name="publisher">
            <zhpt-users-select v-model:value="dataForm.publisher" placeholder="请选择发布人" :disabled="judgeWrite('publisher')" />
          </a-form-item>
        </a-col>
        <a-col :span="12" v-if="judgeShow('publishTime')">
          <a-form-item label="发布时间" name="publishTime">
            <zhpt-date-picker 
              v-model:value="dataForm.publishTime" 
              format="YYYY-MM-DD HH:mm:ss" 
              placeholder="选择日期时间" 
              showTime 
              :disabled="judgeWrite('publishTime')" />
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
        <a-col :span="24" v-if="judgeShow('scope')">
          <a-form-item label="公告范围" name="scope">
            <a-radio-group v-model:value="dataForm.scope" :disabled="judgeWrite('scope')">
              <a-radio value="all">全院</a-radio>
              <a-radio value="department">本科室</a-radio>
              <a-radio value="specific">特定人群</a-radio>
              <a-radio value="group">群组</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        <a-col :span="24" v-if="judgeShow('specificUsers') && dataForm.scope === 'specific'">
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
              <a-radio value="all">全院</a-radio>
              <a-radio value="department">本科室</a-radio>
              <a-radio value="specific">特定人群</a-radio>
              <a-radio value="group">群组</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        <a-col :span="24" v-if="judgeShow('feedbackUsers') && dataForm.needFeedback === '1' && dataForm.feedbackScope === 'specific'">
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
      title: '',
      type: '2', // 默认一般公告
      department: '',
      publisher: '',
      publishTime: '',
      deadline: 'forever',
      scope: 'all',
      specificUsers: [],
      content: '',
      isTop: '0',
      topDeadline: '',
      needFeedback: '0',
      feedbackScope: 'all',
      feedbackUsers: [],
      watermark: '0',
      attachments: '',
      attachmentDownload: '1',
    },
    dataRule: {
      flowTitle: [{ required: true, message: '流程标题不能为空', trigger: 'blur' }],
      title: [{ required: true, message: '公告标题不能为空', trigger: 'blur' }],
      type: [{ required: true, message: '请选择公告类型', trigger: 'change' }],
      publishTime: [{ required: true, message: '请选择发布时间', trigger: 'change' }],
      scope: [{ required: true, message: '请选择公告范围', trigger: 'change' }],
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
  });

  defineExpose({ dataFormSubmit });

  function selfInit() {
    state.dataForm.applyDate = +new Date();
    state.dataForm.flowTitle = unref(getUserInfo).userName + '的公告申请';
    state.dataForm.applyUser = unref(getUserInfo).userName + '/' + unref(getUserInfo).userAccount;
    state.dataForm.applyDept = unref(getUserInfo).organizeName;
    state.dataForm.department = unref(getUserInfo).departmentId || unref(getUserInfo).organizeId;
    state.dataForm.publisher = unref(getUserInfo).userId;
    state.dataForm.publishTime = new Date();
  }

  onMounted(() => {
    init();
  });
</script>