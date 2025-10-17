<template>
  <div :class="[$attrs.class, 'select-tag-list']">
    <a-button preIcon="icon-zhpt icon-zhpt-btn-add" @click="openSelectModal">{{ modalTitle }}</a-button>
    <div class="tags">
      <a-tag class="!mt-10px" :closable="!disabled" v-for="(item, i) in selectedUsers" :key="item.id" @close="onTagClose(i)">{{ item.fullName }}</a-tag>
    </div>
  </div>
  
  <a-modal
    v-model:visible="visible"
    :title="modalTitle"
    :width="800"
    class="transfer-modal"
    @ok="handleSubmit"
    centered
    :maskClosable="false"
    :keyboard="false">
    <template #closeIcon>
      <ModalClose :canFullscreen="false" @cancel="handleCancel" />
    </template>
    <div class="transfer__body">
      <div class="transfer-pane left-pane">
        <div class="transfer-pane__tool">
          <a-input-search :placeholder="t('common.enterKeyword')" allowClear v-model:value="searchKeyword" @search="handleSearch" />
        </div>
        <div class="transfer-pane__body">
          <div class="custom-title">{{ scopeTitle }}</div>
          <ScrollContainer v-loading="loading">
            <div v-for="item in filteredAvailableUsers" :key="item.id" class="selected-item selected-item-user" @click="handleUserClick(item)">
              <div class="selected-item-main">
                <a-avatar :size="36" :src="apiUrl + item.headIcon" class="selected-item-headIcon" />
                <div class="selected-item-text">
                  <p class="name">{{ item.fullName }}</p>
                  <p class="organize" :title="item.organize">{{ item.organize }}</p>
                </div>
              </div>
            </div>
            <ZhptEmpty v-if="!filteredAvailableUsers.length" />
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
            <template v-if="selectedUsers.length">
              <div v-for="(item, i) in selectedUsers" :key="i" class="selected-item selected-item-user">
                <div class="selected-item-main">
                  <a-avatar :size="36" :src="apiUrl + item.headIcon" class="selected-item-headIcon" />
                  <div class="selected-item-text">
                    <p class="name">{{ item.fullName }}</p>
                    <p class="organize" :title="item.organize">{{ item.organize }}</p>
                  </div>
                  <delete-outlined class="delete-btn" @click="removeUser(i)" />
                </div>
              </div>
            </template>
            <ZhptEmpty v-else />
          </ScrollContainer>
        </div>
      </div>
    </div>
  </a-modal>
</template>

<script lang="ts" setup>
  import { ref, computed, watch } from 'vue';
  import { DeleteOutlined } from '@ant-design/icons-vue';
  import { ScrollContainer } from '/@/components/Container';
  import ModalClose from '/@/components/Modal/src/components/ModalClose.vue';
  import { ZhptEmpty } from '/@/components/Zhpt/Empty';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useGlobSetting } from '/@/hooks/setting';
  import { getSelectedList } from '/@/api/permission/user';
  import { cloneDeep } from 'lodash-es';

  defineOptions({ name: 'ScopedUsersSelect', inheritAttrs: false });

  interface User {
    id: string;
    fullName: string;
    headIcon?: string;
    organize?: string;
    type?: string;
  }

  interface Props {
    value?: string[];
    modalTitle?: string;
    scopeTitle?: string;
    availableUsers?: User[]; // 可选择的用户范围
    availableUserIds?: string[]; // 可选择的用户ID列表（用于异步获取用户信息）
    disabled?: boolean;
    placeholder?: string;
  }

  const props = withDefaults(defineProps<Props>(), {
    value: () => [],
    modalTitle: '选择人员',
    scopeTitle: '可选人员',
    availableUsers: () => [],
    availableUserIds: () => [],
    disabled: false,
    placeholder: '请选择人员'
  });

  const emit = defineEmits(['update:value', 'change']);

  const { t } = useI18n();
  const globSetting = useGlobSetting();
  const apiUrl = ref(globSetting.apiUrl);

  const visible = ref(false);
  const loading = ref(false);
  const searchKeyword = ref('');
  const selectedUsers = ref<User[]>([]);
  const fetchedUsers = ref<User[]>([]); // 通过API获取的用户信息

  // 调试信息
  console.log('ScopedUsersSelect setup - props:', props);

  // 合并所有可用用户（直接传入的 + 通过ID获取的）
  const allAvailableUsers = computed(() => {
    return [...props.availableUsers, ...fetchedUsers.value];
  });

  // 过滤后的可选用户
  const filteredAvailableUsers = computed(() => {
    if (!searchKeyword.value) {
      return allAvailableUsers.value.filter(user => 
        !selectedUsers.value.some(selected => selected.id === user.id)
      );
    }
    
    return allAvailableUsers.value.filter(user => {
      const matchesSearch = user.fullName.toLowerCase().includes(searchKeyword.value.toLowerCase()) ||
                           (user.organize && user.organize.toLowerCase().includes(searchKeyword.value.toLowerCase()));
      const notSelected = !selectedUsers.value.some(selected => selected.id === user.id);
      return matchesSearch && notSelected;
    });
  });

  // 监听value变化，更新selectedUsers
  watch(
    () => props.value,
    (newValue) => {
      if (!newValue || !newValue.length) {
        selectedUsers.value = [];
        return;
      }
      
      // 根据ID从所有可用用户中找到对应的用户信息
      selectedUsers.value = newValue.map(id => {
        const user = allAvailableUsers.value.find(u => u.id === id);
        return user || { id, fullName: id, headIcon: '', organize: '' };
      }).filter(Boolean);
    },
    { immediate: true, deep: true }
  );

  // 监听availableUserIds变化，异步获取用户信息
  watch(
    () => props.availableUserIds,
    async (newUserIds) => {
      console.log('ScopedUsersSelect availableUserIds watch triggered:', newUserIds);
      if (!newUserIds || !newUserIds.length) {
        console.log('ScopedUsersSelect: No userIds provided, clearing fetchedUsers');
        fetchedUsers.value = [];
        return;
      }
      
      console.log('ScopedUsersSelect availableUserIds changed:', newUserIds);
      loading.value = true;
      
      try {
        // 处理用户ID，去掉可能的--user后缀
        const cleanUserIds = newUserIds.map(id => 
          id.includes('--user') ? id.replace('--user', '') : id
        );
        
        const res = await getSelectedList(cleanUserIds);
        if (res && res.data && res.data.list) {
          fetchedUsers.value = res.data.list.map(user => ({
            id: user.id + '--user', // 保持与原始ID格式一致
            fullName: user.fullName || user.realName || user.id,
            headIcon: user.headIcon || '/api/file/Image/userAvatar/001.png',
            organize: user.organize || user.organizeName || '未知组织'
          }));
          console.log('ScopedUsersSelect fetchedUsers:', fetchedUsers.value);
        }
      } catch (error) {
        console.error('获取用户信息失败:', error);
        // 失败时使用ID作为显示名称
        fetchedUsers.value = newUserIds.map(id => ({
          id,
          fullName: id,
          headIcon: '/api/file/Image/userAvatar/001.png',
          organize: '未知组织'
        }));
      } finally {
        loading.value = false;
      }
    },
    { deep: true, immediate: true }
  );

  // 监听availableUsers变化，更新selectedUsers
  watch(
    () => props.availableUsers,
    (newUsers) => {
      console.log('ScopedUsersSelect availableUsers changed:', newUsers);
    },
    { deep: true, immediate: true }
  );

  function openSelectModal() {
    if (props.disabled) return;
    visible.value = true;
    searchKeyword.value = '';
  }

  function handleCancel() {
    visible.value = false;
    searchKeyword.value = '';
  }

  function handleSubmit() {
    const selectedIds = selectedUsers.value.map(user => user.id);
    emit('update:value', selectedIds);
    emit('change', selectedIds);
    visible.value = false;
    searchKeyword.value = '';
  }

  function handleSearch() {
    // 搜索逻辑已在computed中处理
  }

  function handleUserClick(user: User) {
    if (selectedUsers.value.some(selected => selected.id === user.id)) return;
    
    selectedUsers.value.push(cloneDeep(user));
  }

  function removeUser(index: number) {
    selectedUsers.value.splice(index, 1);
  }

  function removeAll() {
    selectedUsers.value = [];
  }

  function onTagClose(index: number) {
    if (props.disabled) return;
    removeUser(index);
    
    // 立即更新值
    const selectedIds = selectedUsers.value.map(user => user.id);
    emit('update:value', selectedIds);
    emit('change', selectedIds);
  }
</script>

<style lang="less" scoped>
  .select-tag-list {
    .tags {
      margin-top: 8px;
      
      .ant-tag {
        margin-right: 8px;
        margin-bottom: 8px;
      }
    }
  }

  .transfer-modal {
    .transfer__body {
      display: flex;
      height: 400px;
      border: 1px solid #d9d9d9;
      border-radius: 6px;

      .transfer-pane {
        flex: 1;
        display: flex;
        flex-direction: column;

        &.left-pane {
          border-right: 1px solid #d9d9d9;
        }

        .transfer-pane__tool {
          padding: 12px;
          border-bottom: 1px solid #d9d9d9;
          background-color: #fafafa;

          .remove-all-btn {
            color: #1890ff;
            cursor: pointer;
            float: right;

            &:hover {
              color: #40a9ff;
            }
          }
        }

        .transfer-pane__body {
          flex: 1;
          overflow: hidden;

          .custom-title {
            padding: 8px 12px;
            background-color: #f5f5f5;
            border-bottom: 1px solid #d9d9d9;
            font-size: 12px;
            color: #666;
          }

          .selected-item {
            padding: 8px 12px;
            cursor: pointer;
            border-bottom: 1px solid #f0f0f0;

            &:hover {
              background-color: #f5f5f5;
            }

            &.selected-item-user {
              .selected-item-main {
                display: flex;
                align-items: center;

                .selected-item-headIcon {
                  margin-right: 12px;
                }

                .selected-item-text {
                  flex: 1;
                  min-width: 0;

                  .name {
                    margin: 0;
                    font-size: 14px;
                    color: #333;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                  }

                  .organize {
                    margin: 2px 0 0 0;
                    font-size: 12px;
                    color: #999;
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                  }
                }

                .delete-btn {
                  color: #999;
                  cursor: pointer;
                  margin-left: 8px;

                  &:hover {
                    color: #ff4d4f;
                  }
                }
              }
            }
          }
        }
      }
    }
  }
</style>
