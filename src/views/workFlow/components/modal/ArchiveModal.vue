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
        <a-select v-model:value="formState.archiveYear" placeholder="请选择归档年度" @change="generateFileNumber">
          <a-select-option v-for="year in yearOptions" :key="year.value" :value="year.value">
            {{ year.label }}
          </a-select-option>
        </a-select>
      </a-form-item>

      <a-form-item label="保管期限" name="docKeepperiod">
        <a-select v-model:value="formState.docKeepperiod" placeholder="请选择保管期限" @change="generateFileNumber">
          <a-select-option value="00">永久制</a-select-option>
          <a-select-option value="30">30年</a-select-option>
          <a-select-option value="10">10年</a-select-option>
          <a-select-option value="5">5年</a-select-option>
          <a-select-option value="3">3年</a-select-option>
        </a-select>
      </a-form-item>

      <a-form-item label="所属分类" name="docCatagory">
        <a-select v-model:value="formState.docCatagory" placeholder="请选择所属分类" @change="generateFileNumber">
          <a-select-option v-for="category in categoryOptions" :key="category.enCode" :value="category.enCode">
            {{ category.fullName }}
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
  import { reactive, ref, watch, computed, onMounted } from 'vue';
  import { BasicModal, useModalInner, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { ArchiveDirectorySelectModal } from '/@/components/ArchiveDirectorySelect';
  import { getDictionaryDataSelector } from '/@/api/systemData/dictionary';

  interface FormState {
    isArchive: boolean;
    archiveDirectory: string;
    archiveYear: string;
    docKeepperiod: string;
    docCatagory: string;
    fileNumber: string;
  }

  const emit = defineEmits(['register', 'confirm']);
  const { createMessage } = useMessage();

  const formState = reactive<FormState>({
    isArchive: true,
    archiveDirectory: '',
    archiveYear: '',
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

  // 生成归档年度选项（当前年份前后5年）
  const yearOptions = computed(() => {
    const currentYear = new Date().getFullYear();
    const years: { label: string; value: string }[] = [];
    for (let i = -5; i <= 5; i++) {
      const year = currentYear + i;
      const shortYear = String(year).slice(-2); // 取后两位，如 2025 -> 25
      years.push({ label: `${year}年`, value: shortYear });
    }
    return years;
  });

  // 所属分类选项（从字典加载）
  const categoryOptions = ref<any[]>([]);

  // 加载所属分类字典
  async function loadCategoryOptions() {
    try {
      const res = await getDictionaryDataSelector('OaDocCatagory');
      if (res && res.data && res.data.list) {
        categoryOptions.value = res.data.list;
      }
    } catch (error) {
      console.error('加载所属分类字典失败:', error);
      // 如果加载失败，使用默认选项
      categoryOptions.value = [
        { fullName: '党群工作类', enCode: '01' },
        { fullName: '行政管理类', enCode: '02' },
        { fullName: '业务工作类', enCode: '03' },
        { fullName: '财务管理类', enCode: '04' },
        { fullName: '人事管理类', enCode: '05' },
        { fullName: '基建类', enCode: '06' },
        { fullName: '设备仪器类', enCode: '07' },
        { fullName: '产品类', enCode: '08' },
        { fullName: '科研类', enCode: '09' },
        { fullName: '出版物', enCode: '10' },
      ];
    }
  }

  /**
   * 生成件号
   * 规则：归档年度enCode-保管期限enCode-所属分类enCode
   * 例如：25-10-03
   * 直接使用字典的enCode值拼接
   */
  function generateFileNumber() {
    const year = formState.archiveYear;
    const period = formState.docKeepperiod;
    const category = formState.docCatagory;

    if (year && period && category) {
      formState.fileNumber = `${year}-${period}-${category}`;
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

  const [registerModal, { closeModal, setModalProps }] = useModalInner((data) => {
    // 重置表单
    formState.isArchive = true;
    formState.archiveDirectory = '';
    formState.archiveYear = '';
    formState.docKeepperiod = '';
    formState.docCatagory = '';
    formState.fileNumber = '';
    selectedDirectoryId.value = '';
    selectedDirectoryParentId.value = '';

    // 如果有初始数据，填充表单
    if (data) {
      formState.isArchive = data.isArchive !== undefined ? data.isArchive : true;
      formState.archiveDirectory = data.archiveDirectory || '';
      formState.archiveYear = data.archiveYear || '';
      formState.docKeepperiod = data.docKeepperiod || '';
      formState.docCatagory = data.docCatagory || '';
      formState.fileNumber = data.fileNumber || '';
      selectedDirectoryId.value = data.archiveDirectoryId || '';
      selectedDirectoryParentId.value = data.archiveDirectoryParentId || '';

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
      createMessage.warning('请选择归档年度');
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
    emit('confirm', {
      isArchive: formState.isArchive,
      archiveDirectory: formState.archiveDirectory,
      archiveDirectoryId: selectedDirectoryId.value,
      archiveDirectoryParentId: selectedDirectoryParentId.value,
      archiveYear: formState.archiveYear,
      docKeepperiod: formState.docKeepperiod,
      docCatagory: formState.docCatagory,
      fileNumber: formState.fileNumber,
    });
  }

  function handleCancel() {
    closeModal();
  }

  // 组件挂载时加载字典数据
  onMounted(() => {
    loadCategoryOptions();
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

