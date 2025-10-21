<template>
  <BasicModal @register="registerModal" title="设置" :width="800" :showOkBtn="false" :showCancelBtn="false">
    <div class="modal-content">
      <a-form :model="formData" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" class="centered-form">
        <div class="form-section">
          <h4>基本信息设置</h4>
          <a-form-item label="文件名称" required>
            <a-input v-model:value="formData.name" placeholder="请输入文件夹名称" />
          </a-form-item>
          <a-form-item label="描述">
            <a-textarea v-model:value="formData.description" placeholder="请输入文件夹描述" :rows="3" />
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

        <div class="form-section">
          <h4>知识库限制设置</h4>
          <a-form-item label="文件夹最大存储空间" required>
            <div class="input-with-unit">
              <a-input
                v-model:value="formData.maxStorageSpace"
                placeholder="请输入最大存储空间"
                type="number"
                @input="handleNumberInput($event, 'maxStorageSpace')" />
              <span class="unit">MB</span>
            </div>
          </a-form-item>
          <a-form-item label="附件最大上传限制" required>
            <div class="input-with-unit">
              <a-input
                v-model:value="formData.maxUploadLimit"
                placeholder="请输入最大上传限制"
                type="number"
                @input="handleNumberInput($event, 'maxUploadLimit')" />
              <span class="unit">MB</span>
            </div>
          </a-form-item>
          <a-form-item label="附件上传类型配置" required>
            <a-select v-model:value="formData.uploadTypeConfig" placeholder="请选择上传类型" allow-clear>
              <!-- 选项先放空 -->
            </a-select>
          </a-form-item>
        </div>
      </a-form>
    </div>

    <template #footer>
      <div class="modal-footer">
        <a-button @click="handleCancel" class="cancel-btn">取消</a-button>
        <a-button type="primary" @click="handleApplyCurrent" class="apply-current-btn">应用当前文件夹</a-button>
        <a-button type="primary" @click="handleApplyAll" class="apply-all-btn">应用全部文件夹</a-button>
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
    maxStorageSpace: '',
    maxUploadLimit: '',
    uploadTypeConfig: undefined,
  });

  // 当前选中的文件夹信息
  const currentFolder = ref<any>(null);

  // 打开弹窗
  function open(folder: any) {
    currentFolder.value = folder;
    resetForm();
    // 填充当前文件夹信息
    formData.name = folder.name || '';
    formData.description = folder.description || '';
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
      maxStorageSpace: '',
      maxUploadLimit: '',
      uploadTypeConfig: undefined,
    });
  }

  // 处理数字输入
  function handleNumberInput(event: Event, field: string) {
    const target = event.target as HTMLInputElement;
    const value = target.value;
    // 只允许输入数字
    if (!/^\d*$/.test(value)) {
      target.value = value.replace(/\D/g, '');
      (formData as any)[field] = target.value;
    }
  }

  // 应用当前文件夹
  function handleApplyCurrent() {
    // TODO: 实现应用当前文件夹功能
    console.log('应用当前文件夹:', formData);
    createMessage.success('设置已应用到当前文件夹');
    closeModal();
  }

  // 应用全部文件夹
  function handleApplyAll() {
    // TODO: 实现应用全部文件夹功能
    console.log('应用全部文件夹:', formData);
    createMessage.success('设置已应用到全部文件夹');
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

  .input-with-unit {
    display: flex;
    align-items: center;
    gap: 8px;

    .unit {
      color: #666;
      font-size: 14px;
      white-space: nowrap;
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

    .apply-current-btn {
      background: #1890ff;
      border-color: #1890ff;
      color: #fff;
    }

    .apply-all-btn {
      background: #ff7a00;
      border-color: #ff7a00;
      color: #fff;
    }
  }
</style>
