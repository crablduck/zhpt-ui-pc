<template>
  <BasicModal @register="registerModal" title="设置" :width="800" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <a-form :model="formData" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" class="centered-form">
        <div class="form-section">
          <h4>基本信息设置</h4>
          <a-form-item label="文件名称" required>
            <a-input v-model:value="formData.name" placeholder="请输入文件名称" />
          </a-form-item>
          <a-form-item label="描述">
            <a-textarea v-model:value="formData.description" placeholder="请输入文件描述" :rows="3" />
          </a-form-item>
          <a-form-item label="是否有效" required>
            <a-radio-group v-model:value="formData.isActive">
              <a-radio value="1">启用</a-radio>
              <a-radio value="0">不启用</a-radio>
            </a-radio-group>
          </a-form-item>
        </div>

        <div class="form-section">
          <h4>管理权限设置</h4>
          <a-form-item label="协同办公" required>
            <a-radio-group v-model:value="formData.collaborativeOffice">
              <a-radio value="1">开启</a-radio>
              <a-radio value="0">关闭</a-radio>
            </a-radio-group>
          </a-form-item>
          <a-form-item label="协同办公人员" required>
            <a-radio-group v-model:value="formData.collaborativeScope">
              <a-radio value="hospital">全院</a-radio>
              <a-radio value="department">本科室</a-radio>
              <a-radio value="specific">特定人群</a-radio>
              <a-radio value="group">群组</a-radio>
            </a-radio-group>
          </a-form-item>
          <a-form-item v-if="formData.collaborativeScope === 'specific'" label="特定人员" required>
            <a-input v-model:value="formData.specificUsers" placeholder="请输入特定人员" />
          </a-form-item>
          <div class="explanation-text">
            <span class="text-red-500">说明:开启协同办公后,该文件支持协同办公,获得协同办公权限的用户,可以线上编辑和更新文档</span>
          </div>
        </div>
      </a-form>
    </div>

    <template #footer>
      <div class="modal-footer">
        <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
        <a-button type="primary" @click="handleSave" class="save-btn">保存</a-button>
      </div>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';

  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 表单数据
  const formData = reactive({
    name: '',
    description: '',
    isActive: '1',
    collaborativeOffice: '1',
    collaborativeScope: 'specific',
    specificUsers: '',
  });

  // 当前选中的文件信息
  const currentFile = ref<any>(null);

  // 打开弹窗
  function open(file: any) {
    currentFile.value = file;
    resetForm();
    // 填充当前文件信息
    formData.name = file.name || '';
    formData.description = file.description || '';
    openModal(true);
  }

  // 重置表单
  function resetForm() {
    Object.assign(formData, {
      name: '',
      description: '',
      isActive: '1',
      collaborativeOffice: '1',
      collaborativeScope: 'specific',
      specificUsers: '',
    });
  }

  // 保存
  function handleSave() {
    // TODO: 实现保存功能
    console.log('保存文件设置:', formData);
    createMessage.success('文件设置保存成功');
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
    max-width: 100%;
    margin: 0 auto;
  }

  .centered-form {
    max-width: 100%;
    margin: 0 auto;
  }

  .form-section {
    margin-bottom: 24px;

    h4 {
      font-size: 16px;
      font-weight: 600;
      color: #333;
      margin-bottom: 16px;
      padding-bottom: 8px;
      border-bottom: 1px solid #f0f0f0;
    }
  }

  .explanation-text {
    margin-top: 8px;
    font-size: 12px;
    line-height: 1.5;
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

    .save-btn {
      background: #1890ff;
      border-color: #1890ff;
      color: #fff;
    }
  }
</style>
