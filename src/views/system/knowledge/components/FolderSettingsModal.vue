<template>
  <BasicModal
    @register="registerModal"
    title="编辑文件夹"
    :width="800"
    :showOkBtn="true"
    :showCancelBtn="true"
    okText="确认"
    cancelText="取消"
    @ok="handleUpdateFolder"
    @cancel="handleCancel">
    <div class="modal-content">
      <a-form :model="formData" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" class="centered-form">
        <div class="form-section">
          <h4>基本信息设置</h4>
          <a-form-item label="文件夹名称" required>
            <a-input v-model:value="formData.fileName" placeholder="请输入文件夹名称" />
          </a-form-item>
          <a-form-item label="描述">
            <a-textarea v-model:value="formData.description" placeholder="请输入描述" :rows="3" />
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

        <div class="form-section">
          <h4>知识库限制设置</h4>
          <a-form-item label="文件夹最大存储空间">
            <div class="input-with-unit">
              <a-input-number v-model:value="formData.folderMaxSize" placeholder="请输入最大存储空间" :min="0" style="width: 100%" />
              <span class="unit">MB</span>
            </div>
          </a-form-item>
          <a-form-item label="附件最大上传限制">
            <div class="input-with-unit">
              <a-input-number v-model:value="formData.attachMaxSize" placeholder="请输入最大上传限制" :min="0" style="width: 100%" />
              <span class="unit">MB</span>
            </div>
          </a-form-item>
          <a-form-item label="附件上传类型配置">
            <!-- TODO: 日后要改为选择框 -->
            <a-input v-model:value="formData.attachUploadType" placeholder="请输入上传类型" />
          </a-form-item>
        </div>
      </a-form>
    </div>

    <!-- 用户选择弹窗 -->
    <AdvancedUsersSelectModal @register="registerUsersSelect" @select="handleUserSelect" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getFolderDetail, updateFolder, type UpdateFolderParams } from '/@/api/extend/knowledge';
  import { getImUserSelector, getSelectedList } from '/@/api/permission/user';
  import AdvancedUsersSelectModal from './AdvancedUsersSelectModal.vue';

  const emit = defineEmits(['success']);

  const { createMessage } = useMessage();

  console.log('FolderSettingsModal: Setting up useModal');
  const [registerModal, { openModal, closeModal }] = useModal();
  console.log('FolderSettingsModal: useModal setup complete, registerModal:', registerModal);

  // 表单数据
  const formData = reactive({
    fileName: '',
    description: '',
    enabled: '1',
    wartermark: '0',
    viewCfg: '1',
    downloadCfg: '1',
    docEditAuthType: 'ALL',
    docViewAuthType: 'ALL',
    folderMaxSize: undefined as number | undefined,
    attachMaxSize: undefined as number | undefined,
    attachUploadType: '',
  });

  // 多选数组（用于复选框绑定）
  const viewCfgArray = ref<string[]>(['1']); // 默认选中PC端
  const downloadCfgArray = ref<string[]>(['1']); // 默认选中PC端

  // 用户选择数据
  const folderAdminUsers = ref<any[]>([]);
  const docEditUsers = ref<any[]>([]);
  const docViewUsers = ref<any[]>([]);

  // 当前选中的文件夹信息
  const currentFolder = ref<any>(null);
  const currentFolderId = ref<string>('');

  // 用户选择弹窗
  const [registerUsersSelect, { openModal: openUsersSelectModal }] = useModal();
  const currentSelectType = ref('');

  // 根据用户ID数组获取完整的用户信息
  async function getUsersByIds(userIds: string[]) {
    if (!userIds || userIds.length === 0) {
      return [];
    }

    try {
      // 使用getSelectedList接口获取用户信息
      const res = await getSelectedList(userIds);

      if (res.data && res.data.list && Array.isArray(res.data.list)) {
        return res.data.list.map(user => ({
          id: user.id,
          userId: user.id,
          userName: user.fullName || user.realName || user.userName || user.name,
          name: user.fullName || user.realName || user.userName || user.name,
          fullName: user.fullName || user.realName || user.userName || user.name,
          userAccount: user.userAccount || user.account,
          account: user.account || user.userAccount,
          departmentName: user.organize || user.organizeName || user.departmentName || user.deptName,
          deptName: user.deptName || user.departmentName || user.organize || user.organizeName,
          organize: user.organize || user.organizeName || user.departmentName || user.deptName,
          headIcon: user.headIcon || '/api/file/Image/userAvatar/001.png',
          type: user.type || 'user',
        }));
      }

      return [];
    } catch (error) {
      console.error('获取用户信息失败:', error);
      return [];
    }
  }

  // 打开弹窗并加载详情
  async function open(data) {
    console.log('FolderSettingsModal open called with data:', data);

    if (!data || !data.id) {
      console.log('No data or id, returning');
      return;
    }

    currentFolderId.value = data.id;
    currentFolder.value = data;

    // 先打开弹窗
    openModal(true);

    try {
      console.log('Calling getFolderDetail with id:', data.id);
      // 获取文件夹详情
      const res = await getFolderDetail(data.id);
      console.log('getFolderDetail response:', res);

      if (res.data) {
        const detail = res.data;

        // 填充表单数据
        Object.assign(formData, {
          fileName: detail.fileName || '',
          description: detail.description || '',
          enabled: detail.enabled || '1',
          wartermark: detail.wartermark || '0',
          viewCfg: detail.viewCfg || '1',
          downloadCfg: detail.downloadCfg || '1',
          docEditAuthType: detail.docEditAuthType || 'ALL',
          docViewAuthType: detail.docViewAuthType || 'ALL',
          folderMaxSize: detail.folderMaxSize,
          attachMaxSize: detail.attachMaxSize,
          attachUploadType: detail.attachUploadType || '',
        });

        // 将逗号分隔的字符串转换为数组
        viewCfgArray.value = detail.viewCfg ? detail.viewCfg.split(',') : ['1'];
        downloadCfgArray.value = detail.downloadCfg ? detail.downloadCfg.split(',') : ['1'];

        // 根据ID数组获取完整的用户信息
        // 支持两种数据格式：1. 已有完整用户对象 2. 只有用户ID数组
        console.log('FolderSettingsModal: 处理文件夹管理员数据:', detail.folderAdminUsers, detail.folderAdminUserIds);
        if (detail.folderAdminUsers && detail.folderAdminUsers.length > 0 && typeof detail.folderAdminUsers[0] === 'object') {
          // 如果返回的是完整的用户对象数组
          folderAdminUsers.value = detail.folderAdminUsers;
        } else if (detail.folderAdminUserIds && detail.folderAdminUserIds.length > 0) {
          // 如果返回的是用户ID数组
          folderAdminUsers.value = await getUsersByIds(detail.folderAdminUserIds);
        } else {
          folderAdminUsers.value = [];
        }
        console.log('FolderSettingsModal: 最终文件夹管理员数据:', folderAdminUsers.value);

        console.log('FolderSettingsModal: 处理可编辑人员数据:', detail.docEditUsers, detail.docEditAuthIds);
        if (detail.docEditUsers && detail.docEditUsers.length > 0 && typeof detail.docEditUsers[0] === 'object') {
          docEditUsers.value = detail.docEditUsers;
        } else if (detail.docEditAuthIds && detail.docEditAuthIds.length > 0) {
          docEditUsers.value = await getUsersByIds(detail.docEditAuthIds);
        } else {
          docEditUsers.value = [];
        }
        console.log('FolderSettingsModal: 最终可编辑人员数据:', docEditUsers.value);

        console.log('FolderSettingsModal: 处理可查阅人员数据:', detail.docViewUsers, detail.docViewAuthIds);
        if (detail.docViewUsers && detail.docViewUsers.length > 0 && typeof detail.docViewUsers[0] === 'object') {
          docViewUsers.value = detail.docViewUsers;
        } else if (detail.docViewAuthIds && detail.docViewAuthIds.length > 0) {
          docViewUsers.value = await getUsersByIds(detail.docViewAuthIds);
        } else {
          docViewUsers.value = [];
        }
        console.log('FolderSettingsModal: 最终可查阅人员数据:', docViewUsers.value);
      }
    } catch (error) {
      console.error('获取文件夹详情失败:', error);
      createMessage.error('获取文件夹详情失败');
    }
  }

  // 打开用户选择弹窗
  function openUserSelectModal(type: string) {
    currentSelectType.value = type;

    // 根据类型获取当前已选择的用户
    let preSelectedUsers: any[] = [];
    switch (type) {
      case 'folderAdmin':
        preSelectedUsers = folderAdminUsers.value;
        break;
      case 'docEdit':
        preSelectedUsers = docEditUsers.value;
        break;
      case 'docView':
        preSelectedUsers = docViewUsers.value;
        break;
    }

    console.log('FolderSettingsModal: 打开用户选择弹窗，类型:', type, '预选数据:', preSelectedUsers);

    // 打开弹窗并传入预选数据
    openUsersSelectModal(true, { preSelectedUsers });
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

  // 更新文件夹
  async function handleUpdateFolder() {
    // 验证必填字段
    if (!formData.fileName.trim()) {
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
    if (formData.docEditAuthType !== 'ALL' && docEditUsers.value.length === 0) {
      createMessage.error('请选择可编辑人员');
      return;
    }

    // 当文档查阅权限不为"全院"时，必须选择可查阅人员
    if (formData.docViewAuthType !== 'ALL' && docViewUsers.value.length === 0) {
      createMessage.error('请选择可查阅人员');
      return;
    }

    try {
      // 准备API参数
      const params: UpdateFolderParams = {
        id: currentFolderId.value,
        fileName: formData.fileName.trim(),
        description: formData.description || '',
        enabled: formData.enabled,
        wartermark: formData.wartermark,
        // 将多选数组转换为逗号分隔的字符串
        viewCfg: viewCfgArray.value.join(','),
        downloadCfg: downloadCfgArray.value.join(','),
        folderAdminUserIds: folderAdminUsers.value.map(user => user.id),
        // 始终传递人员数组，不再根据权限类型判断
        docEditAuthIds: docEditUsers.value.map(user => user.id),
        docViewAuthIds: docViewUsers.value.map(user => user.id),
        docEditAuthType: formData.docEditAuthType,
        docViewAuthType: formData.docViewAuthType,
        deptId: currentFolder.value.deptId,
        parentId: currentFolder.value.parentId,
        // 文档类型(DEPT-科室资料库,TOPIC-专题信息库)
        docType: 'DEPT',
        // 对象类型，文件夹固定为FOLDER
        objType: 'FOLDER',
        // 知识库限制设置
        folderMaxSize: formData.folderMaxSize,
        attachMaxSize: formData.attachMaxSize,
        // TODO: 日后要改为选择框
        attachUploadType: formData.attachUploadType,
      };

      // 调用API更新文件夹
      await updateFolder(params);

      createMessage.success('文件夹更新成功！');

      // 关闭弹窗
      closeModal();

      // 触发成功事件，通知父组件刷新数据
      emit('success');
    } catch (error) {
      console.error('更新文件夹失败:', error);
      createMessage.error('更新文件夹失败，请重试');
    }
  }

  // 取消
  function handleCancel() {
    closeModal();
  }

  // 暴露方法给父组件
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

  .user-select-btn {
    width: 100%;
    text-align: left;
  }
</style>
