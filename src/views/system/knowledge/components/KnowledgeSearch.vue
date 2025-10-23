<template>
  <div class="search-container">
    <div class="search-input-group">
      <a-input
        v-model:value="searchValue"
        class="kb-search"
        placeholder="请输入文件夹名称或文件名称"
        allow-clear
        @focus="handleSearchFocus"
        @blur="handleSearchBlur" />
      <a-button class="filter-btn" @click="openFilterModal" :class="{ active: hasActiveFilters }">
        <Icon icon="ant-design:filter-outlined" />
      </a-button>
    </div>

    <!-- 搜索补全选项框 -->
    <div v-if="showSearchResults" class="search-results-dropdown">
      <div class="search-results-header">
        <span class="search-results-title">搜索结果</span>
        <span class="search-results-count">{{ searchResults.length }} 个结果</span>
      </div>
      <div class="search-results-list">
        <!-- 有搜索结果时显示结果列表 -->
        <div v-if="searchResults.length > 0">
          <div v-for="result in searchResults" :key="result.key" class="search-result-item" @click="handleSearchResultSelect(result)">
            <Icon
              :icon="result.type === 'folder' ? 'ant-design:folder-filled' : 'ant-design:file-text-filled'"
              :class="['search-result-icon', result.type === 'folder' ? 'folder-icon' : 'file-icon']" />
            <div class="search-result-content">
              <div class="search-result-name">{{ result.name }}</div>
              <div class="search-result-type">{{ result.type === 'folder' ? '文件夹' : '文件' }}</div>
            </div>
          </div>
        </div>
        <!-- 没有搜索结果时显示提示 -->
        <div v-else class="no-search-results">
          <div class="no-results-content">
            <Icon icon="ant-design:search-outlined" class="no-results-icon" />
            <div class="no-results-text">没有搜索结果</div>
            <div class="no-results-tip">请尝试其他关键词</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 搜索加载状态 -->
    <div v-if="searchLoading" class="search-loading">
      <a-spin size="small" />
      <span class="search-loading-text">搜索中...</span>
    </div>

    <!-- 筛选条件弹窗 -->
    <KnowledgeFilterModal ref="filterModalRef" :isDept="props.isDept" @filterChange="handleFilterChange" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, watch, onUnmounted, computed } from 'vue';
  import { Icon } from '/@/components/Icon';
  import { getKnowledgeList, type KnowledgeListParams } from '/@/api/extend/knowledge';
  import KnowledgeFilterModal from './KnowledgeFilterModal.vue';

  interface Props {
    deptId: string;
    docType?: string;
    isDept?: string;
  }

  interface SearchResult {
    key: string;
    name: string;
    type: 'folder' | 'file';
    parentId: string;
    originalData: any;
  }

  const props = defineProps<Props>();

  const emit = defineEmits<{
    searchResultSelect: [result: SearchResult];
  }>();

  // 搜索相关状态
  const searchValue = ref('');
  const searchResults = ref<SearchResult[]>([]);
  const showSearchResults = ref(false);
  const searchLoading = ref(false);
  const searchTimeout = ref<NodeJS.Timeout | null>(null);

  // 筛选相关状态
  const filterModalRef = ref();
  const filterParams = ref<Partial<KnowledgeListParams>>({});

  // 计算是否有激活的筛选条件
  const hasActiveFilters = computed(() => {
    const filters = filterParams.value;
    return !!(
      filters.publishDept ||
      filters.publishUser ||
      filters.objType ||
      filters.createStartDate ||
      filters.createEndDate ||
      filters.updateStartDate ||
      filters.updateEndDate
    );
  });

  // 搜索知识库数据
  async function searchKnowledgeData(keyword: string) {
    if (!props.deptId) {
      searchResults.value = [];
      showSearchResults.value = false;
      return;
    }

    if (!keyword.trim() && Object.keys(filterParams.value).length === 0) {
      searchResults.value = [];
      showSearchResults.value = false;
      return;
    }

    try {
      searchLoading.value = true;
      const params: KnowledgeListParams = {
        keyword: keyword.trim(),
        pageSize: 100,
        currentPage: 1,
        // 搜索时不传parentId，让后端进行全局搜索
        docType: props.docType || 'DEPT', // 文档类型(DEPT-科室资料库,TOPIC-专题信息库)
        deptId: props.deptId,
        ...filterParams.value, // 合并筛选参数
      };

      const res = await getKnowledgeList(params);

      // 处理搜索结果
      const apiData = res.data?.list || [];
      searchResults.value = apiData.map((item: any) => ({
        key: item.id,
        name: item.fileName,
        type: item.objType === 'FOLDER' ? 'folder' : 'file',
        parentId: item.parentId,
        originalData: item,
      }));

      showSearchResults.value = true;
    } catch (error) {
      console.error('搜索失败:', error);
      searchResults.value = [];
      showSearchResults.value = true;
    } finally {
      searchLoading.value = false;
    }
  }

  // 监听搜索值变化，实现节流搜索
  watch(searchValue, newValue => {
    // 清除之前的定时器
    if (searchTimeout.value) {
      clearTimeout(searchTimeout.value);
    }

    // 如果输入为空，立即清空结果
    if (!newValue.trim()) {
      searchResults.value = [];
      showSearchResults.value = false;
      return;
    }

    // 设置节流延迟（500ms）
    searchTimeout.value = setTimeout(() => {
      searchKnowledgeData(newValue);
    }, 500);
  });

  // 处理搜索框获得焦点
  function handleSearchFocus() {
    if (searchValue.value) {
      showSearchResults.value = true;
    }
  }

  // 处理搜索框失去焦点
  function handleSearchBlur() {
    setTimeout(() => {
      showSearchResults.value = false;
    }, 200);
  }

  // 处理搜索结果选择
  function handleSearchResultSelect(result: SearchResult) {
    // 隐藏搜索结果
    showSearchResults.value = false;
    searchValue.value = '';

    // 发送事件给父组件
    emit('searchResultSelect', result);

    // 清空搜索结果
    searchResults.value = [];
  }

  // 打开筛选弹窗
  function openFilterModal() {
    filterModalRef.value?.open(filterParams.value);
  }

  // 处理筛选条件变化
  function handleFilterChange(filters: Partial<KnowledgeListParams>) {
    // 保存筛选条件
    filterParams.value = { ...filters };

    // 无论是否有搜索内容，都执行搜索（筛选条件本身就可以作为搜索条件）
    const keyword = searchValue.value.trim() || '';
    searchKnowledgeData(keyword);
  }

  // 组件销毁时清理定时器
  onUnmounted(() => {
    if (searchTimeout.value) {
      clearTimeout(searchTimeout.value);
    }
  });

  defineOptions({ name: 'KnowledgeSearch' });
</script>

<style lang="less" scoped>
  .search-container {
    position: relative;
    width: 320px;

    .search-input-group {
      display: flex;
      gap: 8px;
      align-items: center;

      .kb-search {
        flex: 1;
      }

      .filter-btn {
        width: 40px;
        height: 32px;
        padding: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        border: 1px solid #d9d9d9;
        background: #fff;
        color: #666;
        transition: all 0.3s;

        &:hover {
          border-color: #40a9ff;
          color: #40a9ff;
        }

        &.active {
          border-color: #1890ff;
          background: #1890ff;
          color: #fff;
        }

        .anticon {
          font-size: 16px;
        }
      }
    }

    .search-results-dropdown {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background: #fff;
      border: 1px solid #d9d9d9;
      border-radius: 6px;
      box-shadow: 0 4px 12px rgb(0 0 0 / 15%);
      z-index: 1000;
      max-height: 700px;
      overflow-y: auto;

      .search-results-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 8px 12px;
        border-bottom: 1px solid #f0f0f0;
        background: #fafafa;

        .search-results-title {
          font-size: 14px;
          font-weight: 500;
          color: #333;
        }

        .search-results-count {
          font-size: 12px;
          color: #666;
        }
      }

      .search-results-list {
        .search-result-item {
          display: flex;
          align-items: center;
          padding: 12px;
          cursor: pointer;
          transition: background-color 0.3s;
          border-bottom: 1px solid #f5f5f5;

          &:hover {
            background-color: #f5f5f5;
          }

          &:last-child {
            border-bottom: none;
          }

          .search-result-icon {
            font-size: 20px;
            margin-right: 12px;
            flex-shrink: 0;

            &.folder-icon {
              color: #faad14;
            }

            &.file-icon {
              color: #1890ff;
            }
          }

          .search-result-content {
            flex: 1;
            min-width: 0;

            .search-result-name {
              font-size: 14px;
              color: #333;
              margin-bottom: 2px;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }

            .search-result-type {
              font-size: 12px;
              color: #666;
            }
          }
        }
      }

      .no-search-results {
        padding: 40px 20px;
        text-align: center;

        .no-results-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 12px;

          .no-results-icon {
            font-size: 48px;
            color: #d9d9d9;
          }

          .no-results-text {
            font-size: 16px;
            color: #666;
            font-weight: 500;
          }

          .no-results-tip {
            font-size: 14px;
            color: #999;
          }
        }
      }
    }

    .search-loading {
      position: absolute;
      top: 100%;
      left: 0;
      right: 0;
      background: #fff;
      border: 1px solid #d9d9d9;
      border-radius: 6px;
      padding: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      z-index: 1000;

      .search-loading-text {
        font-size: 14px;
        color: #666;
      }
    }
  }
</style>
