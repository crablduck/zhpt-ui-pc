<template>
  <BasicModal @register="registerModal" title="筛选条件" :width="600" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <div class="filter-form">
        <div class="form-item">
          <label class="form-label">文档标题:</label>
          <a-input v-model:value="formData.keyword" placeholder="请输入文档标题" />
        </div>

        <!-- 专题信息库和个人知识库显示发布科室选择 -->
        <div class="form-row" v-if="isDept === '2' || isDept === '3'">
          <div class="form-item">
            <label class="form-label">发布科室:</label>
            <a-input v-model:value="selectedDeptName" placeholder="请选择发布科室" readonly class="dept-input" @click="openDeptSelect" />
          </div>
          <div class="form-item">
            <label class="form-label">发布人:</label>
            <a-input v-model:value="formData.publishUser" placeholder="请输入发布人" />
          </div>
        </div>

        <!-- 科室资料库只显示发布人 -->
        <div class="form-item" v-else>
          <label class="form-label">发布人:</label>
          <a-input v-model:value="formData.publishUser" placeholder="请输入发布人" />
        </div>

        <div class="form-item">
          <label class="form-label">文档类型:</label>
          <a-radio-group v-model:value="formData.objType" class="type-radio-group">
            <a-radio value="FOLDER" class="type-radio">文件夹</a-radio>
            <a-radio value="DOC" class="type-radio">文档</a-radio>
            <a-radio value="FILE" class="type-radio">文件</a-radio>
          </a-radio-group>
        </div>

        <div class="form-item">
          <label class="form-label">创建时间:</label>
          <ZhptDateRange v-model:value="createDateRange" format="YYYY-MM-DD" :placeholder="['开始日期', '结束日期']" style="width: 100%" />
        </div>

        <div class="form-item">
          <label class="form-label">更新时间:</label>
          <ZhptDateRange v-model:value="updateDateRange" format="YYYY-MM-DD" :placeholder="['开始日期', '结束日期']" style="width: 100%" />
        </div>
      </div>
    </div>

    <template #footer>
      <div class="modal-footer">
        <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
        <a-button @click="handleReset" class="reset-btn">重置</a-button>
        <a-button type="primary" @click="handleSearch" class="search-btn">搜索</a-button>
      </div>
    </template>

    <!-- 科室选择弹窗 -->
    <DeptSelectModal ref="deptSelectModalRef" @select="handleDeptSelect" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive, watch } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import DeptSelectModal from './DeptSelectModal.vue';
  import type { KnowledgeListParams } from '/@/api/extend/knowledge';
  import { ZhptDateRange } from '/@/components/Zhpt/DatePicker';
  const [registerModal, { openModal, closeModal }] = useModal();

  // Props
  interface Props {
    isDept?: string;
  }

  const props = withDefaults(defineProps<Props>(), {
    isDept: '1',
  });

  const emit = defineEmits<{
    filterChange: [filters: Partial<KnowledgeListParams>];
  }>();

  // 表单数据
  const formData = reactive<Partial<KnowledgeListParams>>({
    keyword: '',
    publishDept: '',
    publishUser: '',
    objType: '',
    createStartDate: undefined,
    createEndDate: undefined,
    updateStartDate: undefined,
    updateEndDate: undefined,
  });

  // 选中的科室名称
  const selectedDeptName = ref('');
  const deptSelectModalRef = ref();

  // 日期范围选择器
  const createDateRange = ref<number[] | undefined>(undefined);
  const updateDateRange = ref<number[] | undefined>(undefined);

  // 监听创建日期范围的变化，如果用户手动清除，则同步清空formData中的日期字段
  watch(createDateRange, (newValue, oldValue) => {
    // 如果从有值变为无值，说明用户手动清除了
    if (oldValue && oldValue.length > 0 && (!newValue || newValue.length === 0)) {
      // 同时清空 formData 中对应的日期字段
      formData.createStartDate = undefined;
      formData.createEndDate = undefined;
    }
  });

  // 监听更新日期范围的变化，如果用户手动清除，则同步清空formData中的日期字段
  watch(updateDateRange, (newValue, oldValue) => {
    // 如果从有值变为无值，说明用户手动清除了
    if (oldValue && oldValue.length > 0 && (!newValue || newValue.length === 0)) {
      // 同时清空 formData 中对应的日期字段
      formData.updateStartDate = undefined;
      formData.updateEndDate = undefined;
    }
  });

  // 打开弹窗
  function open(initialFilters: Partial<KnowledgeListParams> = {}) {
    // 如果有传入的筛选条件，使用传入的条件；否则使用当前保存的条件
    const filtersToUse = Object.keys(initialFilters).length > 0 ? initialFilters : formData;

    // 设置表单数据
    Object.assign(formData, filtersToUse);

    // 创建/更新时间范围的自动回显
    if (filtersToUse.createStartDate && filtersToUse.createEndDate) {
      createDateRange.value = [new Date(filtersToUse.createStartDate).getTime(), new Date(filtersToUse.createEndDate).getTime()];
    } else {
      createDateRange.value = undefined;
    }
    if (filtersToUse.updateStartDate && filtersToUse.updateEndDate) {
      updateDateRange.value = [new Date(filtersToUse.updateStartDate).getTime(), new Date(filtersToUse.updateEndDate).getTime()];
    } else {
      updateDateRange.value = undefined;
    }

    // 如果有科室ID，需要获取科室名称（这里简化处理）
    if (formData.publishDept) {
      selectedDeptName.value = '已选择科室'; // 实际应该根据ID获取名称
    } else {
      selectedDeptName.value = '';
    }

    openModal(true);
  }

  // 重置表单
  function handleReset() {
    Object.assign(formData, {
      keyword: '',
      publishDept: '',
      publishUser: '',
      objType: '',
      createStartDate: undefined,
      createEndDate: undefined,
      updateStartDate: undefined,
      updateEndDate: undefined,
    });
    selectedDeptName.value = '';
    createDateRange.value = undefined;
    updateDateRange.value = undefined;
  }

  // 打开科室选择弹窗
  function openDeptSelect() {
    deptSelectModalRef.value?.open();
  }

  // 处理科室选择
  function handleDeptSelect(dept: any) {
    formData.publishDept = dept.id;
    selectedDeptName.value = dept.fullName;
  }

  // 搜索
  function handleSearch() {
    // 过滤空值并处理日期范围
    const filters: Partial<KnowledgeListParams> = {};

    // 处理非日期字段
    Object.keys(formData).forEach(key => {
      const value = formData[key as keyof typeof formData];

      if (value !== null && value !== undefined && value !== '') {
        if (typeof value === 'string' && value.trim()) {
          (filters as any)[key] = value.trim();
        } else if (typeof value !== 'string') {
          (filters as any)[key] = value;
        }
      }
    });

    // 处理创建日期范围
    if (createDateRange.value && createDateRange.value.length === 2) {
      // 将时间戳转换为YYYY-MM-DD格式的字符串
      filters.createStartDate = new Date(createDateRange.value[0]).toISOString().split('T')[0];
      filters.createEndDate = new Date(createDateRange.value[1]).toISOString().split('T')[0];
      // 同步更新 formData 中的日期字段，确保下次打开时能正确回显
      formData.createStartDate = filters.createStartDate;
      formData.createEndDate = filters.createEndDate;
    }

    // 处理更新日期范围
    if (updateDateRange.value && updateDateRange.value.length === 2) {
      // 将时间戳转换为YYYY-MM-DD格式的字符串
      filters.updateStartDate = new Date(updateDateRange.value[0]).toISOString().split('T')[0];
      filters.updateEndDate = new Date(updateDateRange.value[1]).toISOString().split('T')[0];
      // 同步更新 formData 中的日期字段，确保下次打开时能正确回显
      formData.updateStartDate = filters.updateStartDate;
      formData.updateEndDate = filters.updateEndDate;
    }

    emit('filterChange', filters);
    closeModal();
  }

  // 取消
  function handleCancel() {
    // 取消时不重置表单，保持用户已填写的内容
    closeModal();
  }

  // 暴露方法
  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .modal-content {
    padding: 20px;
  }

  .filter-form {
    .form-item {
      margin-bottom: 20px;

      .form-label {
        display: block;
        margin-bottom: 8px;
        font-weight: 500;
        color: #333;
      }

      .dept-input {
        cursor: pointer;

        &:hover {
          border-color: #40a9ff;
        }
      }

      .type-radio-group {
        display: flex;
        gap: 16px;

        .type-radio {
          margin-right: 0;
          font-size: 14px;
        }
      }
    }

    .form-row {
      display: flex;
      gap: 16px;

      .form-item {
        flex: 1;
        margin-bottom: 20px;
      }
    }
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 24px;
    border-top: 1px solid #f0f0f0;

    .cancel-btn {
      background: #fff;
      border-color: #d9d9d9;
      color: #666;
    }

    .reset-btn {
      background: #fff;
      border-color: #d9d9d9;
      color: #666;
    }

    .search-btn {
      background: #1890ff;
      border-color: #1890ff;
      color: #fff;
    }
  }
</style>
