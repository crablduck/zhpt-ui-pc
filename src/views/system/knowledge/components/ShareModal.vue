<template>
  <BasicModal @register="registerModal" :title="shareTitle" :width="600" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <div class="share-form">
        <div class="form-item">
          <label class="form-label">分享人员：</label>
          <a-radio-group v-model:value="formData.shareType" class="type-radio-group">
            <a-radio value="ALL">全院</a-radio>
            <a-radio value="DEPT">本科室</a-radio>
            <a-radio value="USERS">特定人群</a-radio>
            <a-radio value="POSITION">岗位群组</a-radio>
            <a-radio value="PRIVATE">私人群组</a-radio>
          </a-radio-group>
        </div>

        <div class="form-item" v-if="formData.shareType !== 'ALL' && formData.shareType !== 'DEPT'">
          <label class="form-label">特定人员：</label>
          <div class="user-select-wrapper">
            <a-button class="user-select-btn" @click="openUserSelect">选择人员</a-button>
            <div class="user-tags" v-if="shareUsers.length > 0">
              <a-tag v-for="user in shareUsers" :key="user.id" closable @close="removeUser(user.id)">
                {{ user.fullName }}
              </a-tag>
            </div>
            <div v-else class="user-placeholder">请选择分享人员</div>
          </div>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="modal-footer">
        <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
        <a-button type="primary" @click="handleConfirm" class="confirm-btn">确定</a-button>
      </div>
    </template>

    <AdvancedUsersSelectModal @register="registerUsersSelect" @select="handleUserSelect" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive, watch, computed } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { shareKnowledgeItem } from '/@/api/extend/knowledge';
  import { getUserInfoList } from '/@/api/permission/user';
  import AdvancedUsersSelectModal from './AdvancedUsersSelectModal.vue';

  interface ShareModalOpenParams {
    id?: string; // 单个ID（兼容旧版本）
    ids?: string[]; // 多个ID（新版本）
    docType?: string;
    shareType?: string;
    shareIds?: string[];
  }

  const emit = defineEmits(['success']);

  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();
  const [registerUsersSelect, { openModal: openUsersSelectModal }] = useModal();

  const currentItemIds = ref<string[]>([]); // 支持多个ID
  const formData = reactive({
    shareType: 'ALL',
  });

  const shareUsers = ref<any[]>([]);

  // 计算属性：分享弹窗标题
  const shareTitle = computed(() => {
    const count = currentItemIds.value.length;
    return count > 1 ? `分享（已选${count}项）` : '分享';
  });

  // 当分享类型切换为 ALL 或 DEPT 时，清空人员
  watch(
    () => formData.shareType,
    newValue => {
      if (newValue === 'ALL' || newValue === 'DEPT') {
        shareUsers.value = [];
      }
    },
  );

  // 打开弹窗
  async function open(params: ShareModalOpenParams) {
    // 支持单个ID或多个ID
    if (params.ids && params.ids.length > 0) {
      currentItemIds.value = params.ids;
    } else if (params.id) {
      currentItemIds.value = [params.id];
    } else {
      currentItemIds.value = [];
    }

    formData.shareType = params.shareType || 'ALL';
    shareUsers.value = [];

    // 只有在需要选择特定人员的情况下才加载 shareIds
    if (params.shareIds && params.shareIds.length > 0 && params.shareType !== 'ALL' && params.shareType !== 'DEPT') {
      try {
        const res = await getUserInfoList(params.shareIds);
        shareUsers.value = res.data?.list || [];
      } catch (error) {
        console.error('加载分享人员信息失败:', error);
        shareUsers.value = [];
      }
    }

    openModal(true);
  }

  // 打开人员选择
  function openUserSelect() {
    openUsersSelectModal(true, {
      preSelectedIds: shareUsers.value.map(user => user.id),
    });
  }

  // 处理人员选择
  function handleUserSelect(users: any[]) {
    shareUsers.value = users;
  }

  // 移除人员
  function removeUser(userId: string) {
    shareUsers.value = shareUsers.value.filter(user => user.id !== userId);
  }

  // 确认分享
  async function handleConfirm() {
    if (!currentItemIds.value || currentItemIds.value.length === 0) {
      closeModal();
      return;
    }

    if (formData.shareType !== 'ALL' && formData.shareType !== 'DEPT' && shareUsers.value.length === 0) {
      createMessage.error('请选择分享人员');
      return;
    }

    try {
      // 支持多选，传递多个ID（数组或逗号分隔的字符串）
      await shareKnowledgeItem(currentItemIds.value, {
        shareType: formData.shareType,
        shareIds: shareUsers.value.map(user => user.id),
      });

      const count = currentItemIds.value.length;
      createMessage.success(`分享成功！已处理${count}项`);
      closeModal();
      emit('success');
    } catch (error) {
      console.error('分享失败:', error);
      createMessage.error('分享失败，请重试');
    }
  }

  function handleCancel() {
    closeModal();
  }

  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .modal-content {
    padding: 20px;
  }

  .share-form {
    .form-item {
      margin-bottom: 20px;

      .form-label {
        display: block;
        margin-bottom: 8px;
        font-weight: 500;
        color: #333;
      }

      .type-radio-group {
        display: flex;
        flex-wrap: wrap;
        gap: 16px;
      }

      .user-select-wrapper {
        display: flex;
        flex-direction: column;
        gap: 8px;

        .user-select-btn {
          text-align: left;
        }

        .user-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
        }

        .user-placeholder {
          font-size: 12px;
          color: #999;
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

    .confirm-btn {
      background: #1890ff;
      border-color: #1890ff;
      color: #fff;
    }
  }
</style>
