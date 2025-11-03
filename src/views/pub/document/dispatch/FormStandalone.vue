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
      <a-form 
        :colon="false" 
        :labelCol="{ style: { width: '120px' } }" 
        :model="dataForm" 
        :rules="dataRule" 
        ref="formRef"
        :disabled="mode === 'view'">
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
              />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="发往" name="outDoc">
              <a-select
                v-model:value="dataForm.outDoc"
                placeholder="请选择发往"
                :options="sendToOptions"
              />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="文种" name="docType">
              <a-select
                v-model:value="dataForm.docType"
                placeholder="请选择文种"
                :options="docTypeOptions"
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
                @change="handleDocClassChange"
              />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="拟稿部门" name="docDept">
              <zhpt-dep-select 
                v-model:value="dataForm.docDept" 
                placeholder="请选择拟稿部门" />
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
            <div style="font-weight: bold; margin: 16px 0;">公文内容</div>
          </a-col>

          <a-col :span="24">
            <a-form-item label="公文模板" name="templateId">
              <a-select
                v-model:value="dataForm.templateId"
                placeholder="请选择公文模板"
                :options="templateOptions"
                :field-names="{ label: 'headerName', value: 'id' }"
                allow-clear
              />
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
                {{ dataForm.approveDocUrl ? '编辑正文' : '创建正文' }}
              </a-button>
              <span v-if="dataForm.approveDocUrl" style="margin-left: 8px; color: #52c41a;">
                <Icon icon="ant-design:check-circle-filled" />
                正文已创建
              </span>
            </a-form-item>
          </a-col>

          <!-- 第七行：附件 -->
          <a-col :span="24">
            <a-form-item label="附件" name="attachments">
              <FileManager
                ref="fileManagerRef"
                v-model:value="dataForm.attachments"
                :disabled="mode === 'view'"
                :maxCount="10"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.png"
              />
            </a-form-item>
          </a-col>

          <!-- 第八行：备注 -->
          <a-col :span="24">
            <a-form-item label="备注" name="remark">
              <a-textarea 
                v-model:value="dataForm.remark" 
                placeholder="请输入备注" 
                :rows="4"
                :maxlength="500"
                show-count
              />
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>
    </a-spin>

    <!-- 福昕编辑器 -->
    <FoxitDocEditor ref="foxitEditorRef" @save="handleDocSave" />
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { ref, reactive, computed } from 'vue';
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useUserStore } from '/@/store/modules/user';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';
  import { getDispatchInfoApi, updateDispatchApi } from '/@/api/pub/document/dispatch';
  import { getRedTempByTypeApi } from '/@/api/pub/document/redTemp';
  import type { FormInstance } from 'ant-design-vue';
  import { FoxitDocEditor } from '/@/components/FoxitDocEditor';
  import { FileManager } from '/@/components/FileManager';
  import { Icon } from '/@/components/Icon';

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
    templateId: '', // 公文模板ID
    attachments: [],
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
  const templateOptions = ref([]); // 公文模板列表

  // 加载字典数据
  async function loadDictionaries() {
    try {
      const [urgentRes, securityRes, publicAttrRes, sendToRes, docTypeRes, docCategoryRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocOpenProperty'),
        getDictionaryDataSelector('OaDocOutDoc'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocClass'),
      ]);

      urgencyOptions.value = urgentRes?.data?.list?.map((item: any) => ({
        label: item.fullName,
        value: item.enCode,
      })) || [];
      
      securityOptions.value = securityRes?.data?.list?.map((item: any) => ({
        label: item.fullName,
        value: item.enCode,
      })) || [];
      
      publicAttributeOptions.value = publicAttrRes?.data?.list?.map((item: any) => ({
        label: item.fullName,
        value: item.enCode,
      })) || [];
      
      sendToOptions.value = sendToRes?.data?.list?.map((item: any) => ({
        label: item.fullName,
        value: item.enCode,
      })) || [];
      
      docTypeOptions.value = docTypeRes?.data?.list?.map((item: any) => ({
        label: item.fullName,
        value: item.enCode,
      })) || [];
      
      docCategoryOptions.value = docCategoryRes?.data?.list?.map((item: any) => ({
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

  const [registerPopup, { closePopup }] = usePopupInner(async (data) => {
    // 重置表单
    formRef.value?.resetFields();
    
    mode.value = data.mode || 'view';
    recordId.value = data.id || data.record?.id || '';

    // 加载字典数据和公文模板列表
    await Promise.all([
      loadDictionaries(),
      loadTemplateList()
    ]);

    if (recordId.value) {
      await loadData();
    } else {
      // 新建时初始化默认值
      const userInfo = userStore.getUserInfo;
      dataForm.docUserName = userInfo?.userName || '';
      dataForm.docDept = userInfo?.departmentId || '';
      dataForm.docDeptName = userInfo?.departmentName || '';
    }
  });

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
              (dataForm as any)[key] = Array.isArray(responseData[key]) ? responseData[key] : [];
            } else {
              (dataForm as any)[key] = responseData[key];
            }
          }
        });
      }
    } catch (error: any) {
      createMessage.error(error.message || '加载数据失败');
    } finally {
      loading.value = false;
    }
  }

  // 处理正文编辑点击
  async function handleContentClick() {
    // 如果没有选择模板，提示用户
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

    try {
      // 判断是新建还是编辑模式
      const isNewDocument = !dataForm.approveDocUrl;
      
      // 使用 FoxitDocEditor 打开编辑器
      await foxitEditorRef.value?.open({
        mode: isNewDocument ? 'editById' : 'edit',
        fileId: isNewDocument ? selectedTemplate.attachId : undefined,
        filePath: isNewDocument ? undefined : dataForm.approveDocUrl,
        bizType: selectedTemplate.docClassType,
        createNewFile: isNewDocument,
        disableAutoSave: isNewDocument,
        name: dataForm.docTitle ? `${dataForm.docTitle}.docx` : '发文正文.docx',
        title: isNewDocument ? '创建正文' : '编辑正文',
      }, (editor: any) => {
        console.log('Foxit 编辑器已打开', editor);
        
        // 如果是新建文档，立即获取文档路径
        if (isNewDocument) {
          const docInfo = foxitEditorRef.value?.getDocInfo();
          if (docInfo && docInfo.filePath) {
            dataForm.approveDocUrl = docInfo.filePath;
            console.log('[发文表单] 新建文档路径已保存:', dataForm.approveDocUrl);
          }
        }
      });
    } catch (error) {
      console.error('正文编辑失败:', error);
      createMessage.error('正文编辑失败，请重试');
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

  // 提交表单
  async function handleSubmit() {
    try {
      await formRef.value?.validate();
      
      loading.value = true;

      // 准备提交数据
      const submitData: any = {
        ...dataForm,
      };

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

