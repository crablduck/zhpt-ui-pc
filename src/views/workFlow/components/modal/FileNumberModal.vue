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

      <a-form-item label="年份" name="year">
        <a-input v-model:value="formState.year" placeholder="自动生成" disabled />
      </a-form-item>

      <a-form-item label="序号" name="serialNumber">
        <a-input v-model:value="formState.serialNumber" placeholder="自动生成" disabled />
      </a-form-item>

      <a-form-item label="文号" name="docNumber">
        <a-input v-model:value="formState.docNumber" placeholder="自动生成" disabled />
      </a-form-item>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { reactive, ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { getDocKeyListApi } from '/@/api/pub/document/dispatch';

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

  // 加载文件字列表
  async function loadDocKeyList() {
    try {
      docKeyLoading.value = true;
      const res = await getDocKeyListApi();
      if (res && res.code === 200) {
        docKeyOptions.value = Array.isArray(res.data) ? res.data : [];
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

  // 生成文号
  function generateDocNumber(docKeyInfo: any) {
    // 1. 生成年份
    let year = '';
    if (docKeyInfo.userYear === '1') {
      // 使用年份
      const currentYear = new Date().getFullYear();
      const maxYear = docKeyInfo.maxYear ? parseInt(docKeyInfo.maxYear) : currentYear;
      
      // 如果当前年份大于 maxYear，使用当前年份，序号从 1 开始
      // 否则使用 maxYear，序号 +1
      if (currentYear > maxYear) {
        year = currentYear.toString();
        formState.serialNumber = '1';
      } else {
        year = maxYear.toString();
        const maxSeq = docKeyInfo.maxSeq ? parseInt(docKeyInfo.maxSeq) : 0;
        formState.serialNumber = (maxSeq + 1).toString();
      }
    } else {
      // 不使用年份
      year = '';
      const maxSeq = docKeyInfo.maxSeq ? parseInt(docKeyInfo.maxSeq) : 0;
      formState.serialNumber = (maxSeq + 1).toString();
    }

    formState.year = year;

    // 2. 格式化序号（根据 flowSeqDigit 补齐位数）
    const seqDigit = parseInt(docKeyInfo.flowSeqDigit) || 3;
    const paddedSeq = formState.serialNumber.padStart(seqDigit, '0');

    // 3. 根据 flowFormat 生成文号
    let docNumber = docKeyInfo.flowFormat || '{keyName}{year}{seq}号';
    
    // 替换占位符
    docNumber = docNumber
      .replace('{keyName}', docKeyInfo.keyName)
      .replace('{year}', year ? `〔${year}〕` : '')
      .replace('{seq}', paddedSeq);

    formState.docNumber = docNumber;
  }

  const [registerModal, { closeModal, setModalProps }] = useModalInner((data) => {
    // 重置表单
    formState.docType = '';
    formState.year = '';
    formState.serialNumber = '';
    formState.docNumber = '';

    // 如果有初始数据，填充表单
    if (data) {
      formState.docType = data.docType || '';
      formState.year = data.year || '';
      formState.serialNumber = data.serialNumber || '';
      formState.docNumber = data.docNumber || '';
    }

    // 加载文件字列表
    loadDocKeyList();
  });

  function handleSubmit() {
    // 验证必填项
    if (!formState.docType) {
      return;
    }

    if (!formState.docNumber) {
      return;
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

