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

          <a-col :span="8">
            <a-form-item label="办结时间" name="docFinishtime">
              <zhpt-date-picker v-model:value="dataForm.docFinishtime" format="YYYY-MM-DD HH:mm:ss" placeholder="请选择办结时间" />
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
              <a-input v-model:value="dataForm.docSendto" placeholder="请输入主送单位" />
            </a-form-item>
          </a-col>

          <a-col :span="24">
            <a-form-item label="抄送" name="docCopyto">
              <a-input v-model:value="dataForm.docCopyto" placeholder="请输入抄送单位" />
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
            <a-form-item label="附件" name="attachments">
              <FileManager
                ref="fileManagerRef"
                v-model:value="dataForm.attachments"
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

          <!-- 存档信息 -->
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
                :field-names="{ label: 'label', value: 'value' }" />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="存档目录" name="categoryName">
              <a-input
                v-model:value="dataForm.categoryName"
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
    <FoxitDocEditor ref="foxitEditorRef" @save="handleDocSave" />

    <!-- 归档目录选择弹窗 -->
    <ArchiveDirectorySelectModal
      doc-type="DISPATCH"
      @register="registerArchiveDirectoryModal"
      @select="handleArchiveDirectorySelect" />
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
  import { getRedTempByTypeApi } from '/@/api/pub/document/redTemp';
  import type { FormInstance } from 'ant-design-vue';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import { FileManager } from '/@/components/FileManager';
  import { Icon } from '/@/components/Icon';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';

  defineOptions({ name: 'DispatchFormStandalone' });

  const emit = defineEmits(['success', 'register']);
  const { createMessage } = useMessage();
  const userStore = useUserStore();

  const loading = ref(false);
  const mode = ref<'view' | 'edit'>('view');
  const recordId = ref('');
  const formRef = ref<FormInstance>();
  const foxitEditorRef = ref();
  const fileManagerRef = ref();

  const title = computed(() => {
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
    docFinishtime: '',
    docTitle: '',
    docSendto: '', // 主送
    docCopyto: '', // 抄送
    content: '', // 正文内容描述
    approveDocUrl: '', // 正文文件路径
    redheadDocUrl: '', // 套红后的正文文件路径
    templateId: '', // 公文模板ID
    attachments: [],
    linkPhone: '', // 联系电话
    docPrintnum: undefined, // 打印份数
    docTotalnum: undefined, // 总页数
    bakStatus: '', // 存档情况
    docKeepperiod: '', // 存档期限
    categoryName: '', // 存档目录名称
    categoryId: '', // 存档目录ID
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
  const archivePeriodOptions = ref([]); // 存档期限
  const templateOptions = ref([]); // 公文模板列表

  // 附件和参阅文件列表
  const referenceFileList = ref<any[]>([]);

  // 归档目录选择
  const [registerArchiveDirectoryModal, { openModal: openArchiveDirectoryModal }] = useModal();

  // 加载字典数据
  async function loadDictionaries() {
    try {
      const [urgentRes, securityRes, publicAttrRes, sendToRes, docTypeRes, docCategoryRes, archivePeriodRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocOpenProperty'),
        getDictionaryDataSelector('OaDocOutDoc'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocClass'),
        getDictionaryDataSelector('ArchiveDeadline'),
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

      archivePeriodOptions.value =
        archivePeriodRes?.data?.list?.map((item: any) => ({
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

  const [registerPopup, { closePopup, getVisible }] = usePopupInner(async data => {
    console.log('[DispatchFormStandalone] registerPopup triggered', data);
    // 重置表单
    formRef.value?.resetFields();
    referenceFileList.value = [];

    mode.value = data.mode || 'view';
    recordId.value = data.id || data.record?.id || '';

    console.log('[DispatchFormStandalone] init', {
      mode: mode.value,
      recordId: recordId.value,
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
      const res: any = await getDispatchInfoApi(recordId.value);

      if (res && typeof res === 'object') {
        const responseData = res.data || res;
        Object.keys(dataForm).forEach(key => {
          if (responseData[key] !== undefined) {
            // 确保 attachments 始终是数组
            if (key === 'attachments') {
              if (Array.isArray(responseData[key])) {
                (dataForm as any)[key] = responseData[key];
              } else if (typeof responseData[key] === 'string' && responseData[key]) {
                try {
                  const parsed = JSON.parse(responseData[key]);
                  (dataForm as any)[key] = Array.isArray(parsed) ? parsed : [];
                } catch {
                  (dataForm as any)[key] = [];
                }
              } else {
                (dataForm as any)[key] = [];
              }
            } else {
              (dataForm as any)[key] = responseData[key];
            }
          }
        });

        // 处理附件对象数组回显（attachmentObj）
        if (Array.isArray(responseData.attachmentObj) && responseData.attachmentObj.length) {
          dataForm.attachments = responseData.attachmentObj.map((f: any) => ({
            fileId: f.id,
            name: f.originalFilename || f.fileName,
            fileName: f.originalFilename || f.fileName,
            fileSize: f.size,
            fileExtension: f.ext,
            filePath: f.path ? `${f.path}${f.fileName}` : undefined,
            url: f.url,
          }));
        }

        // 处理参阅文件对象数组回显（seeMaterialsObj）
        if (Array.isArray(responseData.seeMaterialsObj) && responseData.seeMaterialsObj.length) {
          referenceFileList.value = responseData.seeMaterialsObj.map((f: any) => ({
            fileId: f.id,
            name: f.originalFilename || f.fileName,
            fileName: f.originalFilename || f.fileName,
            fileSize: f.size,
            fileExtension: f.ext,
            filePath: f.path ? `${f.path}${f.fileName}` : undefined,
            url: f.url,
          }));
        } else if (responseData.seeMaterials) {
          // 兼容旧的字符串格式
          if (Array.isArray(responseData.seeMaterials)) {
            referenceFileList.value = responseData.seeMaterials;
          } else if (typeof responseData.seeMaterials === 'string') {
            try {
              const parsed = JSON.parse(responseData.seeMaterials);
              referenceFileList.value = Array.isArray(parsed) ? parsed : [];
            } catch {
              referenceFileList.value = [];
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

      // 处理参阅文件
      if (referenceFileList.value && referenceFileList.value.length > 0) {
        submitData.seeMaterials = referenceFileList.value;
      }

      // 调用更新接口（第一个参数是 ID，第二个参数是数据）
      await updateDispatchApi(recordId.value, submitData);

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
  .doc-content-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
  }
</style>
