<template>
  <BasicPopup
    v-bind="$attrs"
    @register="registerPopup"
    :title="title"
    :width="1200"
    :showCancelBtn="mode === 'view'"
    :showOkBtn="mode === 'edit'"
    @ok="handleSubmit">
    <a-spin :spinning="loading">
      <a-form :colon="false" :labelCol="{ style: { width: '120px' } }" :model="dataForm" :rules="dataRule" ref="formRef" :disabled="mode === 'view'">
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
                show-search />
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

          <!-- 来文标题 -->
          <a-col :span="24">
            <a-form-item label="来文标题" name="docTitle">
              <a-textarea v-model:value="dataForm.docTitle" placeholder="请输入来文标题" :rows="2" />
            </a-form-item>
          </a-col>

          <!-- 摘要 -->
          <a-col :span="24">
            <a-form-item label="摘要" name="remark">
              <a-textarea v-model:value="dataForm.remark" placeholder="请输入摘要" :rows="3" />
            </a-form-item>
          </a-col>

          <!-- 正文上传 -->
          <a-col :span="24">
            <a-form-item label="正文" name="mainDoc">
              <FileManager
                v-model:value="contentFileList"
                :disabled="mode === 'view'"
                type="annex"
                :limit="1"
                :maxSize="50"
                accept=".ofd,.pdf,.doc,.docx"
                buttonText="上传正文"
                tipText="支持 PDF、Word、OFD 格式，文件大小不超过50MB，仅支持单个文件"
                :showPreview="true"
                :showDownload="true"
                :showDelete="mode !== 'view'"
                :showUploadButton="mode !== 'view'"
                :enableOfficePreview="true" />
            </a-form-item>
          </a-col>

          <!-- 附件上传 -->
          <a-col :span="24">
            <a-form-item label="附件" name="attachment">
              <FileManager
                v-model:value="attachmentFileList"
                :disabled="mode === 'view'"
                type="annex"
                :limit="10"
                :maxSize="50"
                buttonText="上传附件"
                tipText="支持所有类型文件，单个文件不超过50MB，最多上传10个"
                :showPreview="true"
                :showDownload="true"
                :showDelete="mode !== 'view'"
                :showUploadButton="mode !== 'view'"
                :enableOfficePreview="true" />
            </a-form-item>
          </a-col>

          <!-- 归档信息 -->
          <a-col :span="8">
            <a-form-item label="是否存档" name="bakStatus">
              <a-radio-group v-model:value="dataForm.bakStatus">
                <a-radio :value="1">是</a-radio>
                <a-radio :value="2">否</a-radio>
              </a-radio-group>
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="保管期限" name="docKeepperiod">
              <a-select
                disabled
                v-model:value="dataForm.docKeepperiod"
                placeholder="请选择保管期限"
                :options="keepPeriodOptions"
                :field-names="{ label: 'label', value: 'value' }" />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="归档年度" name="archiveYear">
              <a-select
                disabled
                v-model:value="dataForm.archiveYear"
                placeholder="请选择归档年度"
                :options="archiveYearOptions"
                :field-names="{ label: 'label', value: 'value' }" />
            </a-form-item>
          </a-col>

          <!-- 归档详细信息 -->
          <a-col :span="8">
            <a-form-item label="所属分类" name="docCatagory">
              <a-select
                disabled
                v-model:value="dataForm.docCatagory"
                placeholder="请选择所属分类"
                :options="categoryOptions"
                :field-names="{ label: 'label', value: 'value' }" />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="件号" name="fondsId">
              <a-input v-model:value="dataForm.fondsId" placeholder="自动生成" disabled />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="存档目录" name="docArchiveDirectory">
              <a-input
                v-model:value="dataForm.docArchiveDirectory"
                placeholder="请选择存档目录"
                readonly
                @click="handleSelectArchiveDirectory"
                :disabled="mode === 'view'">
                <template #suffix>
                  <span class="select-icon" v-if="mode !== 'view'">...</span>
                </template>
              </a-input>
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-spin>

    <!-- 归档目录选择弹窗 -->
    <ArchiveDirectorySelectModal doc-type="RECEIVE" @register="registerArchiveDirectoryModal" @select="handleArchiveDirectorySelect" />
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { ref, reactive, computed, watch } from 'vue';
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useUserStore } from '/@/store/modules/user';
  import { useModal } from '/@/components/Modal';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { getReceiptInfoApi, updateReceiptApi } from '/@/api/pub/document/receipt';
  import type { FormInstance } from 'ant-design-vue';
  import { FileManager } from '/@/components/FileManager';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';

  defineOptions({ name: 'ReceiptFormStandalone' });

  const emit = defineEmits(['success', 'register']);
  const { createMessage } = useMessage();
  const userStore = useUserStore();

  const loading = ref(false);
  const mode = ref<'view' | 'edit'>('view');
  const recordId = ref('');
  const formRef = ref<FormInstance>();

  const title = computed(() => {
    return mode.value === 'view' ? '查看公文' : '编辑公文';
  });

  // 表单数据
  const dataForm = reactive({
    id: '',
    docNumber: '', // 收文编号
    docUrgent: '', // 缓急程度
    docSecurity: '', // 密级
    docFromCompany: '', // 来文单位
    docNo: '', // 文件字号
    docType: '', // 文种
    docReceivetime: '', // 收文时间
    docUser: '', // 登记人
    docDuetime: '', // 办理期限
    docIdentifier: '办件', // 办阅件标识
    zbDept: '', // 主办科室
    xbDept: [] as string[], // 协办科室（多选）
    docClass: '', // 公文类型
    docCopies: undefined, // 来文份数
    docTotalnum: undefined, // 页数
    docTitle: '', // 来文标题
    remark: '', // 摘要
    mainDoc: '', // 正文文件ID
    contentFilePath: '', // 正文文件路径
    attachment: '', // 附件ID（逗号分隔）
    attachmentPath: '', // 附件路径（逗号分隔）
    attachments: [] as any[], // 附件数组（兼容格式）
    bakStatus: 2, // 是否存档（1是/2否）
    docKeepperiod: '', // 保管期限
    archiveYear: '', // 归档年度
    docCatagory: '', // 所属分类
    fondsId: '', // 件号
    docArchiveDirectory: '', // 存档目录
    docArchiveDirectoryId: '', // 存档目录ID
    docPrintnum: '', // 打印份数
    flowStatus: undefined, // 流程状态
  });

  // 表单验证规则
  const dataRule = {
    docNumber: [{ required: true, message: '请输入收文编号', trigger: 'blur' }],
    docUrgent: [{ required: true, message: '请选择缓急程度', trigger: 'change' }],
    docFromCompany: [{ required: true, message: '请选择来文单位', trigger: 'change' }],
    docType: [{ required: true, message: '请选择文种', trigger: 'change' }],
    docTitle: [{ required: true, message: '请输入来文标题', trigger: 'blur' }],
  };

  // 字典选项
  const urgencyOptions = ref([]);
  const securityOptions = ref([]);
  const docTypeOptions = ref([]);
  const fromUnitOptions = ref([]);
  const keepPeriodOptions = ref([]);
  const archiveYearOptions = ref([]);
  // 公文类型（硬编码）
  const docCategoryOptions = ref([
    { label: '行政发文', value: '行政发文' },
    { label: '党委发文', value: '党委发文' },
    { label: '行政办公室', value: '行政办公室' },
  ]);
  // 所属分类（从字典加载）
  const categoryOptions = ref([]);

  // 文件列表
  const contentFileList = ref<any[]>([]);
  const attachmentFileList = ref<any[]>([]);

  // 归档目录选择
  const [registerArchiveDirectoryModal, { openModal: openArchiveDirectoryModal }] = useModal();

  // 加载字典数据
  async function loadDictionaries() {
    try {
      const [urgentRes, securityRes, docTypeRes, fromUnitRes, keepPeriodRes, archiveYearRes, categoryRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocFromUnit'),
        getDictionaryDataSelector('OaDocKeepperiod'),
        getDictionaryDataSelector('OaDocArchiveYear'),
        getDictionaryDataSelector('OaDocCatagory'),
      ]);

      // 所有字典统一使用 enCode 作为 value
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
        docTypeRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      fromUnitOptions.value =
        fromUnitRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      keepPeriodOptions.value =
        keepPeriodRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      archiveYearOptions.value =
        archiveYearRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      categoryOptions.value =
        categoryRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      console.log('字典加载完成:', {
        urgency: urgencyOptions.value.length,
        security: securityOptions.value.length,
        docType: docTypeOptions.value.length,
        fromUnit: fromUnitOptions.value.length,
      });
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  const [registerPopup, { closePopup, getVisible }] = usePopupInner(async data => {
    console.log('[ReceiptFormStandalone] registerPopup triggered', data);
    // 重置表单
    formRef.value?.resetFields();
    contentFileList.value = [];
    attachmentFileList.value = [];

    mode.value = data.mode || 'view';
    recordId.value = data.id || data.record?.id || '';

    // 加载字典数据
    await loadDictionaries();

    console.log('[ReceiptFormStandalone] init', {
      mode: mode.value,
      recordId: recordId.value,
    });

    if (recordId.value) {
      console.log('[ReceiptFormStandalone] loading data', recordId.value);
      await loadData();
    } else {
      // 新建时初始化默认值
      const userInfo = userStore.getUserInfo;
      dataForm.docUser = userInfo?.userName || '';
    }
  });

  watch(
    () => getVisible?.value,
    visible => {
      console.log('[ReceiptFormStandalone] visible change', visible);
    },
    { immediate: true },
  );

  // 加载数据
  async function loadData() {
    try {
      loading.value = true;
      const res: any = await getReceiptInfoApi(recordId.value);

      if (res && typeof res === 'object') {
        const responseData = res.data || res;
        console.log('收文数据回显:', responseData);

        // 简化的字段直接赋值，兼容多种后端字段命名
        const simpleFields = [
          'id',
          'docIdentifier',
          'docType',
          'docCopies',
          'mainDoc',
          'contentFilePath',
          'attachment',
          'attachmentPath',
          'docPrintnum',
          'flowStatus',
        ];

        // 字段映射（支持后端不同的命名方式）
        const fieldMapping = {
          docNumber: responseData.docNumber || responseData.docNo,
          docUrgent: responseData.docUrgent || responseData.urgency,
          docSecurity: responseData.docSecurity || responseData.securityLevel,
          docFromCompany: responseData.docFromCompany || responseData.senderUnit,
          docNo: responseData.docNo || responseData.docUnit,
          docReceivetime: responseData.docReceivetime || responseData.receiveDate,
          docUser: responseData.docUser || responseData.registrar,
          docDuetime: responseData.docDuetime || responseData.handleDeadline,
          zbDept: responseData.zbDept || responseData.mainDepartment,
          docClass: responseData.docClass || responseData.docCategory,
          docTotalnum: responseData.docTotalnum || responseData.pageCount,
          docTitle: responseData.docTitle || responseData.title,
          remark: responseData.remark || responseData.content,
          bakStatus: responseData.bakStatus !== undefined ? responseData.bakStatus : responseData.isArchived,
          docKeepperiod: responseData.docKeepperiod || responseData.retentionPeriod,
          archiveYear: responseData.archiveYear || responseData.archiveDegree,
          docCatagory: responseData.docCatagory || responseData.category,
          fondsId: responseData.fondsId || responseData.fileNumber, // 兼容归档弹窗的 fileNumber 字段
          docArchiveDirectory: responseData.docArchiveDirectory || responseData.archivePath,
        };

        // 直接赋值简单字段
        simpleFields.forEach(field => {
          if (responseData[field] !== undefined && responseData[field] !== null) {
            (dataForm as any)[field] = responseData[field];
          }
        });

        // 使用字段映射填充表单
        Object.entries(fieldMapping).forEach(([formKey, value]) => {
          if (value !== undefined && value !== null) {
            (dataForm as any)[formKey] = value;
          }
        });

        // 特殊处理协办科室（需要转为数组）
        const xbDeptValue = responseData.xbDept || responseData.assistDepartment;
        if (xbDeptValue) {
          if (Array.isArray(xbDeptValue)) {
            dataForm.xbDept = xbDeptValue;
          } else if (typeof xbDeptValue === 'string' && xbDeptValue) {
            dataForm.xbDept = xbDeptValue.split(',').filter(Boolean);
          }
        }

        // 处理正文文件回显
        if (responseData.objMainDoc) {
          // 格式1: objMainDoc 对象（包含完整文件信息）
          const mainDocObj = responseData.objMainDoc;
          const filePath = mainDocObj.path + mainDocObj.fileName;
          const displayName = mainDocObj.originalFilename || mainDocObj.fileName;
          contentFileList.value = [
            {
              fileId: mainDocObj.id,
              name: displayName, // 必须字段
              fileName: displayName,
              filePath: filePath,
              fileExtension: mainDocObj.ext,
            },
          ];
          // 同步到 dataForm
          dataForm.mainDoc = mainDocObj.id;
          dataForm.contentFilePath = filePath;
        } else if (responseData.mainDoc && responseData.contentFilePath) {
          // 格式2: mainDoc 和 contentFilePath 字段
          const displayName = responseData.contentFilePath.split('/').pop() || '正文文件';
          contentFileList.value = [
            {
              fileId: responseData.mainDoc,
              name: displayName, // 必须字段
              fileName: displayName,
              filePath: responseData.contentFilePath,
              fileExtension: responseData.contentFilePath.split('.').pop() || '',
            },
          ];
          // 同步到 dataForm
          dataForm.mainDoc = responseData.mainDoc;
          dataForm.contentFilePath = responseData.contentFilePath;
        }

        // 处理附件回显 - 兼容多种格式
        if (responseData.objAttachment && Array.isArray(responseData.objAttachment)) {
          // 格式1: objAttachment 对象数组（包含完整文件信息）
          attachmentFileList.value = responseData.objAttachment.map((item: any) => {
            const displayName = item.originalFilename || item.fileName;
            return {
              fileId: item.id,
              name: displayName, // 必须字段
              fileName: displayName,
              filePath: item.path + item.fileName,
              fileExtension: item.ext,
            };
          });
          // 同步到 dataForm
          dataForm.attachment = responseData.objAttachment.map((item: any) => item.id).join(',');
          dataForm.attachmentPath = responseData.objAttachment.map((item: any) => item.path + item.fileName).join(',');
        } else if (responseData.attachment && responseData.attachmentPath) {
          // 格式2: attachment 和 attachmentPath 字段（逗号分隔的字符串）
          const attachmentIds = responseData.attachment.split(',').filter(Boolean);
          const attachmentPaths = responseData.attachmentPath.split(',').filter(Boolean);
          attachmentFileList.value = attachmentIds.map((id, index) => {
            const displayName = (attachmentPaths[index] || '').split('/').pop() || `附件${index + 1}`;
            return {
              fileId: id,
              name: displayName, // 必须字段
              fileName: displayName,
              filePath: attachmentPaths[index] || '',
              fileExtension: (attachmentPaths[index] || '').split('.').pop() || '',
            };
          });
          // 同步到 dataForm
          dataForm.attachment = responseData.attachment;
          dataForm.attachmentPath = responseData.attachmentPath;
        } else if (responseData.attachments) {
          // 格式3: attachments 字段（数组或JSON字符串）
          if (Array.isArray(responseData.attachments)) {
            // 确保每个文件项都有name字段
            attachmentFileList.value = responseData.attachments.map((item: any) => ({
              ...item,
              name: item.name || item.fileName || item.filePath?.split('/').pop() || '附件',
            }));
            // 同步到 dataForm
            if (responseData.attachments.length > 0) {
              dataForm.attachment = responseData.attachments.map((item: any) => item.fileId).join(',');
              dataForm.attachmentPath = responseData.attachments.map((item: any) => item.filePath).join(',');
            }
          } else if (typeof responseData.attachments === 'string') {
            try {
              const parsed = JSON.parse(responseData.attachments);
              if (Array.isArray(parsed)) {
                // 确保每个文件项都有name字段
                attachmentFileList.value = parsed.map((item: any) => ({
                  ...item,
                  name: item.name || item.fileName || item.filePath?.split('/').pop() || '附件',
                }));
                // 同步到 dataForm
                if (parsed.length > 0) {
                  dataForm.attachment = parsed.map((item: any) => item.fileId).join(',');
                  dataForm.attachmentPath = parsed.map((item: any) => item.filePath).join(',');
                }
              } else {
                attachmentFileList.value = [];
              }
            } catch {
              attachmentFileList.value = [];
            }
          }
        }
      }
    } catch (error: any) {
      createMessage.error(error.message || '加载数据失败');
    } finally {
      loading.value = false;
    }
  }

  // 打开归档目录选择弹窗
  function handleSelectArchiveDirectory() {
    if (mode.value === 'view') return;
    openArchiveDirectoryModal(true, {
      type: 'RECEIVE',
      selectedId: dataForm.docArchiveDirectoryId,
    });
  }

  // 归档目录选择回调
  function handleArchiveDirectorySelect(data: any) {
    dataForm.docArchiveDirectoryId = data.id;
    dataForm.docArchiveDirectory = data.path || data.name;
  }

  /**
   * 生成件号
   * 规则：年度enCode-保管期限enCode-所属分类enCode
   * 例如：25-10-03
   * 直接使用字典的enCode值拼接
   */
  function generateArchiveNo() {
    const { archiveYear, docKeepperiod, docCatagory } = dataForm;
    
    // 如果任一必需字段为空，则不生成
    if (!archiveYear || !docKeepperiod || !docCatagory) {
      dataForm.fondsId = '';
      return;
    }

    // 直接使用 enCode 值拼接件号
    dataForm.fondsId = `${archiveYear}-${docKeepperiod}-${docCatagory}`;
  }

  // 监听归档相关字段变化，自动生成件号
  watch(
    () => [dataForm.archiveYear, dataForm.docKeepperiod, dataForm.docCatagory],
    () => {
      generateArchiveNo();
    },
    { deep: true },
  );

  // 提交表单
  async function handleSubmit() {
    try {
      await formRef.value?.validate();

      loading.value = true;

      // 字段映射：表单字段名 -> 后端字段名
      const submitData: any = {
        id: dataForm.id,
        docNo: dataForm.docNumber, // 收文编号（前端 docNumber -> 后端 docNo）
        urgency: dataForm.docUrgent, // 缓急程度
        securityLevel: dataForm.docSecurity, // 密级
        senderUnit: dataForm.docFromCompany, // 来文单位
        docUnit: dataForm.docNo, // 文件字号（前端 docNo -> 后端 docUnit）
        docType: dataForm.docType, // 文种
        receiveDate: dataForm.docReceivetime, // 收文时间
        registrar: dataForm.docUser, // 登记人
        handleDeadline: dataForm.docDuetime, // 办理期限
        docIdentifier: dataForm.docIdentifier, // 办阅件标识
        mainDepartment: dataForm.zbDept, // 主办科室
        assistDepartment: Array.isArray(dataForm.xbDept) ? dataForm.xbDept.join(',') : dataForm.xbDept, // 协办科室
        docCategory: dataForm.docClass, // 公文类型
        docCopies: dataForm.docCopies, // 来文份数
        pageCount: dataForm.docTotalnum, // 页数
        title: dataForm.docTitle, // 来文标题
        content: dataForm.remark, // 摘要
        isArchived: dataForm.bakStatus, // 是否存档
        docKeepperiod: dataForm.docKeepperiod, // 保管期限
        archiveDegree: dataForm.archiveYear, // 归档年度
        docCatagory: dataForm.docCatagory, // 所属分类
        fileNumber: dataForm.fondsId, // 件号（后端字段名是 fileNumber，前端是 fondsId）
        archivePath: dataForm.docArchiveDirectory, // 存档目录
      };

      // 处理正文文件
      if (contentFileList.value && contentFileList.value.length > 0) {
        submitData.mainDoc = contentFileList.value[0].fileId;
        submitData.contentFilePath = contentFileList.value[0].filePath;
      }

      // 处理附件
      if (attachmentFileList.value && attachmentFileList.value.length > 0) {
        submitData.attachment = attachmentFileList.value.map(file => file.fileId).join(',');
        submitData.attachmentPath = attachmentFileList.value.map(file => file.filePath).join(',');
      }

      console.log('提交数据:', submitData);

      // 调用更新接口（第一个参数是 ID，第二个参数是数据）
      await updateReceiptApi(recordId.value, submitData);

      createMessage.success('保存成功');
      closePopup();
      emit('success');
    } catch (error: any) {
      if (error.errorFields) {
        createMessage.warning('请完善表单信息');
      } else {
        createMessage.error(error.message || '保存失败');
      }
    } finally {
      loading.value = false;
    }
  }
</script>

<style lang="less" scoped>
  .select-icon {
    cursor: pointer;
  }
</style>
