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
            <a-select
              v-model:value="dataForm.docUrgent"
              placeholder="请选择缓急程度"
              :options="urgencyOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="密级" name="docSecurity">
            <a-select
              v-model:value="dataForm.docSecurity"
              placeholder="请选择密级"
              :options="securityOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }" />
          </a-form-item>
        </a-col>

        <!-- 第二行：公开属性和发往 -->
        <a-col :span="8">
          <a-form-item label="公开属性" name="openProperty">
            <a-select
              v-model:value="dataForm.openProperty"
              placeholder="请选择公开属性"
              :options="publicAttributeOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="发往" name="outDoc">
            <a-select v-model:value="dataForm.outDoc" placeholder="请选择发往" :options="sendToOptions" :field-names="{ label: 'fullName', value: 'enCode' }" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="文种" name="docType">
            <a-select
              v-model:value="dataForm.docType"
              placeholder="请选择文种"
              :options="docTypeOptions"
              :field-names="{ label: 'fullName', value: 'enCode' }" />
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
              @change="handleDocClassChange" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="拟稿部门" name="docDept">
            <zhpt-dep-select v-model:value="dataForm.docDept" placeholder="请选择拟稿部门" @change="handleDraftDeptChange" />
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

            <!-- 公文模板 - 仅新建时显示 -->
            <a-form-item v-if="!dataForm.id" label="公文模板" name="templateId">
              <a-select
                v-model:value="dataForm.templateId"
                placeholder="请选择公文模板"
                :options="templateOptions"
                :field-names="{ label: 'headerName', value: 'id' }"
                allow-clear />
            </a-form-item>

            <!-- 标题 -->
            <a-form-item label="标题" name="docTitle">
              <a-input v-model:value="dataForm.docTitle" placeholder="请输入公文标题" />
            </a-form-item>

            <!-- 主送 -->
            <a-form-item label="主送" name="docSendto">
              <div class="input-with-select">
                <a-input v-model:value="dataForm.docSendto" placeholder="请输入主送单位" class="flex-1" />
                <zhpt-users-select
                  v-model:value="sendtoSelectedIds"
                  :multiple="true"
                  selectType="all"
                  buttonType="button"
                  modalTitle="选择主送"
                  :disabled="config.disabled"
                  class="select-btn-only"
                  @change="handleSendtoChange" />
              </div>
            </a-form-item>

            <!-- 抄送 -->
            <a-form-item label="抄送" name="docCopyto">
              <div class="input-with-select">
                <a-input v-model:value="dataForm.docCopyto" placeholder="请输入抄送单位" class="flex-1" />
                <zhpt-users-select
                  v-model:value="copytoSelectedIds"
                  :multiple="true"
                  selectType="all"
                  buttonType="button"
                  modalTitle="选择抄送"
                  :disabled="config.disabled"
                  class="select-btn-only"
                  @change="handleCopytoChange" />
              </div>
            </a-form-item>

            <a-form-item label="正文" name="content">
              <a-space>
                <a-button type="primary" @click="handleContentClick">
                  {{ config.opType == 1 ? '批阅正文' : (dataForm.redheadDocUrl || dataForm.approveDocUrl ? '编辑正文' : '创建正文') }}
                </a-button>
                <a-upload v-if="config.opType != 1" :before-upload="handleUploadContent" :show-upload-list="false" accept=".doc,.docx,.pdf,.ofd">
                  <a-button type="default">
                    <Icon icon="ant-design:upload-outlined" />
                    上传正文
                  </a-button>
                </a-upload>
              </a-space>
              <span v-if="dataForm.redheadDocUrl || dataForm.approveDocUrl" style="margin-left: 8px; color: #52c41a">
                <Icon icon="ant-design:check-circle-filled" />
                {{ dataForm.redheadDocUrl ? '正文已套红' : '正文已创建' }}
              </span>
            </a-form-item>
          </div>
        </a-col>

        <!-- 附件 -->
        <a-col :span="24" v-if="attachmentPermission.read">
          <a-form-item label="附件" name="attachment">
            <FileManager
              v-model:value="attachmentFileList"
              type="annex"
              :limit="10"
              :maxSize="50"
              buttonText="上传附件"
              tipText="支持所有类型文件，单个文件不超过50MB，最多上传10个"
              :showPreview="attachmentPermission.preview"
              :showDownload="attachmentPermission.download"
              :showDelete="attachmentPermission.write"
              :showUploadButton="attachmentPermission.write"
              :showEdit="attachmentPermission.edit"
              :enableOfficePreview="true"
              :disabled="!attachmentPermission.write"
              :showRename="attachmentPermission.rename"
              :previewWatermark="attachmentPermission.previewWatermark" />
          </a-form-item>
        </a-col>

        <!-- 参阅文件 -->
        <a-col :span="24" v-if="seeMaterialsPermission.read">
          <a-form-item label="参阅文件" name="seeMaterials">
            <FileManager
              v-model:value="referenceFileList"
              type="annex"
              :limit="10"
              :maxSize="50"
              buttonText="上传参阅文件"
              tipText="支持所有类型文件，单个文件不超过50MB，最多上传10个"
              :showPreview="seeMaterialsPermission.preview"
              :showDownload="seeMaterialsPermission.download"
              :showDelete="seeMaterialsPermission.write"
              :showUploadButton="seeMaterialsPermission.write"
              :showEdit="seeMaterialsPermission.edit"
              :enableOfficePreview="true"
              :disabled="!seeMaterialsPermission.write"
              :showRename="seeMaterialsPermission.rename"
              :previewWatermark="seeMaterialsPermission.previewWatermark" />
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

        <!-- 归档详细信息（只读显示） -->
        <a-col :span="8" v-if="judgeShow('bakStatus')"></a-col>
          <a-form-item label="是否存档" name="bakStatus">
            <a-radio-group v-model:value="dataForm.bakStatus" disabled>
              <a-radio :value="1">是</a-radio>
              <a-radio :value="2">否</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
        <a-col :span="8" v-if="judgeShow('archivePeriodText')"></a-col>
          <a-form-item label="保管期限" name="archivePeriodText">
            <a-input v-model:value="dataForm.archivePeriodText" placeholder="-" disabled />
          </a-form-item>
        </a-col>
        <a-col :span="8" v-if="judgeShow('archiveYear')">
          <a-form-item label="归档年度" name="archiveYear">
            <a-input v-model:value="dataForm.archiveYear" placeholder="-" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8" v-if="judgeShow('archiveCategoryText')">
          <a-form-item label="所属分类" name="archiveCategoryText">
            <a-input v-model:value="dataForm.archiveCategoryText" placeholder="-" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8" v-if="judgeShow('fileNumber')">
          <a-form-item label="件号" name="fileNumber">
            <a-input v-model:value="dataForm.fileNumber" placeholder="-" disabled />
          </a-form-item>
        </a-col>
        <a-col :span="8" v-if="judgeShow('categoryName')"></a-col>
          <a-form-item label="存档目录" name="categoryName">
            <a-input
              v-model:value="dataForm.categoryName"
              placeholder="请选择存档目录"
              readonly
              @click="handleSelectArchiveDirectory"
              disabled>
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
      :showDownload="true"
      :showTrackChange="true"
      :showDocAssistant="true"
      :showMinimize="false"
      @save="handleDocumentSave"
      @error="error => console.error('Foxit 编辑器错误:', error)"
    />

    <!-- 归档目录选择弹窗 -->
    <ArchiveDirectorySelectModal doc-type="DISPATCH" @register="registerArchiveDirectoryModal" @select="handleArchiveDirectorySelect" />

    <!-- 文号生成弹窗 -->
    <FileNumberModal @register="registerFileNumberModal" @confirm="handleFileNumberConfirm" />


  </div>
</template>

<script lang="ts" setup>
  import { reactive, toRefs, onMounted, ref, unref, watch, computed } from 'vue';
  import { message, Upload as AUpload } from 'ant-design-vue';
  import { useFlowForm } from '/@/views/workFlow/workFlowForm/hooks/useFlowForm';
  import type { FormInstance } from 'ant-design-vue';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import { FileManager } from '/@/components/FileManager';
  import { Icon } from '/@/components/Icon';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';
  import { useModal } from '/@/components/Modal';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { getRedTempByTypeApi } from '/@/api/pub/document/redTemp';
  import FileNumberModal from '/@/views/workFlow/components/modal/FileNumberModal.vue';
  import { upload } from '/@/api/common';
  import { isSideEditorAvailable } from '/@/utils/sideEditorBus';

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

  const emit = defineEmits(['setPageLoad', 'eventReceiver', 'openSideEditor', 'closeSideEditor']);

  const formRef = ref<FormInstance>();
  const foxitEditorRef = ref();

  // 主送/抄送选择相关
  const sendtoSelectedIds = ref<string[]>([]);
  const copytoSelectedIds = ref<string[]>([]);

  // 字典选项数据
  const urgencyOptions = ref<any[]>([]); // 缓急程度 - OaDocUrgent
  const securityOptions = ref<any[]>([]); // 密级 - OaDocSecurity
  const publicAttributeOptions = ref<any[]>([]); // 公开属性 - OaDocOpenProperty
  const sendToOptions = ref<any[]>([]); // 发往 - OaDocOutDoc
  const docTypeOptions = ref<any[]>([]); // 文种 - OaDocType
  const docCategoryOptions = ref<any[]>([]); // 公文类型 - OaDocClass
  const archiveCategoryOptions = ref<any[]>([]); // 归档所属分类 - ArchiveCategory
  const keepPeriodOptions = ref<any[]>([]); // 保管期限 - OaDocKeepperiod
  const docCatagoryOptions = ref<any[]>([]); // 所属分类 - OaDocCatagory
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
      redheadDocUrl: '', // 套红后的正文文件路径
      templateId: undefined, // 选中的模板ID
      linkPhone: '',
      docPrintnum: undefined,
      docTotalnum: undefined,
      categoryName: '',
      // 归档详细信息（只读显示）
      archiveYear: '',
      archivePeriodText: '',
      bakStatus: '',
      archiveCategoryText: '',
      fileNumber: '',
      // 多附件以逗号分隔的 fileId 字符串
      attachment: '',
      seeMaterials: '',
      remark: '',
      flowStatus: 0,
      flowStatusName: '',
    },
    dataRule: {
      docUrgent: [{ required: true, message: '缓急程度不能为空', trigger: 'change' }],
      docType: [{ required: true, message: '文种不能为空', trigger: 'change' }],
      docClass: [{ required: true, message: '公文类型不能为空', trigger: 'change' }],
      docDept: [{ required: true, message: '拟稿部门不能为空', trigger: 'change' }],
      docUserName: [{ required: true, message: '拟稿人不能为空', trigger: 'blur' }],
      docTitle: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
      docSendto: [{ required: true, message: '主送不能为空', trigger: 'blur' }],
      content: [{ required: true, message: '正文不能为空', trigger: 'change' }],
    },
    billEnCode: 'WF_DispatchNo',
    attachmentFileList: [],
    referenceFileList: [],
  });

  const { dataForm, dataRule, attachmentFileList, referenceFileList } = toRefs(state);

  // 将附件列表映射为以逗号分隔的 fileId 字符串
  watch(
    attachmentFileList,
    (list: any[]) => {
      const ids = (list || []).map((f: any) => f.fileId || f.id).filter(Boolean);
      state.dataForm.attachment = ids.join(',');
    },
    { deep: true, immediate: true },
  );

  // 将参阅文件列表映射为以逗号分隔的 fileId 字符串
  watch(
    referenceFileList,
    (list: any[]) => {
      const ids = (list || []).map((f: any) => f.fileId || f.id).filter(Boolean);
      state.dataForm.seeMaterials = ids.join(',');
    },
    { deep: true, immediate: true },
  );

  const { init, getUserInfo, dataFormSubmit, getFilePermission, judgeShow: originalJudgeShow } = useFlowForm({
    config: props.config,
    selfState: state,
    emit,
    formRef,
    selfInit,
    selfGetInfo,
  });

  // 包装 judgeShow 函数，添加日志
  function judgeShow(fieldName: string): boolean {
    const result = originalJudgeShow(fieldName);
    console.log(`[DispatchForm] judgeShow('${fieldName}') = ${result}`, {
      config: props.config,
      formOperates: props.config?.formOperates,
    });
    return result;
  }

  // 附件权限（字段ID为attachment）
  const attachmentPermission = computed(() => {
    return getFilePermission('attachment');
  });
  // 参阅文件权限（字段ID为seeMaterials）
  const seeMaterialsPermission = computed(() => {
    return getFilePermission('seeMaterials');
  });

  // 归档目录选择
  const [registerArchiveDirectoryModal, { openModal: openArchiveDirectoryModal }] = useModal();
  const archiveDirectoryId = ref(''); // 存储选中的归档目录ID

  // 文号生成弹窗
  const [registerFileNumberModal, { openModal: openFileNumberModal }] = useModal();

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
    state.dataForm.categoryId = data.id;
    state.dataForm.categoryName = data.path;
  }

  // 文号生成确认回调
  function handleFileNumberConfirm(data: any) {
    console.log('[DispatchForm] 收到文号生成结果:', data);

    // 自动填入文号到表单
    state.dataForm.docNo = data.docNumber;

    // 可以选择是否存储其他信息到表单中
    // state.dataForm.docKeyId = data.docKeyInfo?.id; // 如果需要存储文件字ID

    message.success('文号已自动填入');
  }

  // 暴露打开文号弹窗的方法，供外部调用
  function openFileNumberDialog() {
    openFileNumberModal(true, {
      docId: state.dataForm?.id || props.config?.id || '',
      docType: '',
      year: state.dataForm?.docTime ? new Date(state.dataForm.docTime).getFullYear().toString() : new Date().getFullYear().toString(),
      serialNumber: '',
      docNumber: state.dataForm?.docNo || '',
    });
  }

  defineExpose({ dataFormSubmit, openFileNumberDialog, openDocEditorModal, dataForm: state.dataForm });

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

  // 主送选择变化 - 直接追加到输入框
  function handleSendtoChange(ids: string[], users: any[]) {
    const names = (users || []).map((u) => u.realName || u.fullName).filter(Boolean).join(',');
    if (names) {
      state.dataForm.docSendto = state.dataForm.docSendto ? `${state.dataForm.docSendto},${names}` : names;
    }
    // 清空选择，允许下次继续选择
    sendtoSelectedIds.value = [];
  }

  // 抄送选择变化 - 直接追加到输入框
  function handleCopytoChange(ids: string[], users: any[]) {
    const names = (users || []).map((u) => u.realName || u.fullName).filter(Boolean).join(',');
    if (names) {
      state.dataForm.docCopyto = state.dataForm.docCopyto ? `${state.dataForm.docCopyto},${names}` : names;
    }
    // 清空选择，允许下次继续选择
    copytoSelectedIds.value = [];
  }

  // 处理公文类型变化
  function handleDocClassChange(value: string) {
    console.log('[发文表单] 公文类型变化:', value);
    // 清空之前选择的模板
    state.dataForm.templateId = undefined;
    // 根据公文类型重新加载模板列表
    loadTemplateList(value);
  }

  // 处理正文编辑点击 - 简化逻辑：如果右侧编辑器可用则使用右侧，否则使用弹窗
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

    // 确定要编辑的文件路径：优先使用套红后的文件 redheadDocUrl，否则使用原始文件 approveDocUrl
    const editFilePath = state.dataForm.redheadDocUrl || state.dataForm.approveDocUrl;
    const isNewDocument = !editFilePath;

    // 如果是编辑已有文档且右侧编辑器可用，使用右侧编辑器（一屏双审）
    if (!isNewDocument && isSideEditorAvailable()) {
      emit('openSideEditor', editFilePath, { mode: 'edit' });
      return;
    }

    // 否则使用弹窗模式
    openDocEditorModal(editFilePath, selectedTemplate, isNewDocument);
  }

  // 打开弹窗编辑器（供内部调用和外部全屏切换调用）
  async function openDocEditorModal(editFilePath?: string, selectedTemplate?: any, isNewDocument?: boolean, editorMode?: 'view' | 'edit') {
    // 如果没有传入模板，尝试获取
    if (!selectedTemplate) {
      selectedTemplate = templateOptions.value.find(t => t.id === state.dataForm.templateId);
      if (!selectedTemplate) {
        message.error('未找到选中的模板信息');
        return;
      }
    }

    // 如果没有传入文件路径，尝试获取
    if (editFilePath === undefined) {
      editFilePath = state.dataForm.redheadDocUrl || state.dataForm.approveDocUrl || '';
    }

    // 如果没有传入是否新建，自动判断
    if (isNewDocument === undefined) {
      isNewDocument = !editFilePath;
    }

    // 确定编辑器模式：优先使用传入的 mode，否则根据是否新建判断
    const foxitMode = editorMode === 'view' ? 'view' : (isNewDocument ? 'editById' : 'edit');
    const titleText = editorMode === 'view' ? '预览文档' : (isNewDocument ? '创建文档' : '编辑文档');

    try {
      console.log('正文编辑模式:', isNewDocument ? '新建' : '编辑', 'editorMode:', editorMode);
      console.log('使用文件路径:', editFilePath);
      console.log('是否为套红文件:', !!state.dataForm.redheadDocUrl);

      // 使用 FoxitDocEditor 打开编辑器，内部会根据 mode 自动调用对应的 API
      await foxitEditorRef.value?.open(
        {
          mode: foxitMode,
          fileId: isNewDocument ? selectedTemplate.attachId : undefined,
          filePath: isNewDocument ? undefined : editFilePath,
          bizType: selectedTemplate.docClassType,
          createNewFile: isNewDocument,
          disableAutoSave: isNewDocument || editorMode === 'view', // 创建正文或预览时关闭自动保存
          name: state.dataForm.docTitle ? `${state.dataForm.docTitle}.docx` : '发文正文.docx',
          title: titleText,
        },
        (editor: any) => {
          console.log('Foxit 编辑器已打开', editor);

          // 新建文档时，立即获取并保存文档路径
          if (isNewDocument) {
            const docInfo = foxitEditorRef.value?.getDocInfo();
            // if (docInfo && docInfo.filePath) {
            //   state.dataForm.approveDocUrl = docInfo.filePath;
            //   state.dataForm.content = '正文已新建';
            //   console.log('[发文表单] 新建文档路径已保存:', state.dataForm.approveDocUrl);
            // }
          }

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
        },
      );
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
      state.dataForm.content = '正文已编辑';
      console.log('[发文表单] 文档路径已更新:', state.dataForm.approveDocUrl);
    } else if (savedData && savedData.downUrl) {
      // 兼容 downUrl 字段
      state.dataForm.approveDocUrl = savedData.downUrl;
      state.dataForm.content = '正文已编辑';
      console.log('[发文表单] 文档路径已更新(downUrl):', state.dataForm.approveDocUrl);
    } else {
      console.warn('[发文表单] 保存回调未包含文档路径:', savedData);
    }
    console.log(foxitEditorRef.value?.getBookmarks(), 'foxitEditorRef.value?.getBookmarks()foxitEditorRef.value?.getBookmarks()');
    // 校验正文必填
    try {
      formRef.value?.validateFields?.(['content']);
    } catch (e) {}
  }

  // 处理上传正文
  async function handleUploadContent(file: File) {
    // 验证文件类型
    const allowedExtensions = ['.doc', '.docx', '.pdf', '.ofd'];
    const fileName = file.name.toLowerCase();
    const isValidType = allowedExtensions.some(ext => fileName.endsWith(ext));

    if (!isValidType) {
      message.error('仅支持上传 Word、PDF、OFD 格式的文件');
      return false;
    }

    // 验证文件大小（限制50MB）
    const isLt50M = file.size / 1024 / 1024 < 50;
    if (!isLt50M) {
      message.error('文件大小不能超过 50MB');
      return false;
    }

    try {
      message.loading({ content: '正在上传正文...', key: 'uploadContent', duration: 0 });

      // 调用上传接口
      const uploadRes = await upload(file);

      if (!uploadRes || uploadRes.code !== 200 || !uploadRes.data) {
        throw new Error(uploadRes?.msg || '文件上传失败');
      }

      // 获取上传后的文件信息
      const fileData = uploadRes.data;
      const filePath = fileData.filePath + fileData.fileName;

      // 保存文件路径到表单
      state.dataForm.approveDocUrl = filePath;
      state.dataForm.content = '正文已上传';

      message.destroy('uploadContent');
      message.success('正文上传成功');

      console.log('[发文表单] 正文上传成功:', {
        filePath,
        fileName: fileData.fileName,
        originalName: fileData.originalName,
      });

      // 触发表单验证
      try {
        formRef.value?.validateFields?.(['content']);
      } catch (e) {}
    } catch (error: any) {
      message.destroy('uploadContent');
      message.error(error.message || '正文上传失败，请重试');
      console.error('[发文表单] 正文上传失败:', error);
    }

    // 阻止默认上传行为
    return false;
  }

  // 编辑回显：处理附件与参阅文件对象数组
  function selfGetInfo(formData: any) {
    try {
      // 兼容后端返回 attachmentObj / seeMaterialsObj 为对象数组
      const toFileManagerItem = (f: any) => ({
        fileId: f.fileId || f.id,
        name: f.originalFilename || f.name || f.fileName || '未命名文件',
        fileName: f.originalFilename || f.name || f.fileName,
        fileExtension: f.ext || (f.fileName || f.name || '').split('.').pop() || '',
        fileSize: f.size || f.fileSize || 0,
        url: f.url || '',
        filePath: f.filePath || (f.path && f.fileName ? `${f.path}${f.fileName}` : ''),
      });

      if (Array.isArray(formData.attachmentObj) && formData.attachmentObj.length) {
        const files = formData.attachmentObj.map((f: any) => toFileManagerItem(f));
        attachmentFileList.value = files;
        state.dataForm.attachment = files
          .map(f => f.fileId)
          .filter(Boolean)
          .join(',');
      }
      if (Array.isArray(formData.seeMaterialsObj) && formData.seeMaterialsObj.length) {
        const files = formData.seeMaterialsObj.map((f: any) => toFileManagerItem(f));
        referenceFileList.value = files;
        state.dataForm.seeMaterials = files
          .map(f => f.fileId)
          .filter(Boolean)
          .join(',');
      }

      if (formData.approveDocUrl) {
        state.dataForm.content = '有内容';
      }

      // 处理归档信息回显
      if (formData.archiveYear) {
        state.dataForm.archiveYear = formData.archiveYear;
      }
      // 件号：优先使用 fileNo，其次 fileNumber
      if (formData.fileNo || formData.fileNumber) {
        state.dataForm.fileNumber = formData.fileNo || formData.fileNumber;
      }

      // 保管期限：从 docKeepperiod 转换为 fullName
      const periodValue = formData.docKeepperiod || formData.archivePeriod;
      if (periodValue && keepPeriodOptions.value.length > 0) {
        const periodStr = String(periodValue);
        const periodOption = keepPeriodOptions.value.find(opt => String(opt.enCode) === periodStr || String(opt.id) === periodStr);
        state.dataForm.archivePeriodText = periodOption ? periodOption.fullName : periodValue;
      } else if (periodValue) {
        state.dataForm.archivePeriodText = periodValue;
      }

      // 所属分类：从 docCatagory 转换为 fullName
      const categoryValue = formData.docCatagory || formData.archiveCategory;
      if (categoryValue && docCatagoryOptions.value.length > 0) {
        const categoryStr = String(categoryValue);
        const categoryOption = docCatagoryOptions.value.find(opt => String(opt.enCode) === categoryStr || String(opt.id) === categoryStr);
        state.dataForm.archiveCategoryText = categoryOption ? categoryOption.fullName : categoryValue;
      } else if (categoryValue) {
        state.dataForm.archiveCategoryText = categoryValue;
      }

      // 若仅返回逗号分隔的字符串且无对象数组，保持现状（无法构建列表项）
    } catch (e) {
      console.warn('[发文表单] 附件回显处理失败:', e);
    }
  }

  // 加载字典数据
  async function loadDictData() {
    try {
      const [urgencyRes, securityRes, publicAttrRes, sendToRes, docTypeRes, docCategoryRes, archiveCategoryRes, keepPeriodRes, docCatagoryRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'), // 注意：字典编码是 OADocUrgent，不是 OaDocUrgent
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocOpenProperty'),
        getDictionaryDataSelector('OaDocOutDoc'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocClass'),
        getDictionaryDataSelector('ArchiveCategory'),
        getDictionaryDataSelector('OaDocKeepperiod'),
        getDictionaryDataSelector('OaDocCatagory'),
      ]);

      // 缓急程度选项（从字典获取）
      urgencyOptions.value = urgencyRes?.data?.list || [];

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

      // 归档所属分类选项（从字典获取）
      archiveCategoryOptions.value = archiveCategoryRes?.data?.list || [];

      // 保管期限选项（从字典获取）
      keepPeriodOptions.value = keepPeriodRes?.data?.list || [];

      // 所属分类选项（从字典获取）
      docCatagoryOptions.value = docCatagoryRes?.data?.list || [];
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  // 加载公文模板列表
  async function loadTemplateList(docClassType?: string) {
    try {
      // 构建请求参数
      const params: any = { tempType: 2 };

      // 如果指定了公文类型，添加到请求参数中
      if (docClassType) {
        params.docClassType = docClassType;
      }

      templateOptions.value = [];

      const res = await getRedTempByTypeApi(params);
      if (res && res.code === 200 && Array.isArray(res.data)) {
        templateOptions.value = res.data;
        // 默认选中第一个模板
        if (res.data.length > 0 && !state.dataForm.templateId) {
          state.dataForm.templateId = res.data[0].id;
        } else if (res.data.length === 0) {
          // 如果没有匹配的模板，清空选择
          state.dataForm.templateId = undefined;
        }
      }
    } catch (error) {
      console.error('加载公文模板列表失败:', error);
    }
  }

  onMounted(() => {
    console.log('[DispatchForm] onMounted, config:', props.config);
    // 加载字典数据
    loadDictData();
    // 加载公文模板列表
    loadTemplateList();
    // 初始化表单
    init();

    // 主动测试 judgeShow
    setTimeout(() => {
      console.log('[DispatchForm] 测试 judgeShow 函数:');
      console.log('  bakStatus:', judgeShow('bakStatus'));
      console.log('  archivePeriodText:', judgeShow('archivePeriodText'));
      console.log('  archiveYear:', judgeShow('archiveYear'));
      console.log('  archiveCategoryText:', judgeShow('archiveCategoryText'));
      console.log('  fileNumber:', judgeShow('fileNumber'));
      console.log('  categoryName:', judgeShow('categoryName'));
    }, 500);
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

    .input-with-select {
      display: flex;
      align-items: center;
      gap: 8px;

      .flex-1 {
        flex: 1;
      }

      // 隐藏选人组件的标签列表，只显示按钮
      .select-btn-only {
        .tags {
          display: none;
        }

        > button {
          padding: 0 8px;
          height: auto;
        }
      }
    }
  }
</style>
