<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="文件编号"
    :width="500"
    @ok="handleSubmit"
    @cancel="handleCancel">
    <a-form :model="formState" :label-col="{ style: { width: '100px' } }">
      <a-form-item label="文件字" name="docType">
        <a-select 
          v-model:value="formState.docType" 
          placeholder="请选择文件字"
          :options="docKeyOptions"
          :loading="docKeyLoading"
          :field-names="{ label: 'keyName', value: 'keyName' }"
          @change="handleDocTypeChange"
        />
      </a-form-item>

      <a-form-item label="年份" name="year" v-if="showYear">
        <a-input 
          v-model:value="formState.year" 
          placeholder="自动生成" 
          @change="handleFieldChange" />
      </a-form-item>

      <a-form-item label="序号" name="serialNumber">
        <a-input 
          v-model:value="formState.serialNumber" 
          placeholder="自动生成"
          @change="handleFieldChange" />
      </a-form-item>

      <a-form-item label="文号" name="docNumber">
        <a-input v-model:value="formState.docNumber" placeholder="自动生成" disabled />
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref, computed } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { getDocKeyListApi, checkDocKeyApi } from '/@/api/pub/document/dispatch';
  import { useMessage } from '/@/hooks/web/useMessage';

  interface FormState {
    docType: string;
    year: string;
    serialNumber: string;
    docNumber: string;
  }

  const emit = defineEmits(['register', 'confirm']);

  const formState = reactive<FormState>({
    docType: '',
    year: '',
    serialNumber: '',
    docNumber: '',
  });

  const docKeyOptions = ref<any[]>([]);
  const docKeyLoading = ref(false);
  const selectedDocKeyInfo = ref<any>(null); // 存储选中的文件字完整信息
  const docId = ref<string>('');
  const submitting = ref(false);
  const { createMessage } = useMessage();
  
  // 是否显示年份字段
  const showYear = computed(() => {
    return selectedDocKeyInfo.value?.userYear === '1';
  });

  // 加载文件字列表
  async function loadDocKeyList() {
    try {
      docKeyLoading.value = true;
      const res = await getDocKeyListApi();
      if (res && res.code === 200) {
        docKeyOptions.value = Array.isArray(res.data) ? res.data : [];
        if (formState.docType) {
          const docKeyInfo = docKeyOptions.value.find(item => item.keyName === formState.docType);
          if (docKeyInfo) {
            selectedDocKeyInfo.value = docKeyInfo;
            if (!formState.docNumber) {
              generateDocNumber(docKeyInfo);
            }
          }
        }
      }
    } catch (error) {
      console.error('[FileNumberModal] 加载文件字列表失败:', error);
    } finally {
      docKeyLoading.value = false;
    }
  }

  // 处理文件字变化
  function handleDocTypeChange(value: string) {
    // 查找选中的文件字完整信息
    const docKeyInfo = docKeyOptions.value.find(item => item.keyName === value);
    if (!docKeyInfo) {
      console.warn('[FileNumberModal] 未找到选中的文件字信息:', value);
      return;
    }

    selectedDocKeyInfo.value = docKeyInfo;

    // 自动生成年份、序号和文号
    generateDocNumber(docKeyInfo);
  }

  // 处理年份或序号字段变化
  function handleFieldChange() {
    if (!selectedDocKeyInfo.value) {
      return;
    }

    // 根据当前表单值重新生成文号
    regenerateDocNumber();
  }

  // 根据当前表单值重新生成文号
  function regenerateDocNumber() {
    if (!selectedDocKeyInfo.value) {
      return;
    }

    const docKeyInfo = selectedDocKeyInfo.value;
    
    // 获取当前的年份和序号
    const year = formState.year || '';
    const serialNumber = formState.serialNumber || '';

    // 格式化序号（根据 flowSeqDigit 补齐位数）
    const seqDigit = parseInt(docKeyInfo.flowSeqDigit) || 3;
    const paddedSeq = serialNumber.padStart(seqDigit, '0');

    // 根据 flowFormat 生成文号
    let docNumber = docKeyInfo.flowFormat || '{keyName}{year}{seq}号';
    
    // 替换占位符
    docNumber = docNumber
      .replace('{keyName}', docKeyInfo.keyName || '')
      .replace('{year}', year)
      .replace('{seq}', paddedSeq);

    console.log('[FileNumberModal] 手动修改后重新生成文号:', docNumber);
    
    formState.docNumber = docNumber;
  }

  // 生成文号
  function generateDocNumber(docKeyInfo: any) {
    console.log('[FileNumberModal] 开始生成文号, docKeyInfo:', docKeyInfo);
    
    // 1. 生成年份和序号
    let year = '';
    if (docKeyInfo.userYear === '1') {
      // 使用年份
      const currentYear = new Date().getFullYear();
      const maxYear = docKeyInfo.maxYear ? parseInt(docKeyInfo.maxYear) : currentYear;
      
      // 如果当前年份大于 maxYear，使用当前年份，序号从 1 开始
      // 否则使用 maxYear，序号 +1
      if (currentYear > maxYear) {
        year = currentYear.toString();
        const maxSeq = docKeyInfo.flowSeq ? parseInt(docKeyInfo.flowSeq) : 0;
        formState.serialNumber = (maxSeq + 1).toString();
      } else {
        year = maxYear.toString();
        const maxSeq = docKeyInfo.flowSeq ? parseInt(docKeyInfo.flowSeq) : 0;
        formState.serialNumber = (maxSeq + 1).toString();
      }
    } else {
      // 不使用年份
      year = '';
      const maxSeq = docKeyInfo.flowSeq ? parseInt(docKeyInfo.flowSeq) : 0;
      formState.serialNumber = (maxSeq + 1).toString();
    }

    formState.year = year;

    // 2. 格式化序号（根据 flowSeqDigit 补齐位数）
    const seqDigit = parseInt(docKeyInfo.flowSeqDigit) || 3;
    const paddedSeq = formState.serialNumber.padStart(seqDigit, '0');

    // 3. 根据 flowFormat 生成文号
    let docNumber = docKeyInfo.flowFormat || '{keyName}{year}{seq}号';
    
    console.log('[FileNumberModal] flowFormat 原始值:', docNumber);
    
    // 替换占位符
    // {keyName} → 文件字名称
    docNumber = docNumber.replace('{keyName}', docKeyInfo.keyName || '');
    
    // {year} → 年份（原样输出，不添加额外的〔〕）
    docNumber = docNumber.replace('{year}', year || '');
    
    // {seq} → 补齐位数的序号
    docNumber = docNumber.replace('{seq}', paddedSeq);

    console.log('[FileNumberModal] 生成的文号:', docNumber);
    console.log('[FileNumberModal] 年份:', year, '序号:', paddedSeq);
    
    formState.docNumber = docNumber;
  }

  const [registerModal, { closeModal }] = useModalInner((data) => {
    // 更新 docId
    docId.value = data?.docId || '';

    // 如果有传入数据，使用传入的数据（用于回显）
    if (data && data.docType) {
      formState.docType = data.docType || '';
      formState.year = data.year || '';
      formState.serialNumber = data.serialNumber || '';
      formState.docNumber = data.docNumber || '';
      
      // 如果有 docKeyInfo，也保存下来
      if (data.docKeyInfo) {
        selectedDocKeyInfo.value = data.docKeyInfo;
      }
    } else {
      // 如果没有传入数据，才重置表单
      formState.docType = '';
      formState.year = '';
      formState.serialNumber = '';
      formState.docNumber = '';
      selectedDocKeyInfo.value = null;
    }

    // 加载文件字列表
    loadDocKeyList();
  });

  async function handleSubmit() {
    // 验证必填项
    if (!formState.docType) {
      createMessage.warning('请选择文件字');
      return;
    }

    if (!formState.docNumber) {
      createMessage.warning('文号生成失败，请检查配置');
      return;
    }

    if (!docId.value) {
      createMessage.warning('缺少发文ID，无法校验文号');
      return;
    }

    const keyId = selectedDocKeyInfo.value?.id || selectedDocKeyInfo.value?.keyId;
    if (!keyId) {
      createMessage.warning('文件字信息不完整，无法校验文号');
      return;
    }

    if (submitting.value) return;

    try {
      submitting.value = true;
      await checkDocKeyApi({
        docId: docId.value,
        keyId,
        docNo: formState.docNumber,
      });
    } catch (error: any) {
      const message = error?.response?.data?.msg || error?.msg || '文号重复，请重新生成';
      createMessage.error(message);
      // 校验失败时，不应保留已生成的文号，清空以避免误用
      formState.docNumber = '';
      return;
    } finally {
      submitting.value = false;
    }

    // 准备返回数据
    const result = {
      docType: formState.docType,           // 文件字名称
      year: formState.year,                 // 年份
      serialNumber: formState.serialNumber, // 序号
      docNumber: formState.docNumber,       // 生成的文号
      docKeyInfo: selectedDocKeyInfo.value, // 文件字完整信息（包含 id 等）
    };

    // 触发确认事件
    emit('confirm', result);
    
    // 关闭弹窗
    closeModal();
  }

  function handleCancel() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  :deep(.ant-form-item) {
    margin-bottom: 16px;
  }
</style>

