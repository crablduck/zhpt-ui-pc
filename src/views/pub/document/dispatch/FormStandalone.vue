<template>
  <BasicPopup
    v-bind="$attrs"
    @register="registerPopup"
    :title="title"
    :width="1200"
    :showCancelBtn="mode === 'view'"
    :showOkBtn="mode === 'edit' || mode === 'add'"
    @ok="handleSubmit">
    <a-spin :spinning="loading">
      <a-form :colon="false" :labelCol="{ style: { width: '120px' } }" :model="dataForm" :rules="dataRule" ref="formRef" :disabled="mode === 'view'">
        <!-- 非OA模式下所有字段可编辑（无流程状态限制） -->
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

          <!-- 第二行：公开属性和发往 -->
          <a-col :span="8">
            <a-form-item label="公开属性" name="openProperty">
              <a-select
                v-model:value="dataForm.openProperty"
                placeholder="请选择公开属性"
                :options="publicAttributeOptions"
                :field-names="{ label: 'label', value: 'value' }" />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="发往" name="outDoc">
              <a-select v-model:value="dataForm.outDoc" placeholder="请选择发往" :options="sendToOptions" :field-names="{ label: 'label', value: 'value' }" />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="文种" name="docType">
              <a-select v-model:value="dataForm.docType" placeholder="请选择文种" :options="docTypeOptions" :field-names="{ label: 'label', value: 'value' }" />
            </a-form-item>
          </a-col>

          <!-- 第三行：公文类型和拟稿信息 -->
          <a-col :span="8">
            <a-form-item label="公文类型" name="docClass">
              <a-select
                v-model:value="dataForm.docClass"
                placeholder="请选择公文类型"
                :options="docCategoryOptions"
                :field-names="{ label: 'label', value: 'value' }"
                @change="handleDocClassChange" />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="拟稿部门" name="docDept">
              <zhpt-dep-select v-model:value="dataForm.docDept" placeholder="请选择拟稿部门" @change="handleDeptChange" />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="拟稿人" name="docUserName">
              <a-input v-model:value="dataForm.docUserName" placeholder="拟稿人" :disabled="true" />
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

          <!-- 公文内容部分 -->
          <a-col :span="24">
            <div style="font-weight: bold; margin: 16px 0">公文内容</div>
          </a-col>

          <!-- 公文模板 - 仅新建时显示 -->
          <a-col v-if="!recordId" :span="24">
            <a-form-item label="公文模板" name="templateId">
              <a-select
                v-model:value="dataForm.templateId"
                placeholder="请选择公文模板"
                :options="templateOptions"
                :field-names="{ label: 'headerName', value: 'id' }"
                allow-clear />
            </a-form-item>
          </a-col>

          <a-col :span="24">
            <a-form-item label="标题" name="docTitle">
              <a-input v-model:value="dataForm.docTitle" placeholder="请输入公文标题" />
            </a-form-item>
          </a-col>

          <a-col :span="24">
            <a-form-item label="主送" name="docSendto">
              <div class="input-with-select">
                <a-input v-model:value="dataForm.docSendto" placeholder="请输入主送单位" class="flex-1" />
                <zhpt-users-select
                  v-model:value="sendtoSelectedIds"
                  :multiple="true"
                  selectType="all"
                  buttonType="button"
                  modalTitle="选择主送"
                  :disabled="mode === 'view'"
                  class="select-btn-only"
                  @change="handleSendtoChange" />
              </div>
            </a-form-item>
          </a-col>

          <a-col :span="24">
            <a-form-item label="抄送" name="docCopyto">
              <div class="input-with-select">
                <a-input v-model:value="dataForm.docCopyto" placeholder="请输入抄送单位" class="flex-1" />
                <zhpt-users-select
                  v-model:value="copytoSelectedIds"
                  :multiple="true"
                  selectType="all"
                  buttonType="button"
                  modalTitle="选择抄送"
                  :disabled="mode === 'view'"
                  class="select-btn-only"
                  @change="handleCopytoChange" />
              </div>
            </a-form-item>
          </a-col>

          <a-col :span="24">
            <a-form-item label="正文">
              <a-button type="primary" @click="handleContentClick">
                <template v-if="mode === 'view'">
                  <Icon icon="ant-design:eye-outlined" />
                  查看正文
                </template>
                <template v-else>
                  {{ dataForm.redheadDocUrl || dataForm.approveDocUrl ? '编辑正文' : '创建正文' }}
                </template>
              </a-button>
              <span v-if="dataForm.redheadDocUrl || dataForm.approveDocUrl" style="margin-left: 8px; color: #52c41a">
                <Icon icon="ant-design:check-circle-filled" />
                {{ dataForm.redheadDocUrl ? '正文已套红' : '正文已创建' }}
              </span>
            </a-form-item>
          </a-col>

          <!-- 附件 -->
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

          <!-- 参阅文件 -->
          <a-col :span="24">
            <a-form-item label="参阅文件" name="seeMaterials">
              <FileManager
                v-model:value="referenceFileList"
                :disabled="mode === 'view'"
                type="annex"
                :limit="10"
                :maxSize="50"
                buttonText="上传参阅文件"
                tipText="支持所有类型文件，单个文件不超过50MB，最多上传10个"
                :showPreview="true"
                :showDownload="true"
                :showDelete="mode !== 'view'"
                :showUploadButton="mode !== 'view'"
                :enableOfficePreview="true" />
            </a-form-item>
          </a-col>

          <!-- 联系信息 -->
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
          <a-col :span="8">
            <a-form-item label="是否存档" name="bakStatus">
              <a-radio-group v-model:value="dataForm.bakStatus" disabled>
                <a-radio :value="1">是</a-radio>
                <a-radio :value="2">否</a-radio>
              </a-radio-group>
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="保管期限" name="archivePeriodText">
              <a-input v-model:value="dataForm.archivePeriodText" placeholder="-" disabled />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="归档年度" name="archiveYear">
              <a-input v-model:value="dataForm.archiveYear" placeholder="-" disabled />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="所属分类" name="archiveCategoryText">
              <a-input v-model:value="dataForm.archiveCategoryText" placeholder="-" disabled />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="件号" name="fileNumber">
              <a-input v-model:value="dataForm.fileNumber" placeholder="-" disabled />
            </a-form-item>
          </a-col>
          <a-col :span="8">
            <a-form-item label="存档目录" name="categoryName">
              <a-input v-model:value="dataForm.categoryName" placeholder="请选择存档目录" readonly @click="handleSelectArchiveDirectory" disabled>
                <template #suffix>
                  <span class="select-icon" v-if="mode !== 'view'">...</span>
                </template>
              </a-input>
            </a-form-item>
          </a-col>
          <!-- 备注 -->
          <a-col :span="24">
            <a-form-item label="备注" name="remark">
              <a-textarea v-model:value="dataForm.remark" placeholder="请输入备注" :rows="4" :maxlength="500" show-count />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-spin>

    <!-- 福昕编辑器 -->
    <FoxitDocEditor
      ref="foxitEditorRef"
      :showDownload="true"
      :showTrackChange="true"
      :showDocAssistant="true"
      :showMinimize="false"
      @save="handleDocSave"
    />

    <!-- 归档目录选择弹窗 -->
    <ArchiveDirectorySelectModal doc-type="DISPATCH" @register="registerArchiveDirectoryModal" @select="handleArchiveDirectorySelect" />
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { ref, reactive, computed, watch } from 'vue';
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useUserStore } from '/@/store/modules/user';
  import { useModal } from '/@/components/Modal';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { getDispatchInfoApi, updateDispatchApi } from '/@/api/pub/document/dispatch';
  import { 
    getNonOADispatchInfoApi, 
    createNonOADispatchApi, 
    updateNonOADispatchApi 
  } from '/@/api/pub/document/dispatchNonOA';
  import { getRedTempByTypeApi } from '/@/api/pub/document/redTemp';
  import type { FormInstance } from 'ant-design-vue';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import { FileManager } from '/@/components/FileManager';
  import { Icon } from '/@/components/Icon';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';

  defineOptions({ name: 'DispatchFormStandalone' });

  // Props定义
  const props = defineProps<{
    isNonOA?: boolean;
  }>();

  const emit = defineEmits(['success', 'register']);
  const { createMessage } = useMessage();
  const userStore = useUserStore();

  const loading = ref(false);
  const mode = ref<'view' | 'edit' | 'add'>('view');
  const recordId = ref('');
  const isNonOAMode = ref(false); // 是否为非OA模式
  const formRef = ref<FormInstance>();
  const foxitEditorRef = ref();
  const fileManagerRef = ref();

  // 主送/抄送选择相关
  const sendtoSelectedIds = ref<string[]>([]);
  const copytoSelectedIds = ref<string[]>([]);

  const title = computed(() => {
    if (isNonOAMode.value) {
      if (mode.value === 'add') return '发文登记';
      if (mode.value === 'edit') return '编辑发文';
      return '查看发文';
    }
    return mode.value === 'view' ? '查看公文' : '编辑公文';
  });

  // 表单数据
  const dataForm = reactive({
    id: '',
    docNo: '',
    docUrgent: '',
    docSecurity: '',
    openProperty: '',
    outDoc: '',
    docType: '',
    docClass: '',
    docDept: '',
    docDeptName: '',
    docUserName: '',
    docTime: '',
    docDuetime: '',
    docTitle: '',
    docSendto: '', // 主送
    docCopyto: '', // 抄送
    content: '', // 正文内容描述
    approveDocUrl: '', // 正文文件路径
    redheadDocUrl: '', // 套红后的正文文件路径
    templateId: '', // 公文模板ID
    attachment: '', // 附件ID列表（逗号分隔）
    seeMaterials: '', // 参阅文件ID列表（逗号分隔）
    linkPhone: '', // 联系电话
    docPrintnum: undefined, // 打印份数
    docTotalnum: undefined, // 总页数
    categoryName: '', // 存档目录名称
    categoryId: '', // 存档目录ID
    // 归档详细信息（只读显示）
    archiveYear: '',
    archivePeriodText: '',
    bakStatus: '',
    archiveCategoryText: '',
    fileNumber: '',
    remark: '',
  });

  // 表单验证规则
  const dataRule = {
    docTitle: [{ required: true, message: '请输入公文标题', trigger: 'blur' }],
    docUrgent: [{ required: true, message: '请选择缓急程度', trigger: 'change' }],
    docDept: [{ required: true, message: '请选择拟稿部门', trigger: 'change' }],
    docTime: [{ required: true, message: '请选择拟稿日期', trigger: 'change' }],
  };

  // 字典选项
  const urgencyOptions = ref([]);
  const securityOptions = ref([]);
  const publicAttributeOptions = ref([]);
  const sendToOptions = ref([]);
  const docTypeOptions = ref([]);
  const docCategoryOptions = ref([]);
  const archiveCategoryOptions = ref<any[]>([]); // 归档所属分类
  const keepPeriodOptions = ref<any[]>([]); // 保管期限 - OaDocKeepperiod
  const docCatagoryOptions = ref<any[]>([]); // 所属分类 - OaDocCatagory
  const templateOptions = ref<any[]>([]); // 公文模板列表

  // 附件和参阅文件列表（用于 FileManager 组件显示）
  const attachmentFileList = ref<any[]>([]);
  const referenceFileList = ref<any[]>([]);

  // 归档目录选择
  const [registerArchiveDirectoryModal, { openModal: openArchiveDirectoryModal }] = useModal();

  // 加载字典数据
  async function loadDictionaries() {
    try {
      const [urgentRes, securityRes, publicAttrRes, sendToRes, docTypeRes, docCategoryRes, archiveCategoryRes, keepPeriodRes, docCatagoryRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocOpenProperty'),
        getDictionaryDataSelector('OaDocOutDoc'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocClass'),
        getDictionaryDataSelector('ArchiveCategory'),
        getDictionaryDataSelector('OaDocKeepperiod'),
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

      publicAttributeOptions.value =
        publicAttrRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      sendToOptions.value =
        sendToRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      docTypeOptions.value =
        docTypeRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      docCategoryOptions.value =
        docCategoryRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      archiveCategoryOptions.value =
        archiveCategoryRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      keepPeriodOptions.value =
        keepPeriodRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];

      docCatagoryOptions.value =
        docCatagoryRes?.data?.list?.map((item: any) => ({
          label: item.fullName,
          value: item.enCode,
        })) || [];
    } catch (error) {
      console.error('加载字典数据失败:', error);
    }
  }

  // 加载公文模板列表
  async function loadTemplateList(docClassType?: string) {
    try {
      const params: any = { tempType: 2 };
      if (docClassType) {
        params.docClassType = docClassType;
      }

      templateOptions.value = [];
      const res: any = await getRedTempByTypeApi(params);
      if (res && res.code === 200 && Array.isArray(res.data)) {
        templateOptions.value = res.data;
      }
    } catch (error) {
      console.error('加载公文模板列表失败:', error);
    }
  }

  // 处理公文类型变化
  function handleDocClassChange(value: string) {
    dataForm.templateId = '';
    loadTemplateList(value);
  }

  // 处理部门变化
  function handleDeptChange(value: string, option: any) {
    dataForm.docDept = value;
    dataForm.docDeptName = option?.label || option?.fullName || '';
    console.log('部门已选择:', { id: value, name: dataForm.docDeptName });
  }

  // 主送选择变化 - 直接追加到输入框
  function handleSendtoChange(ids: string[], users: any[]) {
    const names = (users || []).map((u) => u.realName || u.fullName).filter(Boolean).join(',');
    if (names) {
      dataForm.docSendto = dataForm.docSendto ? `${dataForm.docSendto},${names}` : names;
    }
    // 清空选择，允许下次继续选择
    sendtoSelectedIds.value = [];
  }

  // 抄送选择变化 - 直接追加到输入框
  function handleCopytoChange(ids: string[], users: any[]) {
    const names = (users || []).map((u) => u.realName || u.fullName).filter(Boolean).join(',');
    if (names) {
      dataForm.docCopyto = dataForm.docCopyto ? `${dataForm.docCopyto},${names}` : names;
    }
    // 清空选择，允许下次继续选择
    copytoSelectedIds.value = [];
  }

  // 监听附件列表变化，同步到 dataForm.attachment（逗号分隔的ID字符串）
  watch(
    attachmentFileList,
    (list: any[]) => {
      const ids = (list || []).map((f: any) => f.fileId || f.id).filter(Boolean);
      dataForm.attachment = ids.join(',');
    },
    { deep: true },
  );

  // 监听参阅文件列表变化，同步到 dataForm.seeMaterials（逗号分隔的ID字符串）
  watch(
    referenceFileList,
    (list: any[]) => {
      const ids = (list || []).map((f: any) => f.fileId || f.id).filter(Boolean);
      dataForm.seeMaterials = ids.join(',');
    },
    { deep: true },
  );

  const [registerPopup, { closePopup, getVisible }] = usePopupInner(async data => {
    console.log('[DispatchFormStandalone] registerPopup triggered', data);
    // 重置表单
    formRef.value?.resetFields();
    attachmentFileList.value = [];
    referenceFileList.value = [];

    // 重置表单数据
    Object.keys(dataForm).forEach(key => {
      if (key === 'docPrintnum' || key === 'docTotalnum') {
        (dataForm as any)[key] = undefined;
      } else {
        (dataForm as any)[key] = '';
      }
    });

    mode.value = data.mode || 'view';
    recordId.value = data.id || data.record?.id || '';
    isNonOAMode.value = data.isNonOA || props.isNonOA || false;

    console.log('[DispatchFormStandalone] init', {
      mode: mode.value,
      recordId: recordId.value,
      isNonOA: isNonOAMode.value,
    });

    // 加载字典数据和公文模板列表
    await Promise.all([loadDictionaries(), loadTemplateList()]);

    if (recordId.value) {
      console.log('[DispatchFormStandalone] loading data', recordId.value);
      await loadData();
    } else {
      // 新建时初始化默认值
      const userInfo = userStore.getUserInfo;
      dataForm.docUserName = userInfo?.userName || '';
      dataForm.docDept = userInfo?.departmentId || '';
      dataForm.docDeptName = userInfo?.departmentName || '';
      // 设置默认拟稿日期为当前时间
      dataForm.docTime = new Date().toISOString();
    }
  });

  watch(
    () => getVisible?.value,
    visible => {
      console.log('[DispatchFormStandalone] visible change', visible);
    },
    { immediate: true },
  );

  // 加载数据
  async function loadData() {
    try {
      loading.value = true;
      // 根据是否为非OA模式选择不同的API
      const res: any = isNonOAMode.value 
        ? await getNonOADispatchInfoApi(recordId.value)
        : await getDispatchInfoApi(recordId.value);

      if (res && typeof res === 'object') {
        const responseData = res.data || res;

        // 映射基础字段到表单
        Object.keys(dataForm).forEach(key => {
          if (responseData[key] !== undefined) {
            (dataForm as any)[key] = responseData[key];
          }
        });

        // 处理附件对象数组回显（attachmentObj -> attachmentFileList）
        if (Array.isArray(responseData.attachmentObj) && responseData.attachmentObj.length) {
          attachmentFileList.value = responseData.attachmentObj.map((f: any) => ({
            fileId: f.fileId || f.id,
            name: f.originalFilename || f.fileName || f.name,
            fileName: f.originalFilename || f.fileName || f.name,
            fileSize: f.size || f.fileSize,
            fileExtension: f.ext || f.fileExtension,
            filePath: f.filePath || (f.path && f.fileName ? `${f.path}${f.fileName}` : ''),
            url: f.url,
          }));
        }

        // 处理参阅文件对象数组回显（seeMaterialsObj -> referenceFileList）
        if (Array.isArray(responseData.seeMaterialsObj) && responseData.seeMaterialsObj.length) {
          referenceFileList.value = responseData.seeMaterialsObj.map((f: any) => ({
            fileId: f.fileId || f.id,
            name: f.originalFilename || f.fileName || f.name,
            fileName: f.originalFilename || f.fileName || f.name,
            fileSize: f.size || f.fileSize,
            fileExtension: f.ext || f.fileExtension,
            filePath: f.filePath || (f.path && f.fileName ? `${f.path}${f.fileName}` : ''),
            url: f.url,
          }));
        }

        // 处理归档信息回显
        if (responseData.archiveYear) {
          dataForm.archiveYear = responseData.archiveYear;
        }
        // 件号：优先使用 fondsId，其次 fileNumber
        if (responseData.fondsId || responseData.fileNumber) {
          dataForm.fileNumber = responseData.fondsId || responseData.fileNumber;
        }

        // 保管期限：从 docKeepperiod 转换为 fullName
        const periodValue = responseData.docKeepperiod || responseData.archivePeriod;
        if (periodValue && keepPeriodOptions.value.length > 0) {
          const periodStr = String(periodValue);
          const periodOption = keepPeriodOptions.value.find((opt: any) => String(opt.value) === periodStr);
          dataForm.archivePeriodText = periodOption ? periodOption.label : periodValue;
        } else if (periodValue) {
          dataForm.archivePeriodText = periodValue;
        }

        // 所属分类：从 docCatagory 转换为 fullName
        const categoryValue = responseData.docCatagory || responseData.archiveCategory;
        if (categoryValue && docCatagoryOptions.value.length > 0) {
          const categoryStr = String(categoryValue);
          const categoryOption = docCatagoryOptions.value.find((opt: any) => String(opt.value) === categoryStr);
          dataForm.archiveCategoryText = categoryOption ? categoryOption.label : categoryValue;
        } else if (categoryValue) {
          dataForm.archiveCategoryText = categoryValue;
        }
      }
    } catch (error: any) {
      createMessage.error(error.message || '加载数据失败');
    } finally {
      loading.value = false;
    }
  }

  // 处理正文编辑点击
  async function handleContentClick() {
    // 确定要使用的文件路径：优先使用套红后的文件 redheadDocUrl，否则使用原始文件 approveDocUrl
    const viewFilePath = dataForm.redheadDocUrl || dataForm.approveDocUrl;

    // 查看模式：直接打开已有正文
    if (mode.value === 'view') {
      if (!viewFilePath) {
        createMessage.warning('暂无正文');
        return;
      }

      try {
        await foxitEditorRef.value?.open({
          mode: 'view',
          filePath: viewFilePath,
          title: '查看正文',
          name: dataForm.docTitle ? `${dataForm.docTitle}.docx` : '发文正文.docx',
        });
      } catch (error) {
        console.error('查看正文失败:', error);
        createMessage.error('查看正文失败，请重试');
      }
      return;
    }

    // 编辑模式
    try {
      // 判断是新建还是编辑已有文档（优先使用套红文件）
      const editFilePath = dataForm.redheadDocUrl || dataForm.approveDocUrl;
      const isNewDocument = !editFilePath;

      // 如果是编辑已有文档，直接打开
      if (!isNewDocument) {
        await foxitEditorRef.value?.open({
          mode: 'edit',
          filePath: editFilePath,
          title: '编辑正文',
          name: dataForm.docTitle ? `${dataForm.docTitle}.docx` : '发文正文.docx',
        });
        return;
      }

      // 如果是新建文档，需要选择模板
      if (!dataForm.templateId) {
        createMessage.warning('请先选择公文模板');
        return;
      }

      // 查找选中的模板
      const selectedTemplate: any = templateOptions.value.find((t: any) => t.id === dataForm.templateId);
      if (!selectedTemplate) {
        createMessage.error('未找到选中的模板信息');
        return;
      }

      // 使用模板创建新文档
      await foxitEditorRef.value?.open(
        {
          mode: 'editById',
          fileId: selectedTemplate.attachId,
          bizType: selectedTemplate.docClassType,
          createNewFile: true,
          disableAutoSave: true,
          name: dataForm.docTitle ? `${dataForm.docTitle}.docx` : '发文正文.docx',
          title: '创建正文',
        },
        (editor: any) => {
          console.log('Foxit 编辑器已打开', editor);

          // 立即获取文档路径
          const docInfo = foxitEditorRef.value?.getDocInfo();
          if (docInfo && docInfo.filePath) {
            dataForm.approveDocUrl = docInfo.filePath;
            console.log('[发文表单] 新建文档路径已保存:', dataForm.approveDocUrl);
          }
        },
      );
    } catch (error) {
      console.error('正文操作失败:', error);
      createMessage.error('正文操作失败，请重试');
    }
  }

  // 正文保存回调
  function handleDocSave(savedData: any) {
    // 保存文档路径到表单数据
    if (savedData && savedData.filePath) {
      dataForm.approveDocUrl = savedData.filePath;
      dataForm.content = savedData.content || '正文已编辑';
      console.log('[发文表单] 文档路径已更新:', dataForm.approveDocUrl);
    } else if (savedData && savedData.downUrl) {
      // 兼容 downUrl 字段
      dataForm.approveDocUrl = savedData.downUrl;
      dataForm.content = '正文已编辑';
      console.log('[发文表单] 文档路径已更新(downUrl):', dataForm.approveDocUrl);
    } else {
      console.warn('[发文表单] 保存回调未包含文档路径:', savedData);
    }
  }

  // 打开归档目录选择弹窗
  function handleSelectArchiveDirectory() {
    if (mode.value === 'view') return;
    openArchiveDirectoryModal(true, {
      type: 'DISPATCH',
      selectedId: dataForm.categoryId,
    });
  }

  // 归档目录选择回调
  function handleArchiveDirectorySelect(data: any) {
    dataForm.categoryId = data.id;
    dataForm.categoryName = data.name;
  }

  // 提交表单
  async function handleSubmit() {
    try {
      await formRef.value?.validate();

      loading.value = true;

      // 准备提交数据
      const submitData: any = {
        ...dataForm,
      };

      // attachment 和 seeMaterials 已通过 watch 自动同步为逗号分隔的ID字符串
      // 无需额外处理

      if (isNonOAMode.value) {
        // 非OA模式：直接保存，不启动工作流
        if (mode.value === 'add') {
          // 新建非OA发文
          await createNonOADispatchApi(submitData);
          createMessage.success('发文登记成功');
        } else {
          // 编辑非OA发文（所有字段可编辑，无流程状态限制）
          await updateNonOADispatchApi(recordId.value, submitData);
          createMessage.success('保存成功');
        }
      } else {
        // OA模式：调用更新接口
        await updateDispatchApi(recordId.value, submitData);
        createMessage.success('保存成功');
      }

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
  .doc-content-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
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
</style>
