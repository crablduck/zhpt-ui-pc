<template>
  <BasicModal v-bind="$attrs" class="transfer-modal" @register="registerModal" :width="800" :title="modalTitle" @ok="handleSubmit" destroyOnClose>
    <div class="transfer__body">
      <div class="transfer-pane left-pane">
        <div class="transfer-pane__tool">
          <a-input-search :placeholder="t('common.enterKeyword')" allowClear v-model:value="pagination.keyword" @search="handleSearch" />
        </div>
        <div class="transfer-pane__body transfer-pane__body-tab">
          <a-tabs v-model:activeKey="activeKey" :tabBarGutter="10" size="small" class="pane-tabs">
            <a-tab-pane key="1" tab="部门"></a-tab-pane>
            <a-tab-pane key="2" tab="角色"></a-tab-pane>
            <a-tab-pane key="3" tab="岗位"></a-tab-pane>
            <a-tab-pane key="4" tab="分组"></a-tab-pane>
          </a-tabs>
          <template v-if="activeKey === '1'">
            <BasicTree
              v-if="!isAsync"
              class="tree-main"
              ref="treeRef"
              :treeData="treeData"
              :load-data="onLoadData"
              :loading="loading"
              :key="treeKey"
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
          </template>
          <BasicTree
            class="tree-main"
            :treeData="ableList"
            @select="handleSelect"
            ref="treeRef"
            :fieldNames="getFieldNames"
            defaultExpandAll
            :loading="loading"
            v-if="['2', '3', '4', 'system'].includes(activeKey)" />
        </div>
      </div>
      <div class="transfer-pane right-pane">
        <div class="transfer-pane__tool">
          <span>已选</span>
          <span class="remove-all-btn" @click="removeAll">清空列表</span>
        </div>
        <div class="transfer-pane__body">
          <ScrollContainer>
            <template v-if="selectedData.length">
              <div v-for="(item, index) in getSelectedTree" :key="index" class="selected-item-user-multiple">
                <template v-if="item.children.length">
                  <p class="selected-item-title">
                    <i :class="item.icon"></i><span>{{ item.fullName }}</span>
                  </p>
                  <div v-for="(child, i) in item.children" :key="i" class="selected-item selected-item-user">
                    <div class="selected-item-main">
                      <a-avatar :size="36" :src="apiUrl + child.headIcon" class="selected-item-headIcon" v-if="child.type === 'user'"></a-avatar>
                      <div class="selected-item-icon" v-else>{{ child.fullName.substring(0, 1) }}</div>
                      <div class="selected-item-text">
                        <p class="name">{{ child.fullName }}</p>
                        <p class="organize" :title="child.organize">{{ child.organize }}</p>
                      </div>
                      <delete-outlined class="delete-btn" @click="removeMulData(child.id)" />
                    </div>
                  </div>
                </template>
              </div>
            </template>
            <zhpt-empty v-if="!selectedData.length" />
          </ScrollContainer>
        </div>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { getImUserSelector, getSelectedList } from '/@/api/permission/user';
  import { DeleteOutlined } from '@ant-design/icons-vue';
  import { computed, ref, unref, watch, reactive, nextTick } from 'vue';
  import { BasicModal, useModalInner, useModal } from '/@/components/Modal';
  import { BasicTree, TreeActionType } from '/@/components/Tree';
  import { ScrollContainer, ScrollActionType } from '/@/components/Container';
  import { useGlobSetting } from '/@/hooks/setting';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useOrganizeStore } from '/@/store/modules/organize';
  import { cloneDeep } from 'lodash-es';
  import { useMessage } from '/@/hooks/web/useMessage';

  const defaultSelectedList = [
    { id: 'department', type: 'department', fullName: '部门', icon: 'icon-zhpt icon-zhpt-tree-department1', children: [] },
    { id: 'position', type: 'position', fullName: '岗位', icon: 'icon-zhpt icon-zhpt-tree-position1', children: [] },
    { id: 'user', type: 'user', fullName: '用户', icon: 'icon-zhpt icon-zhpt-tree-user2', children: [] },
    { id: 'group', type: 'group', fullName: '分组', icon: 'icon-zhpt icon-zhpt-generator-group1', children: [] },
    { id: 'role', type: 'role', fullName: '角色', icon: 'icon-zhpt icon-zhpt-generator-role', children: [] },
  ];

  defineOptions({ name: 'AdvancedUsersSelectModal', inheritAttrs: false });

  const props = defineProps({
    modalTitle: { type: String, default: '选择用户' },
  });

  const emit = defineEmits(['select', 'register']);

  const { t } = useI18n();
  const { createMessage } = useMessage();
  const organizeStore = useOrganizeStore();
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
  const activeKey = ref('');
  const infiniteBody = ref<Nullable<ScrollActionType>>(null);
  const treeData = ref<any[]>([]);
  const ableList = ref<any[]>([]);
  const loading = ref(false);

  const [registerModal, { changeLoading, closeModal, changeOkLoading }] = useModalInner(init);

  // 发出register事件
  emit('register', registerModal);

  const getSelectedTree = computed(() => {
    const selectedTree: any[] = cloneDeep(defaultSelectedList);
    for (let i = 0; i < selectedData.value.length; i++) {
      const item = selectedData.value[i];
      const type = item.type == 'company' ? 'department' : item.type;
      inner: for (let i = 0; i < selectedTree.length; i++) {
        if (selectedTree[i].type === type) {
          selectedTree[i].children.push({
            ...item,
            type: type,
          });
          break inner;
        }
      }
    }
    return selectedTree;
  });

  const getFieldNames = computed(() => (activeKey.value === '2' ? { key: 'onlyId' } : { key: 'id' }));

  watch(
    () => activeKey.value,
    val => {
      if (!val) return;
      pagination.keyword = '';
      nodeId.value = '0';
      isAsync.value = false;
      initData();
    },
  );

  function init(data) {
    pagination.keyword = '';
    pagination.currentPage = 1;
    isAsync.value = false;
    nodeId.value = '0';
    activeKey.value = '1';
    treeData.value = [];
    ableList.value = [];
    finish.value = false;

    // 如果传入了预选数据，则进行回填
    if (data && data.preSelectedUsers && Array.isArray(data.preSelectedUsers)) {
      console.log('AdvancedUsersSelectModal: 收到预选数据:', data.preSelectedUsers);
      // 将传入的用户数据转换为selectedData需要的格式
      selectedData.value = data.preSelectedUsers.map(user => {
        const originalId = user.id || user.userId;
        const userType = user.type || 'user';

        // 构建符合组件要求的数据格式
        const userItem = {
          id: originalId + '--' + userType, // 必须的格式：originalId--type
          type: userType,
          fullName: user.fullName || user.userName || user.name || '',
          organize: user.organize || user.departmentName || user.deptName || '',
          headIcon: user.headIcon || '',
          userAccount: user.userAccount || user.account || '',
          account: user.account || user.userAccount || '',
          // 保留原始数据
          ...user,
        };
        console.log('AdvancedUsersSelectModal: 转换后的用户数据:', userItem);
        return userItem;
      });
      console.log('AdvancedUsersSelectModal: 最终selectedData:', selectedData.value);
    } else {
      selectedData.value = [];
      console.log('AdvancedUsersSelectModal: 没有预选数据，清空selectedData');
    }

    initData();
  }

  function handleSearch(val) {
    treeKey.value = +new Date();
    nodeId.value = '0';
    treeData.value = [];
    pagination.currentPage = 1;
    isAsync.value = !!pagination.keyword;
    finish.value = false;
    if (isAsync.value && activeKey.value === '1') {
      nextTick(() => {
        bindScroll();
      });
    }
    if (activeKey.value === '1') return initData();
    nextTick(() => {
      const tree = unref(treeRef);
      if (tree) {
        tree.setSearchValue(val);
      }
    });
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
    if (data?.disabled) return;
    handleNodeClick(data);
  }

  function handleNodeClick(data) {
    const usableList = ['company', 'department', 'role', 'position', 'group', 'user', 'system'];
    if (!usableList.includes(data.type)) return;
    const boo = selectedData.value.some(o => o.id === data.id + '--' + data.type);
    if (boo) return;
    const item = cloneDeep(data);
    const originalId = item.id;
    item.id = originalId + '--' + item.type;
    // 确保保存账号信息
    if (!item.userAccount && item.account) {
      item.userAccount = item.account;
    }
    if (!item.account && item.userAccount) {
      item.account = item.userAccount;
    }
    selectedData.value.push(item);
  }

  function removeAll() {
    selectedData.value = [];
  }

  function removeMulData(id) {
    const index = selectedData.value.findIndex(o => o.id == id);
    if (index != -1) selectedData.value.splice(index, 1);
  }

  function getTree() {
    const tree = unref(treeRef);
    if (!tree) {
      throw new Error('tree is null!');
    }
    return tree;
  }

  function handleSubmit() {
    const users = unref(selectedData).map(o => {
      // 提取原始ID（去掉--type后缀）
      const originalId = o.id.includes('--') ? o.id.split('--')[0] : o.id;

      return {
        id: originalId,
        type: o.type,
        fullName: o.fullName,
        userName: o.fullName, // 同时保存为userName，保持兼容性
        name: o.fullName, // 同时保存为name，保持兼容性
        organize: o.organize,
        departmentName: o.organize, // 同时保存为departmentName，保持兼容性
        deptName: o.organize, // 同时保存为deptName，保持兼容性
        headIcon: o.headIcon,
        userAccount: o.userAccount || o.account || '', // 保存账号信息
        account: o.userAccount || o.account || '',
      };
    });
    emit('select', users);
    closeModal();
  }

  function onLoadData(node) {
    nodeId.value = node.id;
    return new Promise((resolve: (value?: unknown) => void) => {
      getImUserSelector(nodeId.value).then(res => {
        const list = res.data.list;
        const tree = unref(treeRef);
        if (tree) {
          tree.updateNodeByKey(node.eventKey, { children: list, isLeaf: !list.length });
        }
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
        if (treeData.value.length && nodeId.value == '0') {
          const tree = unref(treeRef);
          if (tree) {
            tree.setExpandedKeys([treeData.value[0].id]);
          }
        }
      }
      loading.value = false;
    });
  }

  async function initData() {
    ableList.value = [];
    if (activeKey.value === '1') return getAllList();
    loading.value = true;
    if (activeKey.value === '2') ableList.value = await organizeStore.getRoleTree();
    if (activeKey.value === '3') ableList.value = await organizeStore.getPositionTree();
    if (activeKey.value === '4') ableList.value = await organizeStore.getGroupTree();
    nextTick(() => {
      const tree = unref(treeRef);
      if (tree) {
        tree.setSearchValue('');
      }
    });
    loading.value = false;
  }

  // useModalInner会自动处理register，不需要手动暴露方法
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
            .pane-tabs {
              .ant-tabs-content-holder {
                height: calc(100% - 46px);
                overflow: hidden;
              }
            }
          }

          .tree-main {
            height: 100%;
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

      &-user-multiple {
        .selected-item-title {
          margin: 0 0 8px;
          padding: 8px 12px;
          background-color: #fafafa;
          font-size: 12px;
          font-weight: 500;
          color: #666;
          display: flex;
          align-items: center;
          gap: 8px;

          i {
            font-size: 14px;
          }
        }
      }
    }
  }
</style>
