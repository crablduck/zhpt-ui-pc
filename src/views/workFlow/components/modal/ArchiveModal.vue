<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="归档"
    :width="600"
    @ok="handleSubmit"
    @cancel="handleCancel">
    <a-form :model="formState" :label-col="{ style: { width: '120px' } }">
      <a-form-item label="是否归档" name="isArchive">
        <a-radio-group v-model:value="formState.isArchive">
          <a-radio :value="true">是</a-radio>
          <a-radio :value="false">否</a-radio>
        </a-radio-group>
      </a-form-item>

      <a-form-item label="归档目录" name="archiveDirectory">
        <a-input
          v-model:value="formState.archiveDirectory"
          placeholder="请选择归档目录"
          readonly
          @click="handleSelectDirectory">
          <template #suffix>
            <span class="select-icon">...</span>
          </template>
        </a-input>
      </a-form-item>

      <a-form-item label="归档年度" name="archiveYear">
        <a-input-number
          v-model:value="formState.archiveYear"
          :min="2000"
          :max="2100"
          :step="1"
          style="width: 100%"
          placeholder="请输入归档年度"
          @change="generateFileNumber" />
      </a-form-item>

      <a-form-item label="保管期限" name="docKeepperiod">
        <a-select v-model:value="formState.docKeepperiod" placeholder="请选择保管期限" @change="generateFileNumber">
          <a-select-option v-for="option in keepPeriodOptions" :key="option.value" :value="option.value">
            {{ option.label }}
          </a-select-option>
        </a-select>
      </a-form-item>

      <a-form-item label="所属分类" name="docCatagory">
        <a-select v-model:value="formState.docCatagory" placeholder="请选择所属分类" @change="generateFileNumber">
          <a-select-option v-for="category in categoryOptions" :key="category.value" :value="category.value">
            {{ category.label }}
          </a-select-option>
        </a-select>
      </a-form-item>

      <a-form-item label="件号" name="fileNumber">
        <a-input v-model:value="formState.fileNumber" placeholder="自动生成" disabled />
      </a-form-item>
    </a-form>
  </BasicModal>

  <!-- 归档目录选择弹窗 -->
  <ArchiveDirectorySelectModal
    :doc-type="docType"
    @register="registerDirectoryModal"
    @select="handleDirectorySelect" />
</template>

<script lang="ts" setup>
  import { reactive, ref, watch, onMounted } from 'vue';
  import { BasicModal, useModalInner, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';

  interface FormState {
    isArchive: boolean;
    archiveDirectory: string;
    archiveYear: number;
    docKeepperiod: string;
    docCatagory: string;
    fileNumber: string;
  }

  const emit = defineEmits(['register', 'confirm']);
  const { createMessage } = useMessage();

  // 获取当前年份
  const currentYear = new Date().getFullYear();

  const formState = reactive<FormState>({
    isArchive: true,
    archiveDirectory: '',
    archiveYear: currentYear,
    docKeepperiod: '',
    docCatagory: '',
    fileNumber: '',
  });

  const selectedDirectoryId = ref('');
  const selectedDirectoryParentId = ref('');
  type DocType = 'DISPATCH' | 'RECEIVE';

  const props = defineProps<{
    docType?: DocType;
  }>();

  const docType = ref<DocType>(props.docType ?? 'DISPATCH'); // 文档类型：发文/收文

  const keepPeriodOptions = ref<{ label: string; value: string }[]>([]);
  const categoryOptions = ref<{ label: string; value: string }[]>([]);

  async function loadDictionaryOptions() {
    try {
      const [keepPeriodRes, categoryRes] = await Promise.all([
        getDictionaryDataSelector('OaDocKeepperiod'),
        getDictionaryDataSelector('OaDocCatagory'),
      ]);

      keepPeriodOptions.value =
        keepPeriodRes?.data?.list?.map((item: any) => ({ label: item.fullName, value: item.enCode })) || [];

      categoryOptions.value =
        categoryRes?.data?.list?.map((item: any) => ({ label: item.fullName, value: item.enCode })) || [];
    } catch (error) {
      console.error('加载归档字典失败:', error);
      keepPeriodOptions.value = [];
      categoryOptions.value = [
        { label: '党群工作类', value: '01' },
        { label: '行政管理类', value: '02' },
        { label: '业务工作类', value: '03' },
        { label: '财务管理类', value: '04' },
        { label: '人事管理类', value: '05' },
        { label: '基建类', value: '06' },
        { label: '设备仪器类', value: '07' },
        { label: '产品类', value: '08' },
        { label: '科研类', value: '09' },
        { label: '出版物', value: '10' },
      ];
    }
  }

  /**
   * 生成件号
   * 规则：归档年度后两位-保管期限enCode-所属分类enCode
   * 例如：25-10-03
   */
  function generateFileNumber() {
    const year = formState.archiveYear;
    const period = formState.docKeepperiod;
    const category = formState.docCatagory;

    if (year && period && category) {
      // 取年份后两位
      const yearStr = String(year).slice(-2);
      formState.fileNumber = `${yearStr}-${period}-${category}`;
    } else {
      formState.fileNumber = '';
    }
  }

  watch(
    () => props.docType,
    value => {
      if (value) {
        docType.value = value;
      }
    },
  );

  const [registerModal, { closeModal, setModalProps }] = useModalInner(async (data) => {
    // 确保字典已加载
    if (!keepPeriodOptions.value.length || !categoryOptions.value.length) {
      await loadDictionaryOptions();
    }

    // 重置表单，归档年度默认为当前年份
    formState.isArchive = true;
    formState.archiveDirectory = '';
    formState.archiveYear = currentYear;
    formState.docKeepperiod = '';
    formState.docCatagory = '';
    formState.fileNumber = '';
    selectedDirectoryId.value = '';
    selectedDirectoryParentId.value = '';

    // 如果有初始数据，填充表单
    if (data) {
      formState.isArchive = data.isArchive !== undefined ? data.isArchive : true;
      formState.archiveDirectory = data.archiveDirectory || '';
      formState.archiveYear = data.archiveYear ? Number(data.archiveYear) : currentYear;
      formState.fileNumber = data.fileNumber || '';
      selectedDirectoryId.value = data.archiveDirectoryId || '';
      selectedDirectoryParentId.value = data.archiveDirectoryParentId || '';

      // 保管期限匹配：尝试直接匹配或字符串匹配
      if (data.docKeepperiod) {
        const periodVal = String(data.docKeepperiod);
        const matchedPeriod = keepPeriodOptions.value.find(
          opt => opt.value === periodVal || opt.value === data.docKeepperiod
        );
        formState.docKeepperiod = matchedPeriod ? matchedPeriod.value : periodVal;
      }

      // 所属分类匹配：尝试直接匹配或字符串匹配
      if (data.docCatagory) {
        const categoryVal = String(data.docCatagory);
        const matchedCategory = categoryOptions.value.find(
          opt => opt.value === categoryVal || opt.value === data.docCatagory
        );
        formState.docCatagory = matchedCategory ? matchedCategory.value : categoryVal;
      }

      // 如果有完整数据，生成件号
      if (formState.archiveYear && formState.docKeepperiod && formState.docCatagory) {
        generateFileNumber();
      }

      // 根据优先级确定文档类型：data.docType > props.docType > flowKey 推断 > 默认 DISPATCH
      if (data.docType) {
        docType.value = data.docType;
      } else if (props.docType) {
        docType.value = props.docType;
      } else if (data.flowKey) {
        const flowKey = String(data.flowKey);
        if (/receipt|receive/i.test(flowKey)) {
          docType.value = 'RECEIVE';
        } else if (/dispatch|issue|send/i.test(flowKey)) {
          docType.value = 'DISPATCH';
        } else {
          docType.value = 'DISPATCH';
        }
      } else {
        docType.value = 'DISPATCH';
      }
    }
  });

  const [registerDirectoryModal, { openModal: openDirectoryModal }] = useModal();

  function handleSelectDirectory() {
    // 打开归档目录选择弹窗，传递文档类型和当前选择的ID及其父ID
    openDirectoryModal(true, {
      selectedId: selectedDirectoryId.value,
      selectedParentId: selectedDirectoryParentId.value,
      type: docType.value,
    });
  }

  function handleDirectorySelect(data: any) {
    // 选择归档目录后的回调
    formState.archiveDirectory = data.path;
    selectedDirectoryId.value = data.id;
    selectedDirectoryParentId.value = data.parentId || '';
  }

  function handleSubmit() {
    // 验证
    if (formState.isArchive && !formState.archiveDirectory) {
      createMessage.warning('请选择归档目录');
      return;
    }

    if (formState.isArchive && !formState.archiveYear) {
      createMessage.warning('请输入归档年度');
      return;
    }

    if (formState.isArchive && !formState.docKeepperiod) {
      createMessage.warning('请选择保管期限');
      return;
    }

    if (formState.isArchive && !formState.docCatagory) {
      createMessage.warning('请选择所属分类');
      return;
    }

    setModalProps({ confirmLoading: true });

    // 触发确认事件
    const keepPeriodLabel = keepPeriodOptions.value.find(item => item.value === formState.docKeepperiod)?.label || '';
    const categoryLabel = categoryOptions.value.find(item => item.value === formState.docCatagory)?.label || '';

    emit('confirm', {
      isArchive: formState.isArchive,
      archiveDirectory: formState.archiveDirectory,
      archiveDirectoryId: selectedDirectoryId.value,
      archiveDirectoryParentId: selectedDirectoryParentId.value,
      archiveYear: String(formState.archiveYear), // 传递完整年份如 "2025"
      archiveYearLabel: String(formState.archiveYear),
      docKeepperiod: formState.docKeepperiod,
      docKeepperiodLabel: keepPeriodLabel,
      docCatagory: formState.docCatagory,
      docCatagoryLabel: categoryLabel,
      fileNumber: formState.fileNumber,
    });
  }

  function handleCancel() {
    closeModal();
  }

  // 组件挂载时加载字典数据
  onMounted(() => {
    loadDictionaryOptions();
  });
</script>

<style lang="less" scoped>
  :deep(.ant-form-item) {
    margin-bottom: 16px;
  }

  :deep(.ant-input) {
    cursor: pointer;
  }

  .select-icon {
    color: rgba(0, 0, 0, 0.45);
    cursor: pointer;
    user-select: none;
  }
</style>

