<template>
  <BasicModal @register="registerModal" title="高级搜索" :width="600" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <div class="filter-form">
        <!-- 发件人和科室（仅收件箱和已删除收件箱显示） -->
        <div v-if="isInboxType" class="form-row">
          <div class="form-item">
            <label class="form-label">发件人:</label>
            <a-input v-model:value="formData.senderName" placeholder="请输入发件人" />
          </div>
          <div class="form-item">
            <label class="form-label">科室:</label>
            <a-input v-model:value="formData.senderDeptName" placeholder="请输入科室" />
          </div>
        </div>

        <!-- 阅读状态和是否有附件 -->
        <div class="form-row">
          <!-- 阅读状态（仅收件箱和已删除收件箱显示） -->
          <div v-if="isInboxType" class="form-item">
            <label class="form-label">阅读状态:</label>
            <a-select v-model:value="formData.isRead" placeholder="全部" allow-clear>
              <a-select-option value="">全部</a-select-option>
              <a-select-option value="0">未读</a-select-option>
              <a-select-option value="1">已读</a-select-option>
            </a-select>
          </div>
          <div class="form-item" :class="{ 'full-width': !isInboxType }">
            <label class="form-label">是否有附件:</label>
            <a-select v-model:value="formData.hasAttach" placeholder="全部" allow-clear>
              <a-select-option value="">全部</a-select-option>
              <a-select-option value="0">无</a-select-option>
              <a-select-option value="1">有</a-select-option>
            </a-select>
          </div>
        </div>

        <!-- 主题 -->
        <div class="form-item">
          <label class="form-label">主题:</label>
          <a-input v-model:value="formData.title" placeholder="请输入主题" />
        </div>

        <!-- 时间范围（收件箱显示收件时间，其他显示发件时间） -->
        <div class="form-item">
          <label class="form-label">{{ isInboxType ? '收件时间' : '发件时间' }}:</label>
          <ZhptDateRange v-model:value="dateRange" format="YYYY-MM-DD" :placeholder="['开始日期', '结束日期']" style="width: 100%" />
        </div>

        <!-- 正文 -->
        <div class="form-item">
          <label class="form-label">正文:</label>
          <a-textarea v-model:value="formData.content" placeholder="请输入正文" :rows="4" />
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
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive, watch, computed } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { ZhptDateRange } from '/@/components/Zhpt/DatePicker';
  import type { MailFilterParams } from '/@/api/pub/mail';

  interface Props {
    mailType?: 'inbox' | 'sended' | 'draft' | 'deleted' | 'deleted-sent';
  }

  const props = withDefaults(defineProps<Props>(), {
    mailType: 'inbox',
  });

  const [registerModal, { openModal, closeModal }] = useModal();

  const emit = defineEmits<{
    filterChange: [filters: Partial<MailFilterParams>];
  }>();

  // 判断是否为收件箱类型（收件箱、已删除收件箱）
  const isInboxType = computed(() => props.mailType === 'inbox' || props.mailType === 'deleted');

  // 表单数据
  const formData = reactive<Partial<MailFilterParams>>({
    senderName: '',
    senderDeptName: '',
    isRead: '',
    hasAttach: '',
    title: '',
    receiveTimeStart: undefined,
    receiveTimeEnd: undefined,
    sendTimeStart: undefined,
    sendTimeEnd: undefined,
    content: '',
  });

  // 日期范围选择器
  const dateRange = ref<number[] | undefined>(undefined);

  // 日期范围的自动回显记忆
  const dateMemoryDisabled = ref(false);

  // 监听日期范围的变化，如果用户手动清除，则禁止自动回显
  watch(dateRange, (newValue, oldValue) => {
    // 如果从有值变为无值，说明用户手动清除了
    if (oldValue && oldValue.length > 0 && (!newValue || newValue.length === 0)) {
      dateMemoryDisabled.value = true;
    }
  });

  // 将日期字符串（YYYY-MM-DD）转换为本地时区的时间戳
  function parseDateString(dateString: string): number {
    // 解析 YYYY-MM-DD 格式的日期字符串为本地时区的午夜时间
    const [year, month, day] = dateString.split('-').map(Number);
    return new Date(year, month - 1, day).getTime();
  }

  // 打开弹窗
  function open(initialFilters: Partial<MailFilterParams> = {}) {
    // 如果有传入的筛选条件，使用传入的条件；否则使用当前保存的条件
    const filtersToUse = Object.keys(initialFilters).length > 0 ? initialFilters : formData;

    // 设置表单数据
    Object.assign(formData, filtersToUse);

    // 时间范围的自动回显（未被清空标记才自动）
    if (!dateMemoryDisabled.value) {
      // 收件箱类型使用收件时间
      if (isInboxType.value && filtersToUse.receiveTimeStart && filtersToUse.receiveTimeEnd) {
        dateRange.value = [parseDateString(filtersToUse.receiveTimeStart), parseDateString(filtersToUse.receiveTimeEnd)];
      }
      // 其他类型使用发件时间
      else if (!isInboxType.value && filtersToUse.sendTimeStart && filtersToUse.sendTimeEnd) {
        dateRange.value = [parseDateString(filtersToUse.sendTimeStart), parseDateString(filtersToUse.sendTimeEnd)];
      } else {
        dateRange.value = undefined;
      }
    } else {
      dateRange.value = undefined;
    }

    openModal(true);
  }

  // 重置表单
  function handleReset() {
    Object.assign(formData, {
      senderName: '',
      senderDeptName: '',
      isRead: '',
      hasAttach: '',
      title: '',
      receiveTimeStart: undefined,
      receiveTimeEnd: undefined,
      sendTimeStart: undefined,
      sendTimeEnd: undefined,
      content: '',
    });
    dateRange.value = undefined;
    // 用户主动重置后禁止后续自动回显
    dateMemoryDisabled.value = true;
  }

  // 搜索
  function handleSearch() {
    // 过滤空值并处理日期范围
    const filters: Partial<MailFilterParams> = {};

    // 处理非日期字段（排除时间字段，单独处理）
    Object.keys(formData).forEach(key => {
      // 跳过时间字段，单独处理
      if (key === 'receiveTimeStart' || key === 'receiveTimeEnd' || key === 'sendTimeStart' || key === 'sendTimeEnd') {
        return;
      }

      const value = formData[key as keyof typeof formData];

      if (value !== null && value !== undefined && value !== '') {
        if (typeof value === 'string' && value.trim()) {
          (filters as any)[key] = value.trim();
        } else if (typeof value !== 'string') {
          (filters as any)[key] = value;
        }
      }
    });

    // 处理日期范围
    if (dateRange.value && dateRange.value.length === 2) {
      // 将时间戳转换为YYYY-MM-DD格式的字符串（使用本地时区，避免时区转换问题）
      const formatDate = (timestamp: number): string => {
        const date = new Date(timestamp);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const startDate = formatDate(dateRange.value[0]);
      const endDate = formatDate(dateRange.value[1]);

      // 收件箱类型使用收件时间
      if (isInboxType.value) {
        filters.receiveTimeStart = startDate;
        filters.receiveTimeEnd = endDate;
      }
      // 其他类型使用发件时间
      else {
        filters.sendTimeStart = startDate;
        filters.sendTimeEnd = endDate;
      }
    }

    emit('filterChange', filters);
    closeModal();
    dateMemoryDisabled.value = false;
  }

  // 取消
  function handleCancel() {
    // 取消时不重置表单，保持用户已填写的内容
    closeModal();
    dateMemoryDisabled.value = false;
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

      :deep(.ant-select) {
        width: 100%;
      }
    }

    .form-row {
      display: flex;
      gap: 16px;

      .form-item {
        flex: 1;
        margin-bottom: 20px;

        &.full-width {
          flex: 1 1 100%;
        }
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
