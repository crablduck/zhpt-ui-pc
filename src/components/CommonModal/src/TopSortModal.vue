<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="置顶排序（支持拖动修改排序）"
    :width="800"
    @ok="handleSubmit"
    cancelText="取消"
    okText="确定"
    destroyOnClose
    class="top-sort-modal">
    <div class="top-sort-container">
      <!-- 搜索框 -->
      <div class="search-box">
        <a-auto-complete
          v-model:value="searchKeyword"
          :options="searchOptions"
          placeholder="请输入公告标题搜索"
          allow-clear
          @select="handleSelect"
          @search="handleSearchInput"
          style="width: 100%">
          <template #option="{ label, index }">
            <div class="search-option-item">
              <span class="option-index">{{ index + 1 }}.</span>
              <span class="option-label" :title="label">{{ label }}</span>
            </div>
          </template>
        </a-auto-complete>
      </div>

      <!-- 列表 -->
      <div class="list-container">
        <div class="list-header">
          <div class="column-sort">排序</div>
          <div class="column-title">标题</div>
          <div class="column-action">操作</div>
        </div>
        <ScrollContainer class="list-content" v-loading="loading" ref="scrollContainerRef">
          <draggable v-model="sortList" :animation="300" handle=".drag-handle" itemKey="id" @end="handleDragEnd">
            <template #item="{ element, index }">
              <div class="list-item" :class="{ 'is-highlighted': highlightedIndex === index }" :data-index="index">
                <div class="column-sort">
                  <span class="drag-handle">
                    <MenuOutlined />
                  </span>
                  <span class="sort-number">{{ index + 1 }}</span>
                </div>
                <div class="column-title" :title="element.subject">
                  {{ element.subject }}
                </div>
                <div class="column-action">
                  <a-button type="link" size="small" @click="handleMoveToFirst(index)" :disabled="index === 0" title="置顶第一位">
                    <VerticalAlignTopOutlined style="color: #1890ff" />
                  </a-button>
                  <a-button type="link" size="small" danger @click="handleCancelTop(index)" title="取消置顶">
                    <DeleteOutlined style="color: #ff4d4f" />
                  </a-button>
                </div>
              </div>
            </template>
          </draggable>
          <a-empty v-if="!loading && sortList.length === 0" description="暂无置顶公告" />
        </ScrollContainer>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, unref } from 'vue';
  import draggable from 'vuedraggable';
  import { MenuOutlined, VerticalAlignTopOutlined, DeleteOutlined } from '@ant-design/icons-vue';
  import { ScrollContainer } from '/@/components/Container';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getAnnouncementListApi, saveTopSortApi } from '/@/api/pub/announcement/announcement';

  defineOptions({ name: 'TopSortModal' });

  const emit = defineEmits(['success', 'register']);
  const { createMessage } = useMessage();

  const sortList = ref<any[]>([]);
  const allList = ref<any[]>([]);
  const searchKeyword = ref<string>('');
  const searchOptions = ref<any[]>([]);
  const loading = ref<boolean>(false);
  const listApi = ref<Function>(getAnnouncementListApi);
  const highlightedIndex = ref<number>(-1);
  const scrollContainerRef = ref<any>(null);

  const [registerModal, { closeModal }] = useModalInner(async data => {
    // 支持自定义列表查询 API
    if (data?.listApi) {
      listApi.value = data.listApi;
    }

    // 加载置顶列表
    await loadTopList();
  });

  // 加载置顶列表
  async function loadTopList() {
    try {
      loading.value = true;
      const res = await unref(listApi)({
        isTop: 1,
        pageSize: 1000, // 加载所有置顶数据
        currentPage: 1,
      });

      if (res && res.data && res.data.list) {
        // 按照 sortCode 排序
        sortList.value = res.data.list.sort((a, b) => (a.sortCode || 0) - (b.sortCode || 0));
        allList.value = [...sortList.value];
      }
    } catch (error) {
      console.error('加载置顶列表失败:', error);
      createMessage.error('加载置顶列表失败');
    } finally {
      loading.value = false;
    }
  }

  // 实时搜索输入
  function handleSearchInput(value: string) {
    const keyword = value.trim();

    if (!keyword) {
      searchOptions.value = [];
      highlightedIndex.value = -1;
      return;
    }

    const keywordLower = keyword.toLowerCase();

    // 筛选匹配项
    const matched: any[] = [];
    sortList.value.forEach((item, index) => {
      if (item.subject?.toLowerCase().includes(keywordLower)) {
        matched.push({
          value: item.subject, // 使用标题作为value，这样选中后显示的就是标题
          label: item.subject,
          index: index,
          id: item.id,
        });
      }
    });

    searchOptions.value = matched;
  }

  // 选中某项
  function handleSelect(_value: string, option: any) {
    const targetIndex = option.index;

    // 高亮并滚动到选中项
    highlightedIndex.value = targetIndex;
    scrollToItem(targetIndex);
  }

  // 滚动到指定项
  function scrollToItem(index: number) {
    setTimeout(() => {
      // 获取 ScrollContainer 组件的实际滚动容器
      let container = scrollContainerRef.value?.$el;

      // 如果是 ScrollContainer 组件，需要找到它内部的滚动容器
      if (container) {
        const scrollbar = container.querySelector('.scrollbar__wrap');
        if (scrollbar) {
          container = scrollbar;
        }
      }

      const targetElement = document.querySelector(`[data-index="${index}"]`);

      if (targetElement && container) {
        // 计算目标元素相对于容器的位置
        const containerRect = container.getBoundingClientRect();
        const targetRect = targetElement.getBoundingClientRect();
        const scrollTop = container.scrollTop || 0;

        // 计算需要滚动的距离，让目标元素显示在容器中间偏上的位置
        const offset = targetRect.top - containerRect.top + scrollTop - 50;

        container.scrollTo({
          top: offset,
          behavior: 'smooth',
        });
      }
    }, 150);
  }

  // 拖拽结束
  function handleDragEnd() {
    // 拖拽结束后自动更新排序号
    console.log('拖拽排序已更新');
  }

  // 置顶第一位
  function handleMoveToFirst(index: number) {
    if (index === 0) return;

    // 将当前项移到第一位
    const item = sortList.value.splice(index, 1)[0];
    sortList.value.unshift(item);

    // 设置搜索框显示该项标题
    searchKeyword.value = item.subject || '';

    // 高亮并滚动到第一位（置顶后的位置）
    highlightedIndex.value = 0;
    scrollToItem(0);
  }

  // 取消置顶
  function handleCancelTop(index: number) {
    const item = sortList.value[index];
    sortList.value.splice(index, 1);

    // 同时从allList中删除
    if (item?.id) {
      const allIndex = allList.value.findIndex(i => i.id === item.id);
      if (allIndex > -1) {
        allList.value.splice(allIndex, 1);
      }
    }

    // 清空搜索框和高亮状态
    searchKeyword.value = '';
    searchOptions.value = [];
    highlightedIndex.value = -1;
  }

  // 提交
  async function handleSubmit() {
    try {
      // 构建排序数据
      const sortData = sortList.value.map((item, index) => ({
        id: item.id,
        sortCode: index + 1,
      }));

      console.log('提交排序数据:', sortData);

      // 调用后端保存接口
      // 注意：此接口为临时接口，请在 src/api/pub/announcement/announcement.ts 中修改为真实的接口地址
      await saveTopSortApi(sortData);

      createMessage.success('置顶排序保存成功');
      closeModal();
      emit('success');
    } catch (error) {
      console.error('保存排序失败:', error);
      createMessage.error('保存排序失败');
    }
  }
</script>

<style lang="less" scoped>
  .top-sort-modal {
    .top-sort-container {
      .search-box {
        margin-bottom: 16px;

        .search-option-item {
          display: flex;
          align-items: center;
          gap: 8px;

          .option-index {
            color: #999;
            font-size: 12px;
            flex-shrink: 0;
          }

          .option-label {
            flex: 1;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
          }
        }
      }

      .list-container {
        border: 1px solid @border-color-base;
        border-radius: @border-radius-base;
        overflow: hidden;

        .list-header {
          display: flex;
          align-items: center;
          background-color: #fafafa;
          padding: 12px 16px;
          font-weight: 600;
          border-bottom: 1px solid @border-color-base;

          .column-sort {
            width: 120px;
            flex-shrink: 0;
          }

          .column-title {
            flex: 1;
            min-width: 0;
          }

          .column-action {
            width: 120px;
            flex-shrink: 0;
            text-align: center;
          }
        }

        .list-content {
          height: 400px;
          overflow-y: auto;

          .list-item {
            display: flex;
            align-items: center;
            padding: 12px 16px;
            border-bottom: 1px solid @border-color-base;
            transition: background-color 0.3s;

            &:hover {
              background-color: @selected-hover-bg;
            }

            &:last-child {
              border-bottom: none;
            }

            &.is-highlighted {
              background-color: #e6f7ff;
              border-left: 3px solid #1890ff;
              animation: highlight-flash 0.5s ease-in-out;
            }

            @keyframes highlight-flash {
              0%,
              100% {
                background-color: #e6f7ff;
              }
              50% {
                background-color: #bae7ff;
              }
            }

            .column-sort {
              width: 120px;
              flex-shrink: 0;
              display: flex;
              align-items: center;
              gap: 12px;

              .drag-handle {
                cursor: move;
                color: #999;
                font-size: 16px;
                display: flex;
                align-items: center;

                &:hover {
                  color: #1890ff;
                }
              }

              .sort-number {
                font-weight: 500;
                color: #666;
              }
            }

            .column-title {
              flex: 1;
              min-width: 0;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }

            .column-action {
              width: 120px;
              flex-shrink: 0;
              text-align: center;
              display: flex;
              justify-content: center;
              gap: 8px;
            }
          }
        }
      }
    }
  }
</style>
