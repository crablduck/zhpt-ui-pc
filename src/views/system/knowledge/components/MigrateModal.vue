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
    <FolderSelectModal ref="folderSelectModalRef" @select="handleFolderSelect" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import FolderSelectModal from './FolderSelectModal.vue';

  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 表单数据
  const formData = reactive({
    migrateAction: 'copy',
    selectedDirectory: null,
    selectedDirectoryPath: '',
  });

  // 当前选中的项目信息
  const currentItem = ref<any>(null);
  const folderSelectModalRef = ref();

  // 迁移动作
  const migrateAction = ref('copy');
  const selectedDirectoryPath = ref('');

  // 打开弹窗
  function open(item: any) {
    currentItem.value = item;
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
    folderSelectModalRef.value?.open();
  }

  // 处理文件夹选择
  function handleFolderSelect(folder: any, path: string) {
    formData.selectedDirectory = folder;
    selectedDirectoryPath.value = path;
  }

  // 确认迁移
  function handleConfirm() {
    if (!formData.selectedDirectory) {
      createMessage.warning('请选择迁移目录');
      return;
    }

    // TODO: 实现迁移功能
    console.log('迁移项目:', {
      item: currentItem.value,
      targetDirectory: formData.selectedDirectory,
      action: migrateAction.value,
      path: selectedDirectoryPath.value,
    });

    const actionText = migrateAction.value === 'copy' ? '复制' : '迁移';
    createMessage.success(`${actionText}操作已开始`);
    closeModal();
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
