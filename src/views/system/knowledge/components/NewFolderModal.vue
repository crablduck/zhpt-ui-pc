<template>
  <BasicModal
    @register="registerModal"
    title="新增文件夹"
    :width="600"
    :showOkBtn="true"
    :showCancelBtn="true"
    okText="确认"
    cancelText="取消"
    @ok="handleCreateFolder"
    @cancel="handleCancelCreateFolder">
    <a-form :model="formData" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
      <div class="form-section">
        <h4>基本信息设置</h4>
        <a-form-item label="文件夹名称" required>
          <a-input v-model:value="formData.folderName" placeholder="请输入文件夹名称" />
        </a-form-item>
        <a-form-item label="描述">
          <a-input v-model:value="formData.description" placeholder="请输入描述" />
        </a-form-item>
        <a-form-item label="是否有效">
          <a-radio-group v-model:value="formData.isActive">
            <a-radio value="enable">启用</a-radio>
            <a-radio value="disable">不启用</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="文档浏览安全水印">
          <a-radio-group v-model:value="formData.securityWatermark">
            <a-radio value="yes">是</a-radio>
            <a-radio value="no">否</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="文档浏览设置">
          <a-checkbox-group v-model:value="formData.browsingSettings">
            <a-checkbox value="pc">支持PC端浏览</a-checkbox>
            <a-checkbox value="mobile">支持移动端浏览</a-checkbox>
          </a-checkbox-group>
        </a-form-item>
        <a-form-item label="文档下载设置">
          <a-checkbox-group v-model:value="formData.downloadSettings">
            <a-checkbox value="pc">支持PC端下载</a-checkbox>
            <a-checkbox value="mobile">支持移动端下载</a-checkbox>
          </a-checkbox-group>
        </a-form-item>
      </div>

      <div class="form-section">
        <h4>管理权限设置</h4>
        <a-form-item label="文件夹管理员">
          <a-select v-model:value="formData.administrator" placeholder="请选择管理员" mode="multiple">
            <a-select-option value="admin1">管理员1</a-select-option>
            <a-select-option value="admin2">管理员2</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="文档编辑权限">
          <a-radio-group v-model:value="formData.editPermission">
            <a-radio value="hospital">全院</a-radio>
            <a-radio value="department">本科室</a-radio>
            <a-radio value="specific">特定人群</a-radio>
            <a-radio value="position">岗位群组</a-radio>
            <a-radio value="private">私人群组</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="可编辑人员" required>
          <a-select v-model:value="formData.editablePersonnel" placeholder="请选择可编辑人员" mode="multiple">
            <a-select-option value="user1">用户1</a-select-option>
            <a-select-option value="user2">用户2</a-select-option>
          </a-select>
        </a-form-item>
        <a-form-item label="文档查阅权限">
          <a-radio-group v-model:value="formData.viewPermission">
            <a-radio value="hospital">全院</a-radio>
            <a-radio value="department">本科室</a-radio>
            <a-radio value="specific">特定人群</a-radio>
            <a-radio value="position">岗位群组</a-radio>
            <a-radio value="private">私人群组</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="可查阅人员" required>
          <a-select v-model:value="formData.viewablePersonnel" placeholder="请选择可查阅人员" mode="multiple">
            <a-select-option value="user1">用户1</a-select-option>
            <a-select-option value="user2">用户2</a-select-option>
          </a-select>
        </a-form-item>
      </div>
    </a-form>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';

  const emit = defineEmits(['success']);

  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 表单数据
  const formData = ref({
    folderName: '',
    description: '',
    isActive: 'enable',
    securityWatermark: 'yes',
    browsingSettings: ['pc', 'mobile'],
    downloadSettings: ['pc', 'mobile'],
    administrator: [],
    editPermission: '',
    editablePersonnel: [],
    viewPermission: '',
    viewablePersonnel: [],
  });

  // 打开弹窗
  function open() {
    resetForm();
    openModal(true);
  }

  // 创建文件夹
  async function handleCreateFolder() {
    // 验证必填字段
    if (!formData.value.folderName.trim()) {
      createMessage.error('文件夹名称不能为空');
      return;
    }
    if (!formData.value.editablePersonnel.length) {
      createMessage.error('可编辑人员不能为空');
      return;
    }
    if (!formData.value.viewablePersonnel.length) {
      createMessage.error('可查阅人员不能为空');
      return;
    }

    // 生成新的ID
    const newId = `new-${Date.now()}`;

    // 创建新的文件夹数据
    const newFolder = {
      id: newId,
      name: formData.value.folderName,
      type: 'folder',
      description: formData.value.description,
      isActive: formData.value.isActive,
      securityWatermark: formData.value.securityWatermark,
      browsingSettings: formData.value.browsingSettings,
      downloadSettings: formData.value.downloadSettings,
      administrator: formData.value.administrator,
      editPermission: formData.value.editPermission,
      editablePersonnel: formData.value.editablePersonnel,
      viewPermission: formData.value.viewPermission,
      viewablePersonnel: formData.value.viewablePersonnel,
    };

    // 模拟创建成功
    console.log('创建新文件夹:', newFolder);
    createMessage.success('文件夹创建成功！');

    // 关闭弹窗并重置表单
    closeModal();
    resetForm();

    // 触发成功事件
    emit('success', newFolder);
  }

  // 取消创建文件夹
  function handleCancelCreateFolder() {
    closeModal();
    resetForm();
  }

  // 重置表单
  function resetForm() {
    formData.value = {
      folderName: '',
      description: '',
      isActive: 'enable',
      securityWatermark: 'yes',
      browsingSettings: ['pc', 'mobile'],
      downloadSettings: ['pc', 'mobile'],
      administrator: [],
      editPermission: '',
      editablePersonnel: [],
      viewPermission: '',
      viewablePersonnel: [],
    };
  }

  // 暴露方法给父组件
  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .form-section {
    margin-bottom: 24px;

    h4 {
      margin-bottom: 16px;
      color: #333;
      font-size: 14px;
      font-weight: 500;
      border-bottom: 1px solid #f0f0f0;
      padding-bottom: 8px;
    }
  }
</style>
