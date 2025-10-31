<template>
  <div class="mail-list">
    <div class="mail-header">
      <span class="mail-title">{{ title }}</span>
    </div>
    <div class="search-box">
      <a-input v-model:value="searchValue" placeholder="请输入关键词" allow-clear @change="handleSearch">
        <template #suffix>
          <Icon icon="ant-design:search-outlined" class="search-icon" :size="22" />
        </template>
      </a-input>
      <div class="filter-btn-wrapper">
        <a-button type="text" class="filter-btn" :class="{ active: hasActiveFilters }" @click="handleShowFilter">
          <Icon icon="ant-design:filter-outlined" :size="22" />
        </a-button>
        <div v-if="hasActiveFilters" class="filter-clear-badge" @click.stop="handleClearFilter">
          <Icon icon="ant-design:close-outlined" :size="10" />
        </div>
      </div>
    </div>
    <div class="mail-content" @scroll="handleScroll">
      <div v-for="mail in mailList" :key="mail.id" :class="['mail-item', { active: mail.id === selectedMailId }]" @click="handleSelectMail(mail)">
        <div class="mail-icon">
          <Icon icon="ant-design:mail-outlined" :size="22" />
        </div>
        <div class="mail-info">
          <div class="mail-sender"> 【{{ mail.receiverDeptName || mail.senderDept || '' }}】{{ mail.senderName }} </div>
          <div class="mail-subject">{{ mail.title || mail.subject }}</div>
          <div class="mail-date">{{ formatDate(mail.lastModifyTime || mail.sendTime) }}</div>
        </div>
      </div>
      <div v-if="loading" class="loading-more">加载中...</div>
      <div v-if="!hasMore && mailList.length > 0" class="no-more">没有更多了</div>
    </div>

    <!-- 高级搜索弹窗 -->
    <MailFilterModal ref="filterModalRef" @filterChange="handleFilterChange" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted, computed } from 'vue';
  import { Icon } from '/@/components/Icon';
  import { getMailList, getSentMailList, type MailItem, type MailFilterParams } from '/@/api/pub/mail';
  import MailFilterModal from './MailFilterModal.vue';

  interface Props {
    title?: string;
    autoSelectFirst?: boolean;
    mailType?: 'inbox' | 'sended'; // 邮件类型：收件箱或已发送
  }

  const props = withDefaults(defineProps<Props>(), {
    title: '邮件列表',
    autoSelectFirst: false,
    mailType: 'inbox',
  });

  const emit = defineEmits<{
    select: [mail: MailItem];
  }>();

  const mailList = ref<MailItem[]>([]);
  const searchValue = ref<string>('');
  const selectedMailId = ref<string>('');
  const loading = ref(false);
  const pagination = ref({
    currentPage: 1,
    pageSize: 20,
    total: 0,
  });
  const hasMore = ref(true);

  // 筛选相关状态
  const filterModalRef = ref();
  const filterParams = ref<Partial<MailFilterParams>>({});

  // 计算是否有激活的筛选条件
  const hasActiveFilters = computed(() => {
    const filters = filterParams.value;
    return !!(
      filters.senderName ||
      filters.senderDeptName ||
      filters.isRead ||
      filters.hasAttach ||
      filters.title ||
      filters.receiveTimeStart ||
      filters.receiveTimeEnd ||
      filters.content
    );
  });

  const formatDate = (dateStr: string | number) => {
    if (!dateStr) return '';

    // 处理时间戳格式（数字或纯数字字符串）
    let date: Date;
    if (typeof dateStr === 'number' || /^\d+$/.test(dateStr)) {
      // 时间戳格式（毫秒）
      const timestamp = typeof dateStr === 'number' ? dateStr : parseInt(dateStr);
      date = new Date(timestamp);
    } else {
      // 字符串日期格式
      const formattedStr = dateStr.replace(/(\d{4})-(\d{1,2})-(\d{1,2})/, (_match, year, month, day) => {
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      });
      date = new Date(formattedStr);
    }

    // 验证日期是否有效
    if (isNaN(date.getTime())) return '';

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const mailDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());

    if (mailDate.getTime() === today.getTime()) {
      // 今天显示时间
      return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
    } else if (mailDate.getTime() === today.getTime() - 86400000) {
      // 昨天
      return '昨天';
    } else if (now.getTime() - date.getTime() < 7 * 86400000) {
      // 一周内显示星期
      return date.toLocaleDateString('zh-CN', { weekday: 'short' });
    } else {
      // 超过一周显示日期
      const month = (date.getMonth() + 1).toString().padStart(2, '0');
      const day = date.getDate().toString().padStart(2, '0');
      return `${date.getFullYear()}/${month}/${day}`;
    }
  };

  const handleSearch = () => {
    // 重置分页并重新加载
    mailList.value = [];
    pagination.value.currentPage = 1;
    hasMore.value = true;
    loadMailList();
  };

  const handleShowFilter = () => {
    filterModalRef.value?.open(filterParams.value);
  };

  // 处理筛选条件变化
  const handleFilterChange = (filters: Partial<MailFilterParams>) => {
    // 保存筛选条件
    filterParams.value = { ...filters };

    // 清空搜索框
    searchValue.value = '';

    // 重置分页并重新加载
    mailList.value = [];
    pagination.value.currentPage = 1;
    hasMore.value = true;
    loadMailList();
  };

  // 清除筛选条件
  const handleClearFilter = () => {
    // 清空所有筛选条件
    filterParams.value = {};

    // 重置分页并重新加载
    mailList.value = [];
    pagination.value.currentPage = 1;
    hasMore.value = true;
    loadMailList();
  };

  const handleSelectMail = (mail: MailItem) => {
    selectedMailId.value = mail.id;
    emit('select', mail);
  };

  const loadMailList = async (loadMore: boolean = false) => {
    if (loading.value || (!hasMore.value && loadMore)) return;

    loading.value = true;
    try {
      // 根据邮件类型调用不同的接口
      const apiFunc = props.mailType === 'sended' ? getSentMailList : getMailList;
      const res = await apiFunc({
        keyword: searchValue.value,
        pageSize: pagination.value.pageSize,
        currentPage: pagination.value.currentPage,
        ...filterParams.value, // 合并筛选参数
      });

      if (res.data) {
        const newList = res.data.list || [];

        // 如果是加载更多，追加数据；否则替换数据
        if (loadMore) {
          mailList.value = [...mailList.value, ...newList];
        } else {
          mailList.value = newList;
        }

        // 更新分页信息
        pagination.value = {
          currentPage: res.data.pagination.currentPage,
          pageSize: res.data.pagination.pageSize,
          total: res.data.pagination.total,
        };

        // 判断是否还有更多数据
        hasMore.value = mailList.value.length < res.data.pagination.total;

        // 自动选择第一项（仅首次加载）
        if (!loadMore && props.autoSelectFirst && mailList.value.length > 0) {
          handleSelectMail(mailList.value[0]);
        }
      }
    } catch (error) {
      console.error('加载邮件列表失败:', error);
    } finally {
      loading.value = false;
    }
  };

  const loadMoreMails = () => {
    if (!hasMore.value || loading.value) return;
    pagination.value.currentPage++;
    loadMailList(true);
  };

  const handleScroll = (e: Event) => {
    const target = e.target as HTMLElement;
    // 滚动到底部时加载更多
    if (target.scrollTop + target.offsetHeight >= target.scrollHeight - 10) {
      loadMoreMails();
    }
  };

  // 重新加载列表（供父组件调用）
  const reload = () => {
    mailList.value = [];
    pagination.value.currentPage = 1;
    hasMore.value = true;
    loadMailList();
  };

  // 暴露方法给父组件
  defineExpose({
    reload,
  });

  defineOptions({ name: 'MailList' });

  onMounted(() => {
    loadMailList();
  });
</script>

<style lang="less" scoped>
  .mail-list {
    height: 100%;
    display: flex;
    flex-direction: column;
    background: #fff;
    border-radius: 6px;
    overflow: hidden;

    .mail-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px;
      background: #fff;
      border-bottom: 1px solid #f0f0f0;

      .mail-title {
        font-size: 16px;
        font-weight: 500;
        color: #262626;
      }
    }

    .search-box {
      padding: 12px 16px;
      border-bottom: 1px solid #f0f0f0;
      background: #fff;
      display: flex;
      gap: 8px;

      .ant-input {
        flex: 1;
        border-radius: 6px;
        border: 1px solid #d9d9d9;
        padding: 8px 12px;
        font-size: 14px;
      }

      .search-icon {
        color: #bfbfbf;
      }

      .filter-btn-wrapper {
        position: relative;
        display: inline-block;

        .filter-btn {
          padding: 4px 8px;
          color: #595959;
          transition: all 0.3s;

          &:hover {
            color: #40a9ff;
          }

          &.active {
            background: #1890ff;
            color: #fff;

            &:hover {
              background: #40a9ff;
            }
          }
        }

        .filter-clear-badge {
          position: absolute;
          top: -2px;
          right: -2px;
          width: 16px;
          height: 16px;
          background: #ff4d4f;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          color: #fff;
          transition: all 0.3s;
          box-shadow: 0 2px 4px rgb(0 0 0 / 15%);

          &:hover {
            background: #ff7875;
            transform: scale(1.1);
          }
        }
      }
    }

    .mail-content {
      flex: 1;
      overflow: auto;
      padding: 8px 0;
      background: #fff;
    }

    .loading-more,
    .no-more {
      text-align: center;
      padding: 12px;
      font-size: 12px;
      color: #8c8c8c;
    }

    .mail-item {
      display: flex;
      padding: 12px 16px;
      cursor: pointer;
      transition: background-color 0.2s;
      border-bottom: 1px solid #f5f5f5;

      &:hover {
        background-color: #fafafa;
      }

      &.active {
        background-color: #e6f7ff;
        border-left: 3px solid #1890ff;
      }

      .mail-icon {
        margin-right: 12px;
        color: #1890ff;
        display: flex;
        align-items: center;
      }

      .mail-info {
        flex: 1;
        min-width: 0;

        .mail-sender {
          font-size: 12px;
          color: #8c8c8c;
          margin-bottom: 4px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .mail-subject {
          font-size: 14px;
          color: #262626;
          font-weight: 500;
          margin-bottom: 4px;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .mail-date {
          font-size: 12px;
          color: #bfbfbf;
        }
      }
    }
  }
</style>
