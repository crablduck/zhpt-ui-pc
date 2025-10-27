<template>
  <div class="flow-form">
    <a-form 
      :colon="false" 
      :labelCol="{ style: { width: '120px' } }" 
      :model="dataForm" 
      :rules="dataRule" 
      ref="formRef"
      :disabled="config.disabled"
    >
      <a-row :gutter="16">
        <!-- 第一行：基本信息 -->
        <a-col :span="12">
          <a-form-item label="公文标题" name="title">
            <a-input v-model:value="dataForm.title" placeholder="请输入公文标题" />
          </a-form-item>
        </a-col>
        
        <a-col :span="12">
          <a-form-item label="缓急程度" name="urgency">
            <a-select v-model:value="dataForm.urgency" placeholder="请选择缓急程度" :options="urgencyOptions" />
          </a-form-item>
        </a-col>

        <!-- 第二行：拟稿信息 -->
        <a-col :span="12">
          <a-form-item label="拟稿部门" name="draftDept">
            <a-input v-model:value="dataForm.draftDept" placeholder="自动获取当前部门" disabled />
          </a-form-item>
        </a-col>
        
        <a-col :span="12">
          <a-form-item label="拟稿人" name="draftUser">
            <a-input v-model:value="dataForm.draftUser" placeholder="自动获取当前用户" disabled />
          </a-form-item>
        </a-col>

        <!-- 第三行：文号和类型 -->
        <a-col :span="12">
          <a-form-item label="文号" name="docNo">
            <a-input v-model:value="dataForm.docNo" placeholder="请输入文号" />
          </a-form-item>
        </a-col>
        
        <a-col :span="12">
          <a-form-item label="公文类型" name="docType">
            <a-select v-model:value="dataForm.docType" placeholder="请选择公文类型" :options="docTypeOptions" />
          </a-form-item>
        </a-col>

        <!-- 正文 -->
        <a-col :span="24">
          <a-form-item label="正文" name="content">
            <zhpt-editor v-model:value="dataForm.content" placeholder="请输入公文正文内容" />
          </a-form-item>
        </a-col>

        <!-- 附件 -->
        <a-col :span="24">
          <a-form-item label="附件" name="attachment">
            <zhpt-upload-file 
              v-model:value="attachmentFileList" 
              :maxCount="10"
              helpText="支持上传多种格式文件，最多10个"
            />
          </a-form-item>
        </a-col>

        <!-- 备注 -->
        <a-col :span="24">
          <a-form-item label="备注" name="remark">
            <zhpt-textarea v-model:value="dataForm.remark" placeholder="请输入备注信息" :rows="3" />
          </a-form-item>
        </a-col>

        <!-- 流程状态 -->
        <a-col :span="12">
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
  import type { FormInstance } from 'ant-design-vue';

  interface State {
    dataForm: any;
    dataRule: any;
    billEnCode: string;
    attachmentFileList: any[];
  }

  defineOptions({ name: 'DispatchForm' });
  
  const props = defineProps({
    config: {
      type: Object,
      default: () => ({}),
    },
  });
  
  const emit = defineEmits(['setPageLoad', 'eventReceiver']);

  const formRef = ref<FormInstance>();

  // 字典选项数据
  const urgencyOptions = ref([
    { label: '特急', value: 'urgent' },
    { label: '加急', value: 'important' },
    { label: '平急', value: 'normal' },
    { label: '一般', value: 'general' },
  ]);

  const docTypeOptions = ref([
    { label: '通知', value: 'notice' },
    { label: '通报', value: 'bulletin' },
    { label: '决定', value: 'decision' },
    { label: '公告', value: 'announcement' },
    { label: '通告', value: 'circular' },
    { label: '意见', value: 'opinion' },
    { label: '函', value: 'letter' },
    { label: '会议纪要', value: 'minutes' },
  ]);

  const state = reactive<State>({
    dataForm: {
      flowId: '',
      id: '',
      billNo: '',
      flowTitle: '',
      flowUrgent: 1,
      title: '',
      urgency: undefined,
      draftDept: '',
      draftUser: '',
      docNo: '',
      docType: undefined,
      content: '',
      remark: '',
      flowStatus: 0,
      flowStatusName: '',
    },
    dataRule: {
      title: [{ required: true, message: '公文标题不能为空', trigger: 'blur' }],
      urgency: [{ required: true, message: '缓急程度不能为空', trigger: 'change' }],
      draftDept: [{ required: true, message: '拟稿部门不能为空', trigger: 'blur' }],
      draftUser: [{ required: true, message: '拟稿人不能为空', trigger: 'blur' }],
      docType: [{ required: true, message: '公文类型不能为空', trigger: 'change' }],
      content: [{ required: true, message: '正文不能为空', trigger: 'blur' }],
    },
    billEnCode: 'WF_DispatchNo',
    attachmentFileList: [],
  });

  const { dataForm, dataRule, attachmentFileList } = toRefs(state);
  
  const { init, getUserInfo, dataFormSubmit } = useFlowForm({
    config: props.config,
    selfState: state,
    emit,
    formRef,
    selfInit,
  });

  defineExpose({ dataFormSubmit });

  function selfInit() {
    const userInfo = unref(getUserInfo);
    if (!userInfo) return;
    
    // 初始化基本信息
    state.dataForm.draftUser = userInfo.userName;
    state.dataForm.draftDept = userInfo.organizeName;
    state.dataForm.flowTitle = userInfo.userName + '的发文起草';
    
    // 确保文件列表初始化
    if (!state.attachmentFileList) {
      state.attachmentFileList = [];
    }
  }

  onMounted(() => {
    // 初始化表单
    init();
  });
</script>

<style lang="less" scoped>
  .flow-form {
    :deep(.ant-form-item) {
      margin-bottom: 16px;
    }

    :deep(.ant-input-number) {
      width: 100%;
    }
  }
</style>
