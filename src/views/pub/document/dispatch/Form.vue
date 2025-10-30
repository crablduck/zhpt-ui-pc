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
          <a-form-item label="缓急程度" name="docUrgent">
            <a-select v-model:value="dataForm.docUrgent" placeholder="请选择缓急程度" :options="urgencyOptions" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="密级" name="docSecurity">
            <a-select
              v-model:value="dataForm.docSecurity"
              placeholder="请选择密级"
              :options="securityOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
            />
          </a-form-item>
        </a-col>

        <!-- 第二行：公开属性和发往 -->
        <a-col :span="8">
          <a-form-item label="公开属性" name="openProperty">
            <a-select
              v-model:value="dataForm.openProperty"
              placeholder="请选择公开属性"
              :options="publicAttributeOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
            />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="发往" name="outDoc">
            <a-select
              v-model:value="dataForm.outDoc"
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
          <a-form-item label="公文类型" name="docClass">
            <a-select
              v-model:value="dataForm.docClass"
              placeholder="请选择公文类型"
              :options="docCategoryOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
            />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="拟稿部门" name="docDept">
            <zhpt-dep-select 
              v-model:value="dataForm.docDept" 
              placeholder="请选择拟稿部门"
              @change="handleDraftDeptChange" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="拟稿人" name="docUserName">
            <a-input v-model:value="dataForm.docUserName" placeholder="自动获取当前用户" disabled />
          </a-form-item>
        </a-col>

        <!-- 第四行：时间信息 -->
        <a-col :span="8">
          <a-form-item label="拟稿日期" name="docTime">
            <zhpt-date-picker v-model:value="dataForm.docTime" format="YYYY-MM-DD HH:mm:ss" placeholder="请选择拟稿日期" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="办理期限" name="docDuetime">
            <zhpt-date-picker v-model:value="dataForm.docDuetime" format="YYYY-MM-DD HH:mm:ss" placeholder="请选择办理期限" />
          </a-form-item>
        </a-col>

        <!-- 公文内容区域 -->
        <a-col :span="24">
          <div class="content-section">
            <div class="section-docTitle">公文内容</div>

            <!-- 公文模板 -->
            <a-form-item label="公文模板" name="templateId">
              <a-select
                v-model:value="dataForm.templateId"
                placeholder="请选择公文模板"
                :options="templateOptions"
                :field-names="{ label: 'headerName', value: 'id' }"
                allow-clear
              />
            </a-form-item>

            <!-- 标题 -->
            <a-form-item label="标题" name="docTitle">
              <a-input v-model:value="dataForm.docTitle" placeholder="请输入公文标题" />
            </a-form-item>

            <!-- 主送 -->
            <a-form-item label="主送" name="docSendto">
              <a-input v-model:value="dataForm.docSendto" placeholder="请输入主送单位" />
            </a-form-item>

            <!-- 抄送 -->
            <a-form-item label="抄送" name="docCopyto">
              <a-input v-model:value="dataForm.docCopyto" placeholder="请输入抄送单位" />
            </a-form-item>

            <a-form-item label="正文">
              <a-button type="primary" @click="handleContentClick">
                {{ dataForm.approveDocUrl ? '编辑正文' : '创建正文' }}
              </a-button>
              <span v-if="dataForm.approveDocUrl" style="margin-left: 8px; color: #52c41a;">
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
          <a-form-item label="参阅文件" name="seeMaterials">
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
          <a-form-item label="联系电话" name="linkPhone">
            <a-input v-model:value="dataForm.linkPhone" placeholder="请输入联系电话" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="打印份数" name="docPrintnum">
            <a-input-number v-model:value="dataForm.docPrintnum" placeholder="请输入打印份数" :min="0" style="width: 100%" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="总页数" name="docTotalnum">
            <a-input-number v-model:value="dataForm.docTotalnum" placeholder="请输入总页数" :min="0" style="width: 100%" />
          </a-form-item>
        </a-col>

        <!-- 第六行：存档信息 -->
        <a-col :span="8">
          <a-form-item label="存档情况" name="bakStatus">
            <a-input v-model:value="dataForm.bakStatus" placeholder="请输入存档情况" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="存档期限" name="docKeepperiod">
            <a-select
              v-model:value="dataForm.docKeepperiod"
              placeholder="请选择存档期限"
              :options="archivePeriodOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }"
            />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="存档目录" name="catagoryName">
            <a-input
              v-model:value="dataForm.catagoryName"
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
  import { message } from 'ant-design-vue';
  import { useFlowForm } from '/@/views/workFlow/workFlowForm/hooks/useFlowForm';
  import type { FormInstance } from 'ant-design-vue';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import { FileManager } from '/@/components/FileManager';
  import { Icon } from '/@/components/Icon';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';
  import { useModal } from '/@/components/Modal';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { getRedTempByTypeApi } from '/@/api/pub/document/redTemp';
  import { editById, edit } from '/@/api/example/foxit';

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
  const templateOptions = ref<any[]>([]); // 公文模板列表

  const state = reactive<State>({
    dataForm: {
      flowId: '',
      id: '',
      billNo: '',
      flowTitle: '',
      flowUrgent: 1,
      docNo: '',
      docUrgent: undefined,
      docSecurity: undefined,
      openProperty: undefined,
      outDoc: undefined,
      docType: undefined,
      docClass: undefined,
      docDept: undefined,
      docDeptName: '', // 部门名称，用于显示和书签
      docUserName: '',
      docTime: undefined,
      docDuetime: undefined,
      docTitle: '',
      docSendto: '',
      docCopyto: '',
      content: '',
      contentFilePath: '',
      approveDocUrl: '', // 公文模板创建的正文路径
      templateId: undefined, // 选中的模板ID
      linkPhone: '',
      docPrintnum: undefined,
      docTotalnum: undefined,
      bakStatus: '',
      docKeepperiod: '',
      catagoryName: '',
      remark: '',
      flowStatus: 0,
      flowStatusName: '',
    },
    dataRule: {
      docNo: [{ required: true, message: '文号不能为空', trigger: 'blur' }],
      docUrgent: [{ required: true, message: '缓急程度不能为空', trigger: 'change' }],
      docType: [{ required: true, message: '文种不能为空', trigger: 'change' }],
      docClass: [{ required: true, message: '公文类型不能为空', trigger: 'change' }],
      docDept: [{ required: true, message: '拟稿部门不能为空', trigger: 'change' }],
      docUserName: [{ required: true, message: '拟稿人不能为空', trigger: 'blur' }],
      docTitle: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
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
    state.dataForm.catagoryId = data.id;
    state.dataForm.catagoryName = data.path;
  }

  defineExpose({ dataFormSubmit });

  function selfInit() {
    const userInfo = unref(getUserInfo);
    if (!userInfo) return;
    
    // 初始化基本信息
    state.dataForm.docUserName = userInfo.userName;
    state.dataForm.docUser = userInfo.userId;
    state.dataForm.docDept = userInfo.organizeId; // 使用组织ID
    state.dataForm.docDeptName = userInfo.organizeName; // 使用组织名称
    state.dataForm.docTime = +new Date();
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
    state.dataForm.docDept = value;
    // zhpt-dep-select 返回的 option 包含 label (部门名称)
    state.dataForm.docDeptName = option?.label || '';
  }

  // 处理正文编辑点击
  async function handleContentClick() {
    // 如果没有选择模板，提示用户
    if (!state.dataForm.templateId) {
      message.warning('请先选择公文模板');
      return;
    }

    // 查找选中的模板
    const selectedTemplate = templateOptions.value.find(t => t.id === state.dataForm.templateId);
    if (!selectedTemplate) {
      message.error('未找到选中的模板信息');
      return;
    }

    try {
      // 判断是新建还是编辑模式（根据是否有 approveDocUrl 判断）
      const isNewDocument = !state.dataForm.approveDocUrl;
      
      console.log('正文编辑模式:', isNewDocument ? '新建' : '编辑', 'approveDocUrl:', state.dataForm.approveDocUrl);
      
      let foxitResponse;
      if (isNewDocument) {
        // 新建：使用 editById 接口，传递模板的 attachId
        console.log('调用 editById 接口，创建新文档');
        foxitResponse = await editById({
          fileId: selectedTemplate.attachId,
          bizType: selectedTemplate.docClassType,
          createNewFile: true,
        });
        
        // 新建时，先保存接口返回的文档路径
        if (foxitResponse && foxitResponse.code === 200 && foxitResponse.data && foxitResponse.data.filePath) {
          state.dataForm.approveDocUrl = foxitResponse.data.filePath;
          console.log('新文档路径已保存:', state.dataForm.approveDocUrl);
        }
      } else {
        // 编辑：使用 edit 接口，传递已保存的文档路径
        console.log('调用 edit 接口，编辑现有文档，路径:', state.dataForm.approveDocUrl);
        foxitResponse = await edit({
          filePath: state.dataForm.approveDocUrl,
          bizType: selectedTemplate.docClassType,
          createNewFile: false,
        });
      }

      // 检查响应
      if (!foxitResponse || foxitResponse.code !== 200 || !foxitResponse.data) {
        message.error('获取编辑器配置失败');
        return;
      }

      // 打开 Foxit 编辑器
      const editorUrl = foxitResponse.data.editorUrl || foxitResponse.data.url || foxitResponse.data.editUrl;
      if (!editorUrl) {
        message.error('未获取到编辑器URL');
        return;
      }

      console.log('打开编辑器，URL:', editorUrl);

      // 使用 FoxitDocEditor 打开编辑器
      foxitEditorRef.value?.open({
        mode: 'edit',  // 统一使用 edit 模式，因为接口已经处理了新建/编辑逻辑
        url: editorUrl,
        filePath: state.dataForm.approveDocUrl || foxitResponse.data.filePath,
        bizType: selectedTemplate.docClassType,
        createNewFile: false,  // 始终为 false，因为接口已经创建好了文档
        disableAutoSave: isNewDocument,  // 创建正文时关闭自动保存，编辑时开启
        name: state.dataForm.docTitle ? `${state.dataForm.docTitle}.docx` : '发文正文.docx',
        title: isNewDocument ? '创建正文' : '编辑正文',
      }, (editor: any) => {
        console.log('Foxit 编辑器已打开', editor);
        
        // 设置书签内容
        if (state.dataForm.docTitle) {
          foxitEditorRef.value?.setBookmarkValue('标题', state.dataForm.docTitle);
        }
        if (state.dataForm.docDeptName) {
          foxitEditorRef.value?.setBookmarkValue('docDept', state.dataForm.docDeptName);
        }
        if (state.dataForm.docUserName) {
          foxitEditorRef.value?.setBookmarkValue('docUserName', state.dataForm.docUserName);
        }
        if (state.dataForm.docSendto) {
          foxitEditorRef.value?.setBookmarkValue('主送', state.dataForm.docSendto);
        }
        if (state.dataForm.docCopyto) {
          foxitEditorRef.value?.setBookmarkValue('抄送', state.dataForm.docCopyto);
        }
      });

    } catch (error) {
      console.error('正文编辑失败:', error);
      message.error('正文编辑失败，请重试');
    }
  }

  // 处理文档保存
  function handleDocumentSave(savedData: any) {
    console.log('[发文表单] 文档保存回调:', savedData);
    
    // 保存文档路径到表单数据
    if (savedData && savedData.filePath) {
      state.dataForm.approveDocUrl = savedData.filePath;
      state.dataForm.content = savedData.content || '正文已编辑';
      console.log('[发文表单] 文档路径已更新:', state.dataForm.approveDocUrl);
    } else if (savedData && savedData.downUrl) {
      // 兼容 downUrl 字段
      state.dataForm.approveDocUrl = savedData.downUrl;
      state.dataForm.content = '正文已编辑';
      console.log('[发文表单] 文档路径已更新(downUrl):', state.dataForm.approveDocUrl);
    } else {
      console.warn('[发文表单] 保存回调未包含文档路径:', savedData);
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

  // 加载公文模板列表
  async function loadTemplateList() {
    try {
      const res = await getRedTempByTypeApi({ tempType: 2 });
      if (res && res.code === 200 && Array.isArray(res.data)) {
        templateOptions.value = res.data;
        // 默认选中第一个模板
        if (res.data.length > 0 && !state.dataForm.templateId) {
          state.dataForm.templateId = res.data[0].id;
        }
      }
    } catch (error) {
      console.error('加载公文模板列表失败:', error);
    }
  }

  onMounted(() => {
    // 加载字典数据
    loadDictData();
    // 加载公文模板列表
    loadTemplateList();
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

      .section-docTitle {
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
