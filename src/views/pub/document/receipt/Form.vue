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
        <a-col :span="8">
          <a-form-item label="收文编号" name="docNo">
            <a-input v-model:value="dataForm.docNo" placeholder="请输入收文编号" />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="紧急程度" name="urgency">
            <a-select v-model:value="dataForm.urgency" placeholder="请选择紧急程度" :options="urgencyOptions" />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="秘级" name="securityLevel">
            <a-select v-model:value="dataForm.securityLevel" placeholder="请选择秘级" :options="securityOptions" />
          </a-form-item>
        </a-col>

        <!-- 第二行：来文信息 -->
        <a-col :span="8">
          <a-form-item label="来文单位" name="docFromCompany">
            <a-input v-model:value="dataForm.docFromCompany" placeholder="请输入来文单位" />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="来文单位联系人" name="senderUnitContact">
            <a-input v-model:value="dataForm.senderUnitContact" placeholder="请输入来文单位联系人" />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="文字号" name="docUnit">
            <a-input v-model:value="dataForm.docUnit" placeholder="请输入文字号" />
          </a-form-item>
        </a-col>

        <!-- 第三行：文件信息 -->
        <a-col :span="8">
          <a-form-item label="公文类型" name="docType">
            <a-select v-model:value="dataForm.docType" placeholder="请选择公文类型" :options="docTypeOptions" />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="打印份数" name="docCopies">
            <a-input-number v-model:value="dataForm.docCopies" placeholder="请输入打印份数" :min="0" style="width: 100%" />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="收文时间" name="receiveDate">
            <zhpt-date-picker 
              v-model:value="dataForm.receiveDate" 
              format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择收文时间"
            />
          </a-form-item>
        </a-col>

        <!-- 第四行：登记信息 -->
        <a-col :span="8">
          <a-form-item label="登记人" name="registrar">
            <a-input v-model:value="dataForm.registrar" placeholder="自动获取当前用户" disabled />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="登记时间" name="registTime">
            <zhpt-date-picker 
              v-model:value="dataForm.registTime" 
              format="YYYY-MM-DD HH:mm:ss"
              placeholder="自动获取当前时间"
              disabled
            />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="办理期限" name="handleDeadline">
            <zhpt-date-picker 
              v-model:value="dataForm.handleDeadline" 
              format="YYYY-MM-DD HH:mm:ss"
              placeholder="请选择办理期限"
            />
          </a-form-item>
        </a-col>

        <!-- 第五行：分类信息 -->
        <a-col :span="8">
          <a-form-item label="文件标识" name="docIdentifier">
            <a-radio-group v-model:value="dataForm.docIdentifier">
              <a-radio value="办件">办件</a-radio>
              <a-radio value="阅件">阅件</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="公文分类" name="docCategory">
            <a-select v-model:value="dataForm.docCategory" placeholder="请选择公文分类" :options="docCategoryOptions" />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="总页数" name="pageCount">
            <a-input-number v-model:value="dataForm.pageCount" placeholder="请输入总页数" :min="0" style="width: 100%" />
          </a-form-item>
        </a-col>

        <!-- 第六行：办理信息 -->
        <a-col :span="8">
          <a-form-item label="完成时限" name="accomplishTiming">
            <a-input v-model:value="dataForm.accomplishTiming" placeholder="请输入完成时限" />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="办结状态" name="bjStatus">
            <a-radio-group v-model:value="dataForm.bjStatus">
              <a-radio :value="1">完结</a-radio>
              <a-radio :value="2">未完结</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="存档状态" name="isArchived">
            <a-radio-group v-model:value="dataForm.isArchived">
              <a-radio :value="1">要存档</a-radio>
              <a-radio :value="2">不存档</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>

        <!-- 公文标题 -->
        <a-col :span="24">
          <a-form-item label="公文标题" name="docTitle">
            <zhpt-textarea v-model:value="dataForm.docTitle" placeholder="请输入公文标题" :rows="2" />
          </a-form-item>
        </a-col>

        <!-- 备注 -->
        <a-col :span="24">
          <a-form-item label="备注" name="remark">
            <zhpt-textarea v-model:value="dataForm.remark" placeholder="请输入备注" :rows="3" />
          </a-form-item>
        </a-col>

        <!-- 正文上传 -->
        <a-col :span="24">
          <a-form-item label="公文正文" name="content">
            <zhpt-upload-file 
              v-model:value="contentFileList" 
              :maxCount="1"
              :accept="'.ofd,.pdf,.doc,.docx'"
              helpText="格式要求:仅支持ofd/pdf/word格式文件"
            />
          </a-form-item>
        </a-col>

        <!-- 附件上传 -->
        <a-col :span="24">
          <a-form-item label="公文附件" name="attachment">
            <zhpt-upload-file 
              v-model:value="attachmentFileList" 
              :maxCount="10"
              helpText="格式要求:支持所有类型文件"
            />
          </a-form-item>
        </a-col>

        <!-- 第七行：归档信息 -->
        <a-col :span="8">
          <a-form-item label="保管期限" name="retentionPeriod">
            <a-select v-model:value="dataForm.retentionPeriod" placeholder="请选择保管期限" :options="retentionPeriodOptions" />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="全宗号" name="archiveNo">
            <a-input v-model:value="dataForm.archiveNo" placeholder="请输入全宗号" />
          </a-form-item>
        </a-col>
        
        <a-col :span="8">
          <a-form-item label="归档年度" name="archiveDegree">
            <a-select v-model:value="dataForm.archiveDegree" placeholder="请选择归档年度" :options="archiveYearOptions" />
          </a-form-item>
        </a-col>

        <!-- 流程状态 -->
        <a-col :span="8">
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
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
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
  const docCategoryOptions = ref([
          { label: '行政发文', value: '行政发文' },
          { label: '党委发文', value: '党委发文' },
          { label: '行政办公室', value: '行政办公室' },
  ]);
  const retentionPeriodOptions = ref<any[]>([]);
  const archiveYearOptions = ref<any[]>([]);

  const state = reactive<State>({
    dataForm: {
      flowId: '',
      id: '',
      billNo: '',
      flowTitle: '',
      flowUrgent: 1,
      docNo: '',
      urgency: undefined,
      securityLevel: undefined,
      docFromCompany: '',
      senderUnitContact: '',
      docUnit: '',
      docType: undefined,
      docCopies: undefined,
      receiveDate: undefined,
      registrar: '',
      registTime: undefined,
      handleDeadline: undefined,
      docIdentifier: '办件',
      docCategory: undefined,
      pageCount: undefined,
      accomplishTiming: '',
      bjStatus: 2,
      isArchived: 2,
      docTitle: '',
      remark: '',
      retentionPeriod: undefined,
      archiveNo: '',
      archiveDegree: undefined,
      flowStatus: 0,
      flowStatusName: '',
    },
    dataRule: {
      docNo: [{ required: true, message: '收文编号不能为空', trigger: 'blur' }],
      urgency: [{ required: true, message: '紧急程度不能为空', trigger: 'change' }],
      docFromCompany: [{ required: true, message: '来文单位不能为空', trigger: 'blur' }],
      docType: [{ required: true, message: '公文类型不能为空', trigger: 'change' }],
      docTitle: [{ required: true, message: '公文标题不能为空', trigger: 'blur' }],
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
  });

  defineExpose({ dataFormSubmit });

  // 加载字典数据
  async function loadDictData() {
    try {
      const [urgentRes, securityRes, typeRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocType')
      ]);
      
      urgencyOptions.value = urgentRes?.data?.list?.map((item: any) => ({ 
        label: item.fullName, 
        value: item.id 
      })) || [];
      
      securityOptions.value = securityRes?.data?.list?.map((item: any) => ({ 
        label: item.fullName, 
        value: item.id 
      })) || [];
      
      docTypeOptions.value = typeRes?.data?.list?.map((item: any) => ({ 
        label: item.fullName, 
        value: item.id 
      })) || [];

      // 生成归档年度选项
          const currentYear = new Date().getFullYear();
      archiveYearOptions.value = [];
          for (let i = 0; i < 10; i++) {
            const year = (currentYear - i).toString();
        archiveYearOptions.value.push({ label: year, value: year });
      }
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  function selfInit() {
    const userInfo = unref(getUserInfo);
    if (!userInfo) return;
    
    // 初始化基本信息
    state.dataForm.registrar = userInfo.userName;
    state.dataForm.registTime = +new Date();
    state.dataForm.receiveDate = +new Date();
    state.dataForm.flowTitle = userInfo.userName + '的收文登记';
    
    // 确保文件列表初始化
    if (!state.contentFileList) {
      state.contentFileList = [];
    }
    if (!state.attachmentFileList) {
      state.attachmentFileList = [];
    }
  }

  onMounted(() => {
    // 加载字典数据
    loadDictData();
    // 初始化表单
    init();
  });
</script>

<style lang="less" scoped>
  .flow-form {
    .flow-com-docTitle {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 15px 20px;
      margin-bottom: 20px;
      background: linear-gradient(90deg, #1890ff 0%, #096dd9 100%);
      border-radius: 4px;
      box-shadow: 0 2px 8px rgba(24, 144, 255, 0.2);

      h1 {
        margin: 0;
        font-size: 20px;
        font-weight: 600;
        color: #fff;
      }

      .number {
        font-size: 14px;
        color: rgba(255, 255, 255, 0.85);
        font-weight: 500;
      }
    }

    :deep(.ant-form-item) {
      margin-bottom: 16px;
    }

    :deep(.ant-input-number) {
      width: 100%;
    }
  }
</style>
