<template>
  <BasicModal
    @register="registerModal"
    title="新增文件夹"
    :width="800"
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
          <a-input v-model:value="formData.fileName" placeholder="请输入文件夹名称" />
        </a-form-item>
        <a-form-item label="描述">
          <a-input v-model:value="formData.description" placeholder="请输入描述" />
        </a-form-item>
        <a-form-item label="是否有效">
          <a-radio-group v-model:value="formData.enabled">
            <a-radio value="1">有效</a-radio>
            <a-radio value="0">无效</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="文档浏览安全水印">
          <a-radio-group v-model:value="formData.wartermark">
            <a-radio value="1">是</a-radio>
            <a-radio value="0">否</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="文档浏览设置" required>
          <a-checkbox-group v-model:value="viewCfgArray">
            <a-checkbox value="1">支持PC端</a-checkbox>
            <a-checkbox value="2">支持移动端</a-checkbox>
          </a-checkbox-group>
        </a-form-item>
        <a-form-item label="文档下载设置" required>
          <a-checkbox-group v-model:value="downloadCfgArray">
            <a-checkbox value="1">支持PC端</a-checkbox>
            <a-checkbox value="2">支持移动端</a-checkbox>
          </a-checkbox-group>
        </a-form-item>
      </div>

      <div class="form-section">
        <h4>管理权限设置</h4>
        <a-form-item label="文件夹管理员">
          <a-button @click="openUserSelectModal('folderAdmin')" class="user-select-btn">
            {{ folderAdminUsers.length > 0 ? `已选择${folderAdminUsers.length}人` : '请选择文件夹管理员' }}
          </a-button>
        </a-form-item>
        <a-form-item label="文档编辑权限">
          <a-radio-group v-model:value="formData.docEditAuthType">
            <a-radio value="ALL">全院</a-radio>
            <a-radio value="DEPT">本科室</a-radio>
            <a-radio value="USERS">特定人群</a-radio>
            <a-radio value="POSITION">岗位群组</a-radio>
            <a-radio value="PRIVATE">私人群组</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="可编辑人员" v-if="formData.docEditAuthType !== 'ALL'" required>
          <a-button @click="openUserSelectModal('docEdit')" class="user-select-btn">
            {{ docEditUsers.length > 0 ? `已选择${docEditUsers.length}人` : '请选择可编辑人员' }}
          </a-button>
        </a-form-item>
        <a-form-item label="文档查阅权限">
          <a-radio-group v-model:value="formData.docViewAuthType">
            <a-radio value="ALL">全院</a-radio>
            <a-radio value="DEPT">本科室</a-radio>
            <a-radio value="USERS">特定人群</a-radio>
            <a-radio value="POSITION">岗位群组</a-radio>
            <a-radio value="PRIVATE">私人群组</a-radio>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="可查阅人员" v-if="formData.docViewAuthType !== 'ALL'" required>
          <a-button @click="openUserSelectModal('docView')" class="user-select-btn">
            {{ docViewUsers.length > 0 ? `已选择${docViewUsers.length}人` : '请选择可查阅人员' }}
          </a-button>
        </a-form-item>
      </div>
    </a-form>

    <!-- 用户选择弹窗 -->
    <AdvancedUsersSelectModal @register="registerUsersSelect" @select="handleUserSelect" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { createFolder, type CreateFolderParams } from '/@/api/extend/knowledge';
  import AdvancedUsersSelectModal from './AdvancedUsersSelectModal.vue';

  interface Props {
    deptId: string;
    parentId: string;
    docType?: string;
  }

  const props = defineProps<Props>();
  const emit = defineEmits(['success']);

  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 用户选择弹窗引用
  const [registerUsersSelect, { openModal: openUsersSelectModal }] = useModal();
  const currentSelectType = ref('');

  // 表单数据
  const formData = ref({
    fileName: '',
    description: '',
    enabled: '1',
    wartermark: '0',
    viewCfg: '1',
    downloadCfg: '1',
    docEditAuthType: 'ALL',
    docViewAuthType: 'ALL',
  });

  // 多选数组（用于复选框绑定）
  const viewCfgArray = ref<string[]>(['1', '2']); // 默认选中PC端和移动端
  const downloadCfgArray = ref<string[]>(['1', '2']); // 默认选中PC端和移动端

  // 用户选择数据
  const folderAdminUsers = ref<any[]>([]);
  const docEditUsers = ref<any[]>([]);
  const docViewUsers = ref<any[]>([]);

  // 打开弹窗
  function open() {
    resetForm();
    openModal(true);
  }

  // 打开用户选择弹窗
  function openUserSelectModal(type: string) {
    currentSelectType.value = type;
    openUsersSelectModal(true, {});
  }

  // 处理用户选择
  function handleUserSelect(users: any[]) {
    switch (currentSelectType.value) {
      case 'folderAdmin':
        folderAdminUsers.value = users;
        break;
      case 'docEdit':
        docEditUsers.value = users;
        break;
      case 'docView':
        docViewUsers.value = users;
        break;
    }
  }

  // 创建文件夹
  async function handleCreateFolder() {
    // 验证必填字段
    if (!formData.value.fileName.trim()) {
      createMessage.error('文件夹名称不能为空');
      return;
    }

    if (viewCfgArray.value.length === 0) {
      createMessage.error('文档浏览设置至少选择一项');
      return;
    }

    if (downloadCfgArray.value.length === 0) {
      createMessage.error('文档下载设置至少选择一项');
      return;
    }

    // 当文档编辑权限不为"全院"时，必须选择可编辑人员
    if (formData.value.docEditAuthType !== 'ALL' && docEditUsers.value.length === 0) {
      createMessage.error('请选择可编辑人员');
      return;
    }

    // 当文档查阅权限不为"全院"时，必须选择可查阅人员
    if (formData.value.docViewAuthType !== 'ALL' && docViewUsers.value.length === 0) {
      createMessage.error('请选择可查阅人员');
      return;
    }

    try {
      // 准备API参数
      const params: CreateFolderParams = {
        fileName: formData.value.fileName.trim(),
        description: formData.value.description || '',
        enabled: formData.value.enabled,
        wartermark: formData.value.wartermark,
        // 将多选数组转换为逗号分隔的字符串
        viewCfg: viewCfgArray.value.join(','),
        downloadCfg: downloadCfgArray.value.join(','),
        folderAdminUserIds: folderAdminUsers.value.map(user => user.id),
        // 始终传递人员数组，不再根据权限类型判断
        docEditAuthIds: docEditUsers.value.map(user => user.id),
        docViewAuthIds: docViewUsers.value.map(user => user.id),
        docEditAuthType: formData.value.docEditAuthType,
        docViewAuthType: formData.value.docViewAuthType,
        deptId: props.deptId,
        parentId: props.parentId,
        // 文档类型(DEPT-科室资料库,TOPIC-专题信息库,PRIVATE-个人知识库)
        docType: props.docType || 'DEPT',
        // 对象类型，文件夹固定为FOLDER
        objType: 'FOLDER',
      };

      // 调用API创建文件夹
      const res = await createFolder(params);

      // createMessage.success('文件夹创建成功！');

      // 关闭弹窗并重置表单
      closeModal();
      resetForm();

      // 触发成功事件，通知父组件刷新数据
      emit('success', res.data);
    } catch (error) {
      console.error('创建文件夹失败:', error);
      createMessage.error('创建文件夹失败，请重试');
    }
  }

  // 取消创建文件夹
  function handleCancelCreateFolder() {
    closeModal();
    resetForm();
  }

  // 重置表单
  function resetForm() {
    formData.value = {
      fileName: '',
      description: '',
      enabled: '1',
      wartermark: '0',
      viewCfg: '1',
      downloadCfg: '1',
      docEditAuthType: 'ALL',
      docViewAuthType: 'ALL',
    };

    // 重置多选数组，默认选中PC端和移动端
    viewCfgArray.value = ['1', '2'];
    downloadCfgArray.value = ['1', '2'];

    folderAdminUsers.value = [];
    docEditUsers.value = [];
    docViewUsers.value = [];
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

  .user-select-btn {
    width: 100%;
    text-align: left;
    height: 32px;
    border: 1px solid #d9d9d9;
    background: #fff;
    color: #666;

    &:hover {
      border-color: #40a9ff;
      color: #40a9ff;
    }
  }
</style>
