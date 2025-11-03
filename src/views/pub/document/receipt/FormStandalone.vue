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

          <!-- 第二行：来文单位 -->
          <a-col :span="8">
            <a-form-item label="来文单位" name="docFromCompany">
              <a-select
                v-model:value="dataForm.docFromCompany"
                placeholder="请选择来文单位"
                :options="fromUnitOptions"
                show-search
              />
            </a-form-item>
          </a-col>

          <a-col :span="8">
            <a-form-item label="收文编号" name="docNumber">
              <a-input v-model:value="dataForm.docNumber" placeholder="请输入收文编号" />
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

          <!-- 第五行：公文标题 -->
          <a-col :span="24">
            <a-form-item label="公文标题" name="docTitle">
              <a-input v-model:value="dataForm.docTitle" placeholder="请输入公文标题" />
            </a-form-item>
          </a-col>

          <!-- 第六行：正文 -->
          <a-col :span="24">
            <a-form-item label="正文" name="docContent">
              <div class="doc-content-wrapper">
                <a-button v-if="mode === 'edit'" type="primary" @click="handleEditContent" size="small">
                  <Icon icon="ant-design:edit-outlined" />
                  编辑正文
                </a-button>
                <a-button v-else type="primary" @click="handleViewContent" size="small">
                  <Icon icon="ant-design:eye-outlined" />
                  查看正文
                </a-button>
                <span v-if="dataForm.docContent" class="ml-2 text-gray-500">
                  {{ dataForm.docContentFileName || '正文.docx' }}
                </span>
              </div>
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
  import { getReceiptInfoApi, updateReceiptApi } from '/@/api/pub/document/receipt';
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
    docContent: '',
    docContentFileName: '',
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
  const docTypeOptions = ref([]);
  const fromUnitOptions = ref([]);
  const keepPeriodOptions = ref([]);
  const archiveYearOptions = ref([]);
  const docCategoryOptions = ref([]);

  // 加载字典数据
  async function loadDictionaries() {
    try {
      const [urgentRes, securityRes, docTypeRes, fromUnitRes, keepPeriodRes, archiveYearRes, docCategoryRes] = await Promise.all([
        getDictionaryDataSelector('OADocUrgent'),
        getDictionaryDataSelector('OaDocSecurity'),
        getDictionaryDataSelector('OaDocType'),
        getDictionaryDataSelector('OaDocFromUnit'),
        getDictionaryDataSelector('OaDocKeepperiod'),
        getDictionaryDataSelector('OaDocArchiveYear'),
        getDictionaryDataSelector('OaDocCatagory'),
      ]);

      urgencyOptions.value = urgentRes?.data?.list?.map((item: any) => ({
        label: item.fullName,
        value: item.enCode,
      })) || [];
      
      securityOptions.value = securityRes?.data?.list?.map((item: any) => ({
        label: item.fullName,
        value: item.enCode,
      })) || [];
      
      docTypeOptions.value = docTypeRes?.data?.list?.map((item: any) => ({
        label: item.fullName,
        value: item.enCode,
      })) || [];
      
      fromUnitOptions.value = fromUnitRes?.data?.list?.map((item: any) => ({
        label: item.fullName,
        value: item.enCode,
      })) || [];
      
      keepPeriodOptions.value = keepPeriodRes?.data?.list?.map((item: any) => ({
        label: item.fullName,
        value: item.enCode,
      })) || [];
      
      archiveYearOptions.value = archiveYearRes?.data?.list?.map((item: any) => ({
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

  const [registerPopup, { closePopup }] = usePopupInner(async (data) => {
    // 重置表单
    formRef.value?.resetFields();
    
    mode.value = data.mode || 'view';
    recordId.value = data.id || data.record?.id || '';

    // 加载字典数据
    await loadDictionaries();

    if (recordId.value) {
      await loadData();
    } else {
      // 新建时初始化默认值
      const userInfo = userStore.getUserInfo;
      dataForm.docUserName = userInfo?.realName || '';
      dataForm.docDept = userInfo?.departmentId || '';
      dataForm.docDeptName = userInfo?.departmentName || '';
    }
  });

  // 加载数据
  async function loadData() {
    try {
      loading.value = true;
      const res: any = await getReceiptInfoApi(recordId.value);
      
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

  // 编辑正文
  function handleEditContent() {
    foxitEditorRef.value?.open({
      mode: 'edit',
      filePath: dataForm.docContent,
      title: '编辑正文',
      name: dataForm.docTitle || '公文正文',
    });
  }

  // 查看正文
  function handleViewContent() {
    if (!dataForm.docContent) {
      createMessage.warning('暂无正文');
      return;
    }
    
    foxitEditorRef.value?.open({
      mode: 'view',
      filePath: dataForm.docContent,
      title: '查看正文',
      name: dataForm.docTitle || '公文正文',
    });
  }

  // 正文保存回调
  function handleDocSave(result) {
    if (result.success && result.filePath) {
      dataForm.docContent = result.filePath;
      createMessage.success('正文保存成功');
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
  .doc-content-wrapper {
    display: flex;
    align-items: center;
    gap: 8px;
  }
</style>

