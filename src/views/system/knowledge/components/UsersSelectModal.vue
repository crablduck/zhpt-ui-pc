<template>
  <BasicModal
    @register="registerModal"
    title="选择用户"
    :width="800"
    :showOkBtn="true"
    :showCancelBtn="true"
    okText="确认"
    cancelText="取消"
    @ok="handleConfirm"
    @cancel="handleCancel">
    <div class="user-select-container">
      <div class="search-section">
        <a-input v-model:value="searchKeyword" placeholder="请输入用户名或账号搜索" allow-clear @change="handleSearch">
          <template #prefix>
            <Icon icon="ant-design:search-outlined" />
          </template>
        </a-input>
      </div>

      <div class="user-list-section">
        <a-spin :spinning="loading">
          <div class="user-list">
            <div
              v-for="user in filteredUsers"
              :key="user.id"
              class="user-item"
              :class="{ selected: selectedUsers.some(u => u.id === user.id) }"
              @click="toggleUser(user)">
              <a-checkbox :checked="selectedUsers.some(u => u.id === user.id)" @change="() => toggleUser(user)" />
              <div class="user-info">
                <div class="user-name">{{ user.userName || user.name }}</div>
                <div class="user-account">{{ user.userAccount || user.account }}</div>
                <div class="user-dept">{{ user.departmentName || user.deptName }}</div>
              </div>
            </div>
          </div>
        </a-spin>
      </div>

      <div class="selected-section" v-if="selectedUsers.length > 0">
        <div class="selected-title">已选择用户 ({{ selectedUsers.length }})</div>
        <div class="selected-list">
          <a-tag v-for="user in selectedUsers" :key="user.id" closable @close="removeUser(user)">
            {{ user.userName || user.name }}
          </a-tag>
        </div>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getUserList } from '/@/api/permission/user';

  const emit = defineEmits(['select']);

  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 状态
  const loading = ref(false);
  const searchKeyword = ref('');
  const allUsers = ref<any[]>([]);
  const selectedUsers = ref<any[]>([]);

  // 计算属性 - 过滤后的用户列表
  const filteredUsers = computed(() => {
    if (!searchKeyword.value.trim()) {
      return allUsers.value;
    }

    const keyword = searchKeyword.value.toLowerCase();
    return allUsers.value.filter(
      user =>
        (user.userName && user.userName.toLowerCase().includes(keyword)) ||
        (user.userAccount && user.userAccount.toLowerCase().includes(keyword)) ||
        (user.name && user.name.toLowerCase().includes(keyword)) ||
        (user.account && user.account.toLowerCase().includes(keyword)),
    );
  });

  // 打开弹窗
  function open(preSelectedUsers: any[] = []) {
    // 如果传入了预选用户，则使用传入的，否则清空
    selectedUsers.value = preSelectedUsers ? [...preSelectedUsers] : [];
    searchKeyword.value = '';
    loadUsers();
    openModal(true);
  }

  // 加载用户列表
  async function loadUsers() {
    try {
      loading.value = true;
      const res = await getUserList({
        pageSize: 1000,
        currentPage: 1,
      });
      allUsers.value = res.data?.list || [];
    } catch (error) {
      console.error('加载用户列表失败:', error);
      createMessage.error('加载用户列表失败');
    } finally {
      loading.value = false;
    }
  }

  // 搜索处理
  function handleSearch() {
    // 搜索逻辑已在computed中处理
  }

  // 切换用户选择状态
  function toggleUser(user: any) {
    const index = selectedUsers.value.findIndex(u => u.id === user.id);
    if (index > -1) {
      selectedUsers.value.splice(index, 1);
    } else {
      selectedUsers.value.push(user);
    }
  }

  // 移除用户
  function removeUser(user: any) {
    const index = selectedUsers.value.findIndex(u => u.id === user.id);
    if (index > -1) {
      selectedUsers.value.splice(index, 1);
    }
  }

  // 确认选择
  function handleConfirm() {
    emit('select', selectedUsers.value);
    closeModal();
  }

  // 取消选择
  function handleCancel() {
    closeModal();
  }

  // 暴露方法给父组件
  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .user-select-container {
    .search-section {
      margin-bottom: 16px;
    }

    .user-list-section {
      max-height: 400px;
      overflow-y: auto;
      border: 1px solid #f0f0f0;
      border-radius: 6px;
      margin-bottom: 16px;

      .user-list {
        .user-item {
          display: flex;
          align-items: center;
          padding: 12px 16px;
          border-bottom: 1px solid #f5f5f5;
          cursor: pointer;
          transition: background-color 0.3s;

          &:hover {
            background-color: #f5f5f5;
          }

          &:last-child {
            border-bottom: none;
          }

          &.selected {
            background-color: #e6f7ff;
          }

          .user-info {
            margin-left: 12px;
            flex: 1;

            .user-name {
              font-size: 14px;
              font-weight: 500;
              color: #333;
              margin-bottom: 2px;
            }

            .user-account {
              font-size: 12px;
              color: #666;
              margin-bottom: 2px;
            }

            .user-dept {
              font-size: 12px;
              color: #999;
            }
          }
        }
      }
    }

    .selected-section {
      .selected-title {
        font-size: 14px;
        font-weight: 500;
        color: #333;
        margin-bottom: 8px;
      }

      .selected-list {
        max-height: 120px;
        overflow-y: auto;

        .ant-tag {
          margin-bottom: 4px;
        }
      }
    }
  }
</style>
