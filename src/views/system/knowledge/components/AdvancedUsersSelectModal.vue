<template>
  <BasicModal v-bind="$attrs" class="transfer-modal" @register="registerModal" :width="800" :title="modalTitle" @ok="handleSubmit" destroyOnClose>
    <div class="transfer__body">
      <div class="transfer-pane left-pane">
        <div class="transfer-pane__tool">
          <a-input-search :placeholder="t('common.enterKeyword')" allowClear v-model:value="pagination.keyword" @search="handleSearch" />
        </div>
        <div class="transfer-pane__body transfer-pane__body-tab">
          <div class="custom-title">全部数据</div>
          <BasicTree
            v-if="!isAsync"
            class="tree-main"
            ref="treeRef"
            :treeData="treeData"
            :load-data="onLoadData"
            :loading="loading"
            :key="treeKey"
            clickRowToExpand
            @select="handleSelect" />
          <ScrollContainer v-loading="loading && pagination.currentPage === 1" v-else ref="infiniteBody">
            <div v-for="item in treeData" :key="item.id" class="selected-item selected-item-user" @click="handleNodeClick(item)">
              <div class="selected-item-main">
                <a-avatar :size="36" :src="apiUrl + item.headIcon" class="selected-item-headIcon" />
                <div class="selected-item-text">
                  <p class="name">{{ item.fullName }}</p>
                  <p class="organize" :title="item.organize">{{ item.organize }}</p>
                </div>
              </div>
            </div>
            <zhpt-empty v-if="!treeData.length" />
          </ScrollContainer>
        </div>
      </div>
      <div class="transfer-pane right-pane">
        <div class="transfer-pane__tool">
          <span>已选</span>
          <span class="remove-all-btn" @click="removeAll">清空列表</span>
        </div>
        <div class="transfer-pane__body">
          <ScrollContainer>
            <div v-for="(item, i) in selectedData" :key="i" class="selected-item selected-item-user">
              <div class="selected-item-main">
                <a-avatar :size="36" :src="apiUrl + item.headIcon" class="selected-item-headIcon" />
                <div class="selected-item-text">
                  <p class="name">{{ item.fullName }}</p>
                  <p class="organize" :title="item.organize">{{ item.organize }}</p>
                </div>
                <delete-outlined class="delete-btn" @click="removeData(i)" />
              </div>
            </div>
            <zhpt-empty v-if="!selectedData.length" />
          </ScrollContainer>
        </div>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { getImUserSelector, getUserInfoList } from '/@/api/permission/user';
  import { DeleteOutlined } from '@ant-design/icons-vue';
  import { ref, unref, reactive, nextTick } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicTree, TreeActionType } from '/@/components/Tree';
  import { ScrollContainer, ScrollActionType } from '/@/components/Container';
  import { useGlobSetting } from '/@/hooks/setting';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { cloneDeep } from 'lodash-es';

  defineOptions({ name: 'AdvancedUsersSelectModal', inheritAttrs: false });

  const props = defineProps({
    modalTitle: { type: String, default: '选择用户' },
  });

  const emit = defineEmits(['select', 'register']);

  const { t } = useI18n();
  const globSetting = useGlobSetting();
  const apiUrl = ref(globSetting.apiUrl);
  const treeRef = ref<Nullable<TreeActionType>>(null);
  const selectedData = ref<any[]>([]);
  const nodeId = ref('0');
  const treeKey = ref(+new Date());
  const pagination = reactive({
    keyword: '',
    currentPage: 1,
    pageSize: 20,
  });
  const finish = ref<boolean>(false);
  const isAsync = ref<boolean>(false);
  const infiniteBody = ref<Nullable<ScrollActionType>>(null);
  const treeData = ref<any[]>([]);
  const loading = ref(false);

  const [registerModal, { closeModal }] = useModalInner(init);

  // 发出register事件
  emit('register', registerModal);

  async function init(data) {
    pagination.keyword = '';
    pagination.currentPage = 1;
    isAsync.value = false;
    nodeId.value = '0';
    treeData.value = [];
    finish.value = false;
    selectedData.value = [];

    // 加载数据
    await getAllList();

    // 预填充数据
    if (data && data.preSelectedIds && data.preSelectedIds.length > 0) {
      await loadPreSelectedUsers(data.preSelectedIds);
    }
  }

  // 预填充用户数据
  async function loadPreSelectedUsers(ids: string[]) {
    if (!ids || ids.length === 0) return;

    try {
      const res = await getUserInfoList(ids);
      if (res.data && res.data.list) {
        selectedData.value = res.data.list.map(user => ({
          id: user.id,
          fullName: user.fullName,
          organize: user.organize,
          headIcon: user.headIcon,
          type: 'user',
        }));
      }
    } catch (error) {
      console.error('加载预选用户失败:', error);
    }
  }

  function handleSearch() {
    treeKey.value = +new Date();
    nodeId.value = '0';
    treeData.value = [];
    pagination.currentPage = 1;
    isAsync.value = !!pagination.keyword;
    finish.value = false;
    if (isAsync.value) {
      nextTick(() => {
        bindScroll();
      });
    }
    getAllList();
  }

  function bindScroll() {
    const bodyRef = infiniteBody.value;
    const vBody = bodyRef?.getScrollWrap();
    vBody?.addEventListener('scroll', () => {
      if (vBody.scrollHeight - vBody.clientHeight - vBody.scrollTop <= 200 && !loading.value && !finish.value) {
        pagination.currentPage += 1;
        getAllList();
      }
    });
  }

  function handleSelect(keys) {
    if (!keys.length) return;
    const tree = unref(treeRef);
    if (!tree) return;
    const data = tree.getSelectedNode(keys[0]);
    if (data?.disabled || data?.type !== 'user') return;
    handleNodeClick(data);
  }

  function handleNodeClick(data) {
    if (data.type !== 'user') return;
    const boo = selectedData.value.some(o => o.id === data.id);
    if (boo) return;
    selectedData.value.push(cloneDeep(data));
  }

  function removeAll() {
    selectedData.value = [];
  }

  function removeData(index: number) {
    selectedData.value.splice(index, 1);
  }

  function getTree() {
    const tree = unref(treeRef);
    if (!tree) {
      throw new Error('tree is null!');
    }
    return tree;
  }

  function handleSubmit() {
    const users = unref(selectedData).map(o => ({
      id: o.id,
      fullName: o.fullName,
      organize: o.organize,
      headIcon: o.headIcon,
    }));
    emit('select', users);
    closeModal();
  }

  function onLoadData(node) {
    nodeId.value = node.id;
    return new Promise((resolve: (value?: unknown) => void) => {
      getImUserSelector(nodeId.value).then(res => {
        const list = res.data.list;
        getTree().updateNodeByKey(node.eventKey, { children: list, isLeaf: !list.length });
        resolve();
      });
    });
  }

  function getAllList() {
    loading.value = true;
    if (pagination.keyword) nodeId.value = '0';
    getImUserSelector(nodeId.value, pagination).then(res => {
      if (pagination.keyword) {
        if (res.data.list.length < pagination.pageSize) finish.value = true;
        treeData.value = [...treeData.value, ...res.data.list];
      } else {
        treeData.value = res.data.list;
        if (treeData.value.length && nodeId.value == '0' && !isAsync.value) {
          const tree = unref(treeRef);
          if (tree) {
            tree.setExpandedKeys([treeData.value[0].id]);
          }
        }
      }
      loading.value = false;
    });
  }
</script>

<style lang="less" scoped>
  .transfer-modal {
    .transfer__body {
      display: flex;
      height: 500px;

      .transfer-pane {
        flex: 1;
        border: 1px solid #f0f0f0;
        border-radius: 6px;
        margin: 0 8px;
        display: flex;
        flex-direction: column;

        &.left-pane {
          margin-left: 0;
        }

        &.right-pane {
          margin-right: 0;
        }

        &__tool {
          padding: 12px;
          border-bottom: 1px solid #f0f0f0;
          display: flex;
          justify-content: space-between;
          align-items: center;

          .remove-all-btn {
            color: #1890ff;
            cursor: pointer;
            font-size: 12px;

            &:hover {
              color: #40a9ff;
            }
          }
        }

        &__body {
          flex: 1;
          overflow: hidden;

          &.transfer-pane__body-tab {
            display: flex;
            flex-direction: column;

            .custom-title {
              padding: 12px 16px;
              font-size: 14px;
              font-weight: 500;
              color: #333;
              border-bottom: 1px solid #f0f0f0;
              background-color: #fafafa;
            }

            .pane-tabs {
              .ant-tabs-content-holder {
                height: calc(100% - 46px);
                overflow: hidden;
              }
            }
          }

          .tree-main {
            height: calc(100% - 46px);
            overflow: auto;
          }
        }
      }
    }

    .selected-item {
      padding: 8px 12px;
      border-bottom: 1px solid #f5f5f5;
      cursor: pointer;
      transition: background-color 0.3s;

      &:hover {
        background-color: #f5f5f5;
      }

      &-user {
        .selected-item-main {
          display: flex;
          align-items: center;
          gap: 12px;

          .selected-item-headIcon {
            flex-shrink: 0;
          }

          .selected-item-icon {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background-color: #1890ff;
            color: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            font-weight: 500;
            flex-shrink: 0;
          }

          .selected-item-text {
            flex: 1;
            min-width: 0;

            .name {
              margin: 0 0 4px;
              font-size: 14px;
              font-weight: 500;
              color: #333;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }

            .organize {
              margin: 0;
              font-size: 12px;
              color: #666;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
          }

          .delete-btn {
            color: #ff4d4f;
            cursor: pointer;
            font-size: 16px;
            flex-shrink: 0;

            &:hover {
              color: #ff7875;
            }
          }
        }
      }
    }
  }
</style>
