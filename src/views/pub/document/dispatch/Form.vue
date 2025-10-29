<template>
  <div class="flow-form">
    <a-form :colon="false" :labelCol="{ style: { width: '120px' } }" :model="dataForm" :rules="dataRule" ref="formRef" :disabled="config.disabled">
      <a-row :gutter="16">
        <!-- 第一行：基本信息 -->
        <a-col :span="8">
          <a-form-item label="文号" name="docNo">
            <a-input v-model:value="dataForm.docNo" placeholder="请输入文号" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="缓急程度" name="urgency">
            <a-select v-model:value="dataForm.urgency" placeholder="请选择缓急程度" :options="urgencyOptions" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="密级" name="securityLevel">
            <a-select
              v-model:value="dataForm.securityLevel"
              placeholder="请选择密级"
              :options="securityOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
            />
          </a-form-item>
        </a-col>

        <!-- 第二行：公开属性和发往 -->
        <a-col :span="8">
          <a-form-item label="公开属性" name="publicAttribute">
            <a-select
              v-model:value="dataForm.publicAttribute"
              placeholder="请选择公开属性"
              :options="publicAttributeOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
            />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="发往" name="sendTo">
            <a-select
              v-model:value="dataForm.sendTo"
              placeholder="请选择发往"
              :options="sendToOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
            />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="文种" name="docType">
            <a-select
              v-model:value="dataForm.docType"
              placeholder="请选择文种"
              :options="docTypeOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
            />
          </a-form-item>
        </a-col>

        <!-- 第三行：公文类型和拟稿信息 -->
        <a-col :span="8">
          <a-form-item label="公文类型" name="docCategory">
            <a-select
              v-model:value="dataForm.docCategory"
              placeholder="请选择公文类型"
              :options="docCategoryOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
            />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="拟稿部门" name="draftDept">
            <zhpt-dep-select 
              v-model:value="dataForm.draftDept" 
              placeholder="请选择拟稿部门"
              @change="handleDraftDeptChange" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="拟稿人" name="draftUser">
            <a-input v-model:value="dataForm.draftUser" placeholder="自动获取当前用户" disabled />
          </a-form-item>
        </a-col>

        <!-- 第四行：时间信息 -->
        <a-col :span="8">
          <a-form-item label="拟稿日期" name="draftDate">
            <zhpt-date-picker v-model:value="dataForm.draftDate" format="YYYY-MM-DD HH:mm:ss" placeholder="请选择拟稿日期" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="办理期限" name="handleDeadline">
            <zhpt-date-picker v-model:value="dataForm.handleDeadline" format="YYYY-MM-DD HH:mm:ss" placeholder="请选择办理期限" />
          </a-form-item>
        </a-col>

        <!-- 公文内容区域 -->
        <a-col :span="24">
          <div class="content-section">
            <div class="section-title">公文内容</div>

            <!-- 标题 -->
            <a-form-item label="标题" name="title">
              <a-input v-model:value="dataForm.title" placeholder="请输入公文标题" />
            </a-form-item>

            <!-- 主送 -->
            <a-form-item label="主送" name="mainSend">
              <a-input v-model:value="dataForm.mainSend" placeholder="请输入主送单位" />
            </a-form-item>

            <!-- 抄送 -->
            <a-form-item label="抄送" name="copySend">
              <a-input v-model:value="dataForm.copySend" placeholder="请输入抄送单位" />
            </a-form-item>

            <a-form-item label="正文">
              <a-button type="primary" @click="handleContentClick">
                {{ dataForm.contentFilePath ? '编辑正文' : '创建正文' }}
              </a-button>
              <span v-if="dataForm.contentFilePath" style="margin-left: 8px; color: #52c41a;">
                <Icon icon="ant-design:check-circle-filled" />
                正文已创建
              </span>
            </a-form-item>
          </div>
        </a-col>

        <!-- 附件 -->
        <a-col :span="24">
          <a-form-item label="附件" name="attachment">
            <FileManager
              v-model:value="attachmentFileList"
              type="annex"
              :limit="10"
              :maxSize="50"
              buttonText="上传附件"
              tipText="支持所有类型文件，单个文件不超过50MB，最多上传10个"
              :showPreview="true"
              :showDownload="true"
              :showDelete="!config.disabled"
              :showUploadButton="!config.disabled"
              :enableOfficePreview="true"
              :disabled="config.disabled"
            />
          </a-form-item>
        </a-col>

        <!-- 参阅文件 -->
        <a-col :span="24">
          <a-form-item label="参阅文件" name="referenceFile">
            <FileManager
              v-model:value="referenceFileList"
              type="annex"
              :limit="10"
              :maxSize="50"
              buttonText="上传参阅文件"
              tipText="支持所有类型文件，单个文件不超过50MB，最多上传10个"
              :showPreview="true"
              :showDownload="true"
              :showDelete="!config.disabled"
              :showUploadButton="!config.disabled"
              :enableOfficePreview="true"
              :disabled="config.disabled"
            />
          </a-form-item>
        </a-col>

        <!-- 第五行：联系信息 -->
        <a-col :span="8">
          <a-form-item label="联系电话" name="contactPhone">
            <a-input v-model:value="dataForm.contactPhone" placeholder="请输入联系电话" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="打印份数" name="printCopies">
            <a-input-number v-model:value="dataForm.printCopies" placeholder="请输入打印份数" :min="0" style="width: 100%" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="总页数" name="totalPages">
            <a-input-number v-model:value="dataForm.totalPages" placeholder="请输入总页数" :min="0" style="width: 100%" />
          </a-form-item>
        </a-col>

        <!-- 第六行：存档信息 -->
        <a-col :span="8">
          <a-form-item label="存档情况" name="archiveStatus">
            <a-input v-model:value="dataForm.archiveStatus" placeholder="请输入存档情况" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="存档期限" name="archivePeriod">
            <a-select
              v-model:value="dataForm.archivePeriod"
              placeholder="请选择存档期限"
              :options="archivePeriodOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
            />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="存档目录" name="archiveDirectory">
            <a-input
              v-model:value="dataForm.archiveDirectory"
              placeholder="请选择存档目录"
              readonly
              @click="handleSelectArchiveDirectory"
              :disabled="config.disabled">
              <template #suffix>
                <span class="select-icon" v-if="!config.disabled">...</span>
              </template>
            </a-input>
          </a-form-item>
        </a-col>

        <!-- 备注 -->
        <a-col :span="24">
          <a-form-item label="备注" name="remark">
            <zhpt-textarea v-model:value="dataForm.remark" placeholder="请输入备注信息" :rows="3" />
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>

    <!-- Foxit 文档编辑器 -->
    <FoxitDocEditor 
      ref="foxitEditorRef" 
      @save="handleDocumentSave"
      @error="(error) => console.error('Foxit 编辑器错误:', error)"
    />

    <!-- 归档目录选择弹窗 -->
    <ArchiveDirectorySelectModal @register="registerArchiveDirectoryModal" @select="handleArchiveDirectorySelect" />
  </div>
</template>

<script lang="ts" setup>
  import { reactive, toRefs, onMounted, ref, unref } from 'vue';
  import { useFlowForm } from '/@/views/workFlow/workFlowForm/hooks/useFlowForm';
  import type { FormInstance } from 'ant-design-vue';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import type { FoxitEditorConfig } from '/@/components/FoxitDocEditor';
  import { FileManager } from '/@/components/FileManager';
  import { Icon } from '/@/components/Icon';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';
  import { useModal } from '/@/components/Modal';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';

  interface State {
    dataForm: any;
    dataRule: any;
    billEnCode: string;
    attachmentFileList: any[];
    referenceFileList: any[];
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
  const foxitEditorRef = ref();

  // 字典选项数据
  const urgencyOptions = ref([
    { label: '一般', value: '一般' },
    { label: '加急', value: '加急' },
    { label: '特急', value: '特急' },
    { label: '特提', value: '特提' },
  ]);

  const securityOptions = ref<any[]>([]); // 密级 - OaDocSecurity
  const publicAttributeOptions = ref<any[]>([]); // 公开属性 - OaDocOpenProperty
  const sendToOptions = ref<any[]>([]); // 发往 - OaDocOutDoc
  const docTypeOptions = ref<any[]>([]); // 文种 - OaDocType
  const docCategoryOptions = ref<any[]>([]); // 公文类型 - OaDocClass
  const archivePeriodOptions = ref<any[]>([]); // 存档期限 - ArchiveDeadline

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
      publicAttribute: undefined,
      sendTo: undefined,
      docType: undefined,
      docCategory: undefined,
      draftDept: undefined,
      draftDeptName: '', // 部门名称，用于显示和书签
      draftUser: '',
      draftDate: undefined,
      handleDeadline: undefined,
      title: '',
      mainSend: '',
      copySend: '',
      content: '',
      contentFilePath: '',
      contactPhone: '',
      printCopies: undefined,
      totalPages: undefined,
      archiveStatus: '',
      archivePeriod: '',
      archiveDirectory: '',
      remark: '',
      flowStatus: 0,
      flowStatusName: '',
    },
    dataRule: {
      docNo: [{ required: true, message: '文号不能为空', trigger: 'blur' }],
      urgency: [{ required: true, message: '缓急程度不能为空', trigger: 'change' }],
      docType: [{ required: true, message: '文种不能为空', trigger: 'change' }],
      docCategory: [{ required: true, message: '公文类型不能为空', trigger: 'change' }],
      draftDept: [{ required: true, message: '拟稿部门不能为空', trigger: 'change' }],
      draftUser: [{ required: true, message: '拟稿人不能为空', trigger: 'blur' }],
      title: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
      content: [{ required: true, message: '正文台账不能为空', trigger: 'blur' }],
    },
    billEnCode: 'WF_DispatchNo',
    attachmentFileList: [],
    referenceFileList: [],
  });

  const { dataForm, dataRule, attachmentFileList, referenceFileList } = toRefs(state);

  const { init, getUserInfo, dataFormSubmit } = useFlowForm({
    config: props.config,
    selfState: state,
    emit,
    formRef,
    selfInit,
  });

  // 归档目录选择
  const [registerArchiveDirectoryModal, { openModal: openArchiveDirectoryModal }] = useModal();
  const archiveDirectoryId = ref(''); // 存储选中的归档目录ID

  // 打开归档目录选择弹窗
  function handleSelectArchiveDirectory() {
    if (props.config.disabled) return;
    openArchiveDirectoryModal(true, {
      type: 'DISPATCH', // 发文类型
      selectedId: archiveDirectoryId.value,
    });
  }

  // 归档目录选择回调
  function handleArchiveDirectorySelect(data: any) {
    archiveDirectoryId.value = data.id;
    state.dataForm.archiveDirectory = data.path;
  }

  defineExpose({ dataFormSubmit });

  function selfInit() {
    const userInfo = unref(getUserInfo);
    if (!userInfo) return;
    
    // 初始化基本信息
    state.dataForm.draftUser = userInfo.userName;
    state.dataForm.draftUserId = userInfo.userId;
    state.dataForm.draftDept = userInfo.organizeId; // 使用组织ID
    state.dataForm.draftDeptName = userInfo.organizeName; // 使用组织名称
    state.dataForm.draftDate = +new Date();
    state.dataForm.flowTitle = userInfo.userName + '的发文起草';
    
    // 确保文件列表初始化
    if (!state.attachmentFileList) {
      state.attachmentFileList = [];
    }
    if (!state.referenceFileList) {
      state.referenceFileList = [];
    }
  }

  // 处理拟稿部门变化
  function handleDraftDeptChange(value: any, option: any) {
    state.dataForm.draftDept = value;
    // zhpt-dep-select 返回的 option 包含 label (部门名称)
    state.dataForm.draftDeptName = option?.label || '';
  }

  // 处理正文编辑点击
  function handleContentClick() {
    // 判断是新建还是编辑模式
    const isNewDocument = !state.dataForm.contentFilePath;
    
    const config: FoxitEditorConfig = {
      mode: isNewDocument ? 'draft' : 'edit', // 根据是否有文档路径决定模式
      filePath: isNewDocument ? 'TemplateFile/doc/template_suwell.docx' : state.dataForm.contentFilePath,
      createNewFile: isNewDocument, // 只有新建时才设置为 true
      name: state.dataForm.title ? `${state.dataForm.title}.docx` : '发文正文.docx',
      watermark: {
        text: '发文正文',
        enabled: true,
      },
      toolbar: {
        showSave: true,
        showDownload: true,
        showTaohong: true, // 启用套红功能，适用于公文
        showTrackChange: true,
      },
    };

    // 打开 Foxit 编辑器
    foxitEditorRef.value?.open(config, (editor: any) => {
      if (isNewDocument) {
        console.log('Foxit 编辑器已打开，正在创建新文档', editor);
        
        // 新建文档时，设置初始书签内容
        if (editor) {
          console.log('正在设置文档初始内容...');
          
          // 设置表单数据到文档书签（如果文档模板中有对应书签）
          if (state.dataForm.title) {
            foxitEditorRef.value?.setBookmarkValue('title', state.dataForm.title);
          }
          if (state.dataForm.draftDeptName) {
            foxitEditorRef.value?.setBookmarkValue('draftDept', state.dataForm.draftDeptName);
          }
          if (state.dataForm.draftUser) {
            foxitEditorRef.value?.setBookmarkValue('draftUser', state.dataForm.draftUser);
          }
          if (state.dataForm.mainSend) {
            foxitEditorRef.value?.setBookmarkValue('mainSend', state.dataForm.mainSend);
          }
          if (state.dataForm.copySend) {
            foxitEditorRef.value?.setBookmarkValue('copySend', state.dataForm.copySend);
          }
        }
      } else {
        console.log('Foxit 编辑器已打开，正在编辑现有文档', editor);
      }
    });
  }

  // 处理文档保存
  function handleDocumentSave(savedData: any) {
    console.log('文档已保存:', savedData);
    // 保存文档路径到表单数据
    if (savedData.filePath) {
      state.dataForm.contentFilePath = savedData.filePath;
      state.dataForm.content = savedData.content || '正文已编辑';
    }
  }

  // 加载字典数据
  async function loadDictData() {
    try {
      const [securityRes, publicAttrRes, sendToRes, docTypeRes, docCategoryRes, archivePeriodRes] = await Promise.all([
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocOpenProperty'),
        getDictionaryDataSelector('OaDocOutDoc'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocClass'),
        getDictionaryDataSelector('ArchiveDeadline'),
      ]);

      // 密级选项（从字典获取）
      securityOptions.value = securityRes?.data?.list || [];

      // 公开属性选项（从字典获取）
      publicAttributeOptions.value = publicAttrRes?.data?.list || [];

      // 发往选项（从字典获取）
      sendToOptions.value = sendToRes?.data?.list || [];

      // 文种选项（从字典获取）
      docTypeOptions.value = docTypeRes?.data?.list || [];

      // 公文类型选项（从字典获取）
      docCategoryOptions.value = docCategoryRes?.data?.list || [];

      // 存档期限选项（从字典获取）
      archivePeriodOptions.value = archivePeriodRes?.data?.list || [];
    } catch (error) {
      console.error('加载字典数据失败:', error);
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
    :deep(.ant-form-item) {
      margin-bottom: 16px;
    }

    :deep(.ant-input-number) {
      width: 100%;
    }

    .content-section {
      background-color: #f5f5f5;
      padding: 16px;
      border-radius: 6px;
      margin-bottom: 16px;

      .section-title {
        font-size: 16px;
        font-weight: 600;
        margin-bottom: 16px;
        color: #333;
      }

      :deep(.ant-form-item) {
        margin-bottom: 12px;
      }
    }

    .select-icon {
      color: rgba(0, 0, 0, 0.45);
      cursor: pointer;
      user-select: none;
    }
  }
</style>
