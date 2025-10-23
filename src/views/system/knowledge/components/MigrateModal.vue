<template>
  <BasicModal @register="registerModal" title="迁移" :width="600" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <div class="migrate-form">
        <div class="confirm-question">
          <strong>确定将所选文件迁移到指定目录?</strong>
        </div>

        <div class="form-item">
          <label class="form-label">迁移目录:</label>
          <a-input v-model:value="selectedDirectoryPath" placeholder="请选择迁移目录" readonly class="directory-input" @click="openFolderSelect" />
        </div>

        <div class="form-item">
          <label class="form-label">迁移动作:</label>
          <a-radio-group v-model:value="migrateAction" class="action-radio-group">
            <a-radio value="copy" class="action-radio"> 复制(当前文件夹保留,额外复制一份) </a-radio>
            <a-radio value="move" class="action-radio"> 迁移(当前文件夹不保留) </a-radio>
          </a-radio-group>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="modal-footer">
        <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
        <a-button type="primary" @click="handleConfirm" class="confirm-btn">确定</a-button>
      </div>
    </template>

    <!-- 文件夹选择弹窗 -->
    <FolderSelectModal ref="folderSelectModalRef" :deptId="deptId" :deptName="deptName" @select="handleFolderSelect" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { moveKnowledgeItem } from '/@/api/extend/knowledge';
  import FolderSelectModal from './FolderSelectModal.vue';

  const emit = defineEmits(['success']);
  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 表单数据
  const formData = reactive<{
    migrateAction: string;
    selectedDirectory: any;
    selectedDirectoryPath: string;
  }>({
    migrateAction: 'copy',
    selectedDirectory: null,
    selectedDirectoryPath: '',
  });

  // 当前选中的项目信息
  const currentItem = ref<any>(null);
  const folderSelectModalRef = ref();
  const deptId = ref('');
  const deptName = ref('');

  // 迁移动作
  const migrateAction = ref('copy');
  const selectedDirectoryPath = ref('');

  // 打开弹窗
  function open(item: any, currentDeptId?: string, currentDeptName?: string) {
    currentItem.value = item;
    deptId.value = currentDeptId || '';
    deptName.value = currentDeptName || '';
    resetForm();
    openModal(true);
  }

  // 重置表单
  function resetForm() {
    migrateAction.value = 'copy';
    selectedDirectoryPath.value = '';
    formData.selectedDirectory = null;
  }

  // 打开文件夹选择弹窗
  function openFolderSelect() {
    if (!deptId.value) {
      createMessage.warning('请先选择科室');
      return;
    }
    folderSelectModalRef.value?.open(deptId.value, deptName.value);
  }

  // 处理文件夹选择
  function handleFolderSelect(folder: any, path: string) {
    formData.selectedDirectory = folder;
    selectedDirectoryPath.value = path;
  }

  // 确认迁移
  async function handleConfirm() {
    if (!formData.selectedDirectory) {
      createMessage.warning('请选择迁移目录');
      return;
    }

    if (!currentItem.value || !currentItem.value.key) {
      createMessage.error('未找到要迁移的项目');
      return;
    }

    try {
      // sourceId: 选中的项目的id
      const sourceId = currentItem.value.key;
      // targetId: 目标文件夹的id（迁移后该项的parentId将变为此id）
      const targetId = formData.selectedDirectory.id;
      // opt: 操作类型，MOVE=迁移，COPY=复制
      const opt = migrateAction.value === 'copy' ? 'COPY' : 'MOVE';

      // 调用迁移/复制API
      await moveKnowledgeItem(sourceId, targetId, opt);

      const itemType = currentItem.value.type === 'folder' ? '文件夹' : '文件';
      const actionText = opt === 'COPY' ? '复制' : '迁移';
      createMessage.success(`${itemType}${actionText}成功！`);

      closeModal();

      // 触发成功事件，通知父组件刷新数据
      emit('success');
    } catch (error) {
      console.error('操作失败:', error);
      const actionText = migrateAction.value === 'copy' ? '复制' : '迁移';
      createMessage.error(`${actionText}失败，请重试`);
    }
  }

  // 取消
  function handleCancel() {
    closeModal();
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

  .migrate-form {
    .confirm-question {
      margin-bottom: 24px;
      font-size: 16px;
      color: #333;
      text-align: center;
    }

    .form-item {
      margin-bottom: 20px;

      .form-label {
        display: block;
        margin-bottom: 8px;
        font-weight: 500;
        color: #333;
      }

      .directory-input {
        cursor: pointer;

        &:hover {
          border-color: #40a9ff;
        }
      }

      .action-radio-group {
        display: flex;
        flex-direction: column;
        gap: 12px;

        .action-radio {
          margin-right: 0;
          font-size: 14px;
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
