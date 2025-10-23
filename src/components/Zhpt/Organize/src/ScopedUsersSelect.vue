<template>
  <div :class="[$attrs.class, 'select-tag-list']">
    <a-button preIcon="icon-zhpt icon-zhpt-btn-add" @click="openSelectModal">{{ modalTitle }}</a-button>
    <div class="tags">
      <a-tag class="!mt-10px" :closable="!disabled" v-for="(item, i) in selectedUsers" :key="item.id" @close="onTagClose(i)">{{ item.fullName }}</a-tag>
    </div>
  </div>
  
  <BasicModal
    @register="registerModal"
    :title="modalTitle"
    :width="800"
    :height="600"
    class="transfer-modal"
    @ok="handleSubmit"
    :maskClosable="false"
    :keyboard="false">
    <div class="transfer__body">
      <div class="transfer-pane left-pane">
        <div class="transfer-pane__tool">
          <a-input-search :placeholder="t('common.enterKeyword')" allowClear v-model:value="searchKeyword" @search="handleSearch" />
        </div>
        <div class="transfer-pane__body">
          <div class="custom-title">{{ scopeTitle }}</div>
          <ScrollContainer v-loading="loading" class="user-scroll-container">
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
          <ScrollContainer class="user-scroll-container">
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
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, watch } from 'vue';
  import { DeleteOutlined } from '@ant-design/icons-vue';
  import { ScrollContainer } from '/@/components/Container';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { ZhptEmpty } from '/@/components/Zhpt/Empty';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useGlobSetting } from '/@/hooks/setting';
  import { getSelectedList, getImUserSelector, getUserSelector } from '/@/api/permission/user';
  import { useUserStore } from '/@/store/modules/user';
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
    isDepartmentScope?: boolean; // 是否为部门范围
    isAllUsersScope?: boolean; // 是否为全院范围
  }

  const props = withDefaults(defineProps<Props>(), {
    value: () => [],
    modalTitle: '选择人员',
    scopeTitle: '可选人员',
    availableUsers: () => [],
    availableUserIds: () => [],
    disabled: false,
    placeholder: '请选择人员',
    isDepartmentScope: false,
    isAllUsersScope: false
  });

  console.log('ScopedUsersSelect setup - props:', {
    isDepartmentScope: props.isDepartmentScope,
    availableUserIds: props.availableUserIds,
    modalTitle: props.modalTitle,
    scopeTitle: props.scopeTitle
  });

  const emit = defineEmits(['update:value', 'change']);

  const { t } = useI18n();
  const globSetting = useGlobSetting();
  const userStore = useUserStore();
  const apiUrl = ref(globSetting.apiUrl);

  const loading = ref(false);
  const searchKeyword = ref('');
  const selectedUsers = ref<User[]>([]);
  const fetchedUsers = ref<User[]>([]); // 通过API获取的用户信息

  const [registerModal, { setModalProps, closeModal }] = useModalInner(() => {
    // 模态框打开时的初始化逻辑
    searchKeyword.value = '';
  });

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

  // 监听 isDepartmentScope 变化，获取部门用户
  watch(
    () => props.isDepartmentScope,
    async (isDept) => {
      console.log('ScopedUsersSelect isDepartmentScope watch triggered:', isDept);
      if (isDept) {
        try {
          loading.value = true;
          console.log('开始获取部门用户信息');
          
          const userInfo = userStore.getUserInfo;
          const currentDeptId = userInfo?.departmentId || userInfo?.organizeId;
          
          if (!currentDeptId) {
            console.warn('无法获取当前用户的部门ID');
            fetchedUsers.value = [];
            return;
          }
          
          console.log('当前用户部门ID:', currentDeptId);
          
          const res = await getImUserSelector(currentDeptId, {});
          console.log('部门用户API响应:', res);
          
          if (res && res.code === 200 && res.data) {
            console.log('部门用户API返回的原始数据:', res.data);
            
            // 处理不同的数据结构
            let userData: any[] = [];
            
            if (Array.isArray(res.data)) {
              // 直接是数组
              userData = res.data;
            } else if (res.data.list && Array.isArray(res.data.list)) {
              // 数据在list字段中
              userData = res.data.list;
            } else if (res.data.data && Array.isArray(res.data.data)) {
              // 数据在data字段中
              userData = res.data.data;
            }
            
            if (userData.length > 0) {
              console.log('提取的用户数据:', userData);
              
              const users = userData.map((user: any) => ({
                id: user.id,
                fullName: user.fullName || user.realName || user.userName || user.account,
                headIcon: user.headIcon ? (user.headIcon.startsWith('/api/') ? user.headIcon : `/api/file/Image/userAvatar/${user.headIcon}`) : '/api/file/Image/userAvatar/001.png',
                organize: user.organize || user.organizeName || user.departmentName || '未知组织'
              }));
              
              console.log('格式化后的部门用户数据:', users);
              fetchedUsers.value = users;
            } else {
              console.warn('未找到有效的用户数据');
              fetchedUsers.value = [];
            }
          }
        } catch (error) {
          console.error('获取部门用户失败:', error);
          fetchedUsers.value = [];
        } finally {
          loading.value = false;
        }
      }
    },
    { immediate: true }
  );

  // 监听 isAllUsersScope 变化，获取全院用户
  watch(
    () => props.isAllUsersScope,
    async (isAllUsers) => {
      console.log('ScopedUsersSelect isAllUsersScope watch triggered:', isAllUsers);
      if (isAllUsers) {
        try {
          loading.value = true;
          console.log('开始获取全院用户信息');
          
          const res = await getUserSelector();
          console.log('全院用户API响应:', res);
          
          if (res && res.code === 200 && res.data) {
            console.log('全院用户API返回的原始数据:', res.data);
            
            // 从树形结构中提取所有用户
            console.log('开始解析树形数据结构...');
            const userData = extractAllUsersFromTree(res.data);
            
            if (userData.length > 0) {
              console.log('提取的全院用户数据:', userData);
              console.log('用户数量:', userData.length);
              
              const users = userData.map((user: any) => ({
                id: user.id,
                fullName: user.fullName,
                headIcon: user.headIcon ? (user.headIcon.startsWith('/api/') ? user.headIcon : `/api/file/Image/userAvatar/${user.headIcon}`) : '/api/file/Image/userAvatar/001.png',
                organize: user.organize
              }));
              
              console.log('格式化后的全院用户数据:', users);
              fetchedUsers.value = users;
            } else {
              console.warn('未找到有效的全院用户数据');
              fetchedUsers.value = [];
            }
          }
        } catch (error) {
          console.error('获取全院用户失败:', error);
          fetchedUsers.value = [];
        } finally {
          loading.value = false;
        }
      }
    },
    { immediate: true }
  );

  // 从树形结构中递归提取所有用户
  function extractAllUsersFromTree(treeData: any): any[] {
    const users: any[] = [];
    
    function traverse(nodes: any[], parentPath: string[] = []) {
      if (!Array.isArray(nodes)) return;
      
      nodes.forEach(node => {
        console.log('处理节点:', { type: node.type, fullName: node.fullName, id: node.id, parentPath });
        
        // 如果是用户节点，添加到结果中
        if (node.type === 'user' && node.id) {
          // 构建组织路径：从根到当前用户的完整路径
          const organizePath = [...parentPath];
          if (node.organize) {
            organizePath.push(node.organize);
          }
          
          users.push({
            id: node.id,
            fullName: node.fullName || node.realName || node.userName || node.account,
            headIcon: node.headIcon,
            organize: organizePath.length > 0 ? organizePath.join('/') : (node.organize || ''),
            type: node.type
          });
        } else if (node.type === 'organize' || node.type === 'department' || node.type === 'company') {
          // 如果是组织节点，更新路径并继续递归
          const newPath = [...parentPath];
          if (node.fullName) {
            newPath.push(node.fullName);
          }
          
          // 递归处理子节点
          if (node.children && Array.isArray(node.children)) {
            traverse(node.children, newPath);
          }
        }
        
        // 对于其他类型的节点，也递归处理子节点
        if (node.children && Array.isArray(node.children) && node.type !== 'organize' && node.type !== 'department' && node.type !== 'company') {
          traverse(node.children, parentPath);
        }
      });
    }
    
    // 如果数据直接是数组，开始遍历
    if (Array.isArray(treeData)) {
      traverse(treeData);
    } else if (treeData && typeof treeData === 'object') {
      // 如果数据是对象，可能包含在某个字段中
      const possibleArrays = [treeData.list, treeData.data, treeData];
      for (const arr of possibleArrays) {
        if (Array.isArray(arr)) {
          traverse(arr);
          break;
        }
      }
    }
    
    return users;
  }

  function openSelectModal() {
    if (props.disabled) return;
    setModalProps({ visible: true });
  }


  function handleSubmit() {
    const selectedIds = selectedUsers.value.map(user => user.id);
    emit('update:value', selectedIds);
    emit('change', selectedIds);
    closeModal();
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
      height: 480px;
      max-height: 70vh;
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
            color: #3772FF;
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
          min-height: 0; /* 确保flex子元素可以正确收缩 */

          .custom-title {
            padding: 8px 12px;
            background-color: #f5f5f5;
            border-bottom: 1px solid #d9d9d9;
            font-size: 12px;
            color: #666;
          }

          .user-scroll-container {
            height: calc(100% - 32px); /* 减去title的高度 */
            overflow-y: auto;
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
