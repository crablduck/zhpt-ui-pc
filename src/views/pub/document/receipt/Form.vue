<template>
  <div class="flow-form">
    <a-form :colon="false" :labelCol="{ style: { width: '120px' } }" :model="dataForm" :rules="dataRule" ref="formRef" :disabled="config.disabled">
      <a-row :gutter="16">
        <!-- 第一行：基本信息 -->
        <a-col :span="8">
          <a-form-item label="收文编号" name="docNumber">
            <a-input v-model:value="dataForm.docNumber" placeholder="请输入收文编号" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="缓急程度" name="docUrgent">
            <a-select
              v-model:value="dataForm.docUrgent"
              placeholder="请选择缓急程度"
              :options="urgencyOptions"
              :field-names="{ label: 'label', value: 'value' }" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="密级" name="docSecurity">
            <a-select
              v-model:value="dataForm.docSecurity"
              placeholder="请选择密级"
              :options="securityOptions"
              :field-names="{ label: 'label', value: 'value' }" />
          </a-form-item>
        </a-col>

        <!-- 第二行：来文信息 -->
        <a-col :span="8">
          <a-form-item label="来文单位" name="docFromCompany">
            <a-select
              v-model:value="dataForm.docFromCompany"
              placeholder="请选择来文单位"
              :options="fromUnitOptions"
              :field-names="{ label: 'label', value: 'value' }"
              show-search
              :filter-option="filterOption" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="文件字号" name="docNo">
            <a-input v-model:value="dataForm.docNo" placeholder="请输入文件字号" />
          </a-form-item>
        </a-col>

        <!-- 第三行：文件信息 -->
        <a-col :span="8">
          <a-form-item label="文种" name="docType">
            <a-select v-model:value="dataForm.docType" placeholder="请选择文种" :options="docTypeOptions" :field-names="{ label: 'label', value: 'value' }" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="收文时间" name="docReceivetime">
            <zhpt-date-picker v-model:value="dataForm.docReceivetime" format="YYYY-MM-DD HH:mm:ss" placeholder="请选择收文时间" />
          </a-form-item>
        </a-col>

        <!-- 第四行：登记信息 -->
        <a-col :span="8">
          <a-form-item label="登记人" name="docUser">
            <a-input v-model:value="dataForm.docUser" placeholder="自动获取当前用户" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="办理期限" name="docDuetime">
            <zhpt-date-picker v-model:value="dataForm.docDuetime" format="YYYY-MM-DD HH:mm:ss" placeholder="请选择办理期限" />
          </a-form-item>
        </a-col>

        <!-- 第五行：分类信息 -->
        <a-col :span="8">
          <a-form-item label="办阅件标识" name="docIdentifier">
            <a-radio-group v-model:value="dataForm.docIdentifier">
              <a-radio value="办件">办件</a-radio>
              <a-radio value="阅件">阅件</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="主办科室" name="zbDept">
            <zhpt-dep-select v-model:value="dataForm.zbDept" placeholder="请选择主办科室" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="协办科室" name="xbDept">
            <zhpt-dep-select v-model:value="dataForm.xbDept" placeholder="请选择协办科室" :multiple="true" />
          </a-form-item>
        </a-col>

        <!-- 第六行：公文信息 -->
        <a-col :span="8">
          <a-form-item label="公文类型" name="docClass">
            <a-select v-model:value="dataForm.docClass" placeholder="请选择公文类型" :options="docCategoryOptions" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="来文份数" name="docCopies">
            <a-input-number v-model:value="dataForm.docCopies" placeholder="请输入来文份数" :min="0" style="width: 100%" />
          </a-form-item>
        </a-col>

        <a-col :span="8">
          <a-form-item label="页数" name="docTotalnum">
            <a-input-number v-model:value="dataForm.docTotalnum" placeholder="请输入页数" :min="0" style="width: 100%" />
          </a-form-item>
        </a-col>

        <!-- 第七行：归档信息 -->

        <!-- 来文标题 -->
        <a-col :span="24">
          <a-form-item label="来文标题" name="docTitle">
            <zhpt-textarea v-model:value="dataForm.docTitle" placeholder="请输入来文标题" :rows="2" />
          </a-form-item>
        </a-col>

        <!-- 摘要 -->
        <a-col :span="24">
          <a-form-item label="摘要" name="remark">
            <zhpt-textarea v-model:value="dataForm.remark" placeholder="请输入摘要" :rows="3" />
          </a-form-item>
        </a-col>

        <!-- 正文上传 -->
        <a-col :span="24">
          <a-form-item label="正文" name="mainDoc">
            <FileManager
              v-model:value="contentFileList"
              type="annex"
              :limit="1"
              :maxSize="50"
              accept=".ofd,.pdf,.doc,.docx"
              buttonText="上传正文"
              tipText="支持 PDF、Word、OFD 格式，文件大小不超过50MB，仅支持单个文件"
              :showPreview="mainDocPermission.preview"
              :showDownload="mainDocPermission.download"
              :showDelete="mainDocPermission.write"
              :showUploadButton="mainDocPermission.write"
              :showRename="mainDocPermission.rename"
              :showEdit="mainDocPermission.edit"
              :previewWatermark="mainDocPermission.previewWatermark"
              :enableOfficePreview="true"
              :disabled="!mainDocPermission.write" />
          </a-form-item>
        </a-col>

        <!-- 附件上传 -->
        <a-col :span="24">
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
              :showRename="attachmentPermission.rename"
              :showEdit="attachmentPermission.edit"
              :previewWatermark="attachmentPermission.previewWatermark"
              :enableOfficePreview="true"
              :disabled="!attachmentPermission.write" />
          </a-form-item>
        </a-col>

        <a-col :span="8" v-if="judgeShow('bakStatus')">
          <a-form-item label="是否存档" name="bakStatus">
            <a-radio-group v-model:value="dataForm.bakStatus" disabled>
              <a-radio :value="1">是</a-radio>
              <a-radio :value="2">否</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>

        <a-col :span="8" v-if="judgeShow('docKeepperiod')">
          <a-form-item label="保管期限" name="docKeepperiod">
            <a-select
              disabled
              v-model:value="dataForm.docKeepperiod"
              placeholder="请选择保管期限"
              :options="retentionPeriodOptions"
              :field-names="{ label: 'label', value: 'value' }" />
          </a-form-item>
        </a-col>

        <a-col :span="8" v-if="judgeShow('archiveYear')">
          <a-form-item label="归档年度" name="archiveYear">
            <a-select
              disabled
              v-model:value="dataForm.archiveYear"
              placeholder="请选择归档年度"
              :options="archiveYearOptions"
              :field-names="{ label: 'label', value: 'value' }" />
          </a-form-item>
        </a-col>

        <!-- 第八行：归档详细信息 -->
        <a-col :span="8" v-if="judgeShow('docCatagory')">
          <a-form-item label="所属分类" name="docCatagory">
            <a-select
              disabled
              v-model:value="dataForm.docCatagory"
              placeholder="请选择所属分类"
              :options="categoryOptions"
              :field-names="{ label: 'label', value: 'value' }" />
          </a-form-item>
        </a-col>

        <a-col :span="8" v-if="judgeShow('fileNo')">
          <a-form-item label="件号" name="fileNo">
            <a-input v-model:value="dataForm.fileNo" placeholder="自动生成" disabled />
          </a-form-item>
        </a-col>

        <a-col :span="8" v-if="judgeShow('docArchiveDirectory')">
          <a-form-item label="存档目录" name="docArchiveDirectory">
            <a-input v-model:value="dataForm.docArchiveDirectory" placeholder="请选择存档目录" readonly @click="handleSelectArchiveDirectory" disabled>
              <template #suffix>
                <span class="select-icon" v-if="!config.disabled">...</span>
              </template>
            </a-input>
          </a-form-item>
        </a-col>
      </a-row>
    </a-form>

    <!-- 归档目录选择弹窗 -->
    <ArchiveDirectorySelectModal doc-type="RECEIVE" @register="registerArchiveDirectoryModal" @select="handleArchiveDirectorySelect" />
  </div>
</template>

<script lang="ts" setup>
  import { reactive, toRefs, onMounted, ref, unref, watch, computed } from 'vue';
  import { useFlowForm } from '/@/views/workFlow/workFlowForm/hooks/useFlowForm';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { getReceiptDocNumApi } from '/@/api/pub/document/receipt';
  import { FileManager } from '/@/components/FileManager';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';
  import { useModal } from '/@/components/Modal';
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

  const state = reactive<State>({
    dataForm: {
      flowId: '',
      id: '',
      billNo: '',
      flowTitle: '',
      flowUrgent: 1,
      docNumber: '',
      docUrgent: undefined,
      docSecurity: undefined,
      docFromCompany: '',
      docNo: '',
      docType: undefined,
      docReceivetime: undefined,
      docUser: '',
      docDuetime: undefined,
      docIdentifier: '办件',
      zbDept: undefined,
      xbDept: undefined,
      docClass: undefined,
      docCopies: undefined,
      docTotalnum: undefined,
      bakStatus: 2,
      docTitle: '',
      remark: '',
      docKeepperiod: undefined,
      archiveYear: undefined,
      docCatagory: undefined,
      fileNo: '',
      docArchiveDirectory: '',
      flowStatus: 0,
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

  const { init, judgeShow: originalJudgeShow, getUserInfo, dataFormSubmit, getFilePermission } = useFlowForm({
    config: props.config,
    selfState: state,
    emit,
    formRef,
    selfInit,
    selfGetInfo,
    beforeSubmit,
  });

  // 获取正文和附件的权限配置
  const mainDocPermission = computed(() => getFilePermission('mainDoc'));
  const attachmentPermission = computed(() => getFilePermission('attachment'));

  // 包装 judgeShow 函数，添加日志
  function judgeShow(fieldName: string): boolean {
    const result = originalJudgeShow(fieldName);
    console.log(`[ReceiptForm] judgeShow('${fieldName}') = ${result}`, {
      config: props.config,
      formOperates: props.config?.formOperates,
    });
    return result;
  }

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

  // 重新生成收文编号（当提交时发现编号重复时调用）
  async function regenerateDocNumber() {
    try {
      const res = await getReceiptDocNumApi();
      if (res && res.code === 200 && res.msg) {
        state.dataForm.docNumber = res.msg;
        return { success: true, docNumber: res.msg };
      }
      return { success: false, message: '获取收文编号失败' };
    } catch (error) {
      console.error('重新生成收文编号失败:', error);
      return { success: false, message: '重新生成收文编号失败' };
    }
  }

  // 暴露填充方法供外部调用
  defineExpose({ dataFormSubmit, fillFormWithOcrData, regenerateDocNumber });

  // 归档目录选择
  const [registerArchiveDirectoryModal, { openModal: openArchiveDirectoryModal }] = useModal();
  const archiveDirectoryId = ref(''); // 存储选中的归档目录ID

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
      const [urgentRes, securityRes, typeRes, fromUnitRes, retentionRes, archiveYearRes, categoryRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocFromUnit'),
        getDictionaryDataSelector('OaDocKeepperiod'),
        getDictionaryDataSelector('OaDocArchiveYear'),
        getDictionaryDataSelector('OaDocCatagory'),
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

  // 监听正文文件上传，自动填充标题
  watch(
    () => state.contentFileList,
    newList => {
      // 仅当标题为空且有文件时自动填充
      if (newList && newList.length > 0 && !state.dataForm.docTitle) {
        const firstFile = newList[0];
        const fileName = firstFile.fileName || firstFile.name || '';
        if (fileName) {
          // 去掉文件扩展名
          const titleWithoutExt = fileName.replace(/\.[^/.]+$/, '');
          state.dataForm.docTitle = titleWithoutExt;
          state.dataForm.flowTitle = titleWithoutExt;
        }
      }
    },
    { deep: true },
  );

  onMounted(() => {
    console.log('[ReceiptForm] onMounted, config:', props.config);
    // 加载字典数据
    loadDictData();
    // 初始化表单
    init();

    // 主动测试 judgeShow
    setTimeout(() => {
      console.log('[ReceiptForm] 测试 judgeShow 函数:');
      console.log('  bakStatus:', judgeShow('bakStatus'));
      console.log('  docKeepperiod:', judgeShow('docKeepperiod'));
      console.log('  archiveYear:', judgeShow('archiveYear'));
      console.log('  docCatagory:', judgeShow('docCatagory'));
      console.log('  fileNo:', judgeShow('fileNo'));
      console.log('  docArchiveDirectory:', judgeShow('docArchiveDirectory'));
    }, 500);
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
