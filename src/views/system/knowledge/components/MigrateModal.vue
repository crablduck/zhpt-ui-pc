<template>
  <BasicModal @register="registerModal" title="迁移" :width="600" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <div class="migrate-form">
        <div class="confirm-question">
          <strong>确定将所选{{ currentItems.length }}个项目迁移到指定目录?</strong>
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

    <!-- 科室和文件夹选择弹窗 -->
    <DeptFolderSelectModal ref="deptFolderSelectModalRef" @select="handleDeptFolderSelect" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { moveKnowledgeItem } from '/@/api/extend/knowledge';
  import DeptFolderSelectModal from './DeptFolderSelectModal.vue';

  const emit = defineEmits(['success']);
  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 表单数据
  const formData = reactive<{
    migrateAction: string;
    selectedDirectory: any;
    selectedDirectoryPath: string;
    selectedDept: any;
  }>({
    migrateAction: 'copy',
    selectedDirectory: null,
    selectedDirectoryPath: '',
    selectedDept: null,
  });

  // 当前选中的项目信息（支持多选）
  const currentItems = ref<any[]>([]);
  const deptFolderSelectModalRef = ref();
  const currentDocType = ref<string>('DEPT');
  const currentIsDept = ref<string>('1');

  // 迁移动作
  const migrateAction = ref('copy');
  const selectedDirectoryPath = ref('');

  // 打开弹窗（支持单个或多个项目）
  function open(items: any | any[], docType?: string, isDept?: string) {
    // 统一转换为数组格式
    currentItems.value = Array.isArray(items) ? items : [items];
    // 保存 docType 和 isDept
    currentDocType.value = docType || 'DEPT';
    currentIsDept.value = isDept || '1';
    resetForm();
    openModal(true);
  }

  // 重置表单
  function resetForm() {
    migrateAction.value = 'copy';
    selectedDirectoryPath.value = '';
    formData.selectedDirectory = null;
    formData.selectedDept = null;
  }

  // 打开科室和文件夹选择弹窗
  function openFolderSelect() {
    deptFolderSelectModalRef.value?.open(currentDocType.value, currentIsDept.value);
  }

  // 处理科室和文件夹选择
  function handleDeptFolderSelect(data: any) {
    formData.selectedDirectory = data.folder;
    formData.selectedDept = data.dept;
    selectedDirectoryPath.value = data.path;
  }

  // 确认迁移
  async function handleConfirm() {
    if (!formData.selectedDirectory) {
      createMessage.warning('请选择迁移目录');
      return;
    }

    if (!currentItems.value || currentItems.value.length === 0) {
      createMessage.error('未找到要迁移的项目');
      return;
    }

    try {
      // sourceId: 如果是多个项目，用逗号分隔；如果是单个项目，直接使用
      const sourceId = currentItems.value.length === 1 ? currentItems.value[0].key : currentItems.value.map(item => item.key).join(',');

      // 判断是否只选择了科室（没有选择具体文件夹）
      // 当只选择科室时，folder.id 等于 dept.id
      const isOnlyDeptSelected = formData.selectedDept && formData.selectedDirectory.id === formData.selectedDept.id;

      let targetId: string;
      let targetDeptId: string | undefined;

      if (isOnlyDeptSelected) {
        // 只选择了科室：targetId 固定为 '0'，targetDeptId 为科室id
        targetId = '0';
        targetDeptId = formData.selectedDept.id;
        console.log('只选择了科室，targetId=0, targetDeptId=' + targetDeptId);
      } else {
        // 选择了具体文件夹：targetId 为文件夹id，不传 targetDeptId
        targetId = formData.selectedDirectory.id;
        targetDeptId = undefined;
        console.log('选择了具体文件夹，targetId=' + targetId);
      }

      // opt: 操作类型，MOVE=迁移，COPY=复制
      const opt = migrateAction.value === 'copy' ? 'COPY' : 'MOVE';

      // 调用迁移/复制API
      await moveKnowledgeItem(sourceId, targetId, opt, targetDeptId);

      const actionText = opt === 'COPY' ? '复制' : '迁移';
      const itemCount = currentItems.value.length;
      const successMsg =
        itemCount === 1 ? `${currentItems.value[0].type === 'folder' ? '文件夹' : '文件'}${actionText}成功！` : `${itemCount}个项目${actionText}成功！`;

      createMessage.success(successMsg);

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
