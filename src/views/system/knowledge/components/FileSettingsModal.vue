<template>
  <BasicModal
    @register="registerModal"
    title="编辑文件"
    :width="800"
    :showOkBtn="true"
    :showCancelBtn="true"
    okText="确认"
    cancelText="取消"
    @ok="handleUpdateFile"
    @cancel="handleCancel">
    <div class="modal-content">
      <a-form :model="formData" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" class="centered-form">
        <div class="form-section">
          <h4>基本信息设置</h4>
          <a-form-item label="文件名称" required>
            <a-input v-model:value="formData.fileTitle" placeholder="请输入文件名称" />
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
        </div>

        <div class="form-section">
          <h4>管理权限设置</h4>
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
            <div class="user-select-wrapper">
              <a-button @click="openUserSelectModal('docEdit')" class="user-select-btn"> 选择可编辑人员 </a-button>
              <div class="user-tags" v-if="docEditUsers.length > 0">
                <a-tag v-for="user in docEditUsers" :key="user.id" closable @close="removeUser('docEdit', user.id)">
                  {{ user.fullName }}
                </a-tag>
              </div>
            </div>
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
            <div class="user-select-wrapper">
              <a-button @click="openUserSelectModal('docView')" class="user-select-btn"> 选择可查阅人员 </a-button>
              <div class="user-tags" v-if="docViewUsers.length > 0">
                <a-tag v-for="user in docViewUsers" :key="user.id" closable @close="removeUser('docView', user.id)">
                  {{ user.fullName }}
                </a-tag>
              </div>
            </div>
          </a-form-item>
          <a-form-item label="协同办公">
            <a-radio-group v-model:value="formData.collaborative" :disabled="!isCollaborativeEnabled">
              <a-radio value="1">开启</a-radio>
              <a-radio value="0">关闭</a-radio>
            </a-radio-group>
            <span v-if="!isCollaborativeEnabled" class="text-gray-500 text-sm ml-2">(当前文件格式不支持协同办公)</span>
          </a-form-item>
          <a-form-item label="协同办公人员" v-if="formData.collaborative === '1'">
            <a-radio-group v-model:value="formData.collaborativeAuthType">
              <a-radio value="ALL">全院</a-radio>
              <a-radio value="DEPT">本科室</a-radio>
              <a-radio value="USERS">特定人群</a-radio>
              <a-radio value="POSITION">岗位群组</a-radio>
              <a-radio value="PRIVATE">私人群组</a-radio>
            </a-radio-group>
          </a-form-item>
          <a-form-item label="特定人员" v-if="formData.collaborative === '1' && formData.collaborativeAuthType !== 'ALL'" required>
            <div class="user-select-wrapper">
              <a-button @click="openUserSelectModal('collaborative')" class="user-select-btn"> 选择特定人员 </a-button>
              <div class="user-tags" v-if="collaborativeUsers.length > 0">
                <a-tag v-for="user in collaborativeUsers" :key="user.id" closable @close="removeUser('collaborative', user.id)">
                  {{ user.fullName }}
                </a-tag>
              </div>
            </div>
          </a-form-item>
          <div class="explanation-text">
            <span class="text-red-500">说明:开启协同办公后,该文件支持协同办公,获得协同办公权限的用户,可以线上编辑和更新文档</span>
          </div>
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
  import { getFileDetail, updateFile, type UpdateFileParams } from '/@/api/extend/knowledge';
  import { getUserInfoList } from '/@/api/permission/user';
  import AdvancedUsersSelectModal from './AdvancedUsersSelectModal.vue';

  const emit = defineEmits(['success']);

  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();

  // 表单数据
  const formData = reactive({
    fileTitle: '',
    description: '',
    enabled: '1',
    docEditAuthType: 'ALL',
    docViewAuthType: 'ALL',
    collaborative: '0',
    collaborativeAuthType: 'ALL',
  });

  // 用户选择数据
  const docEditUsers = ref<any[]>([]);
  const docViewUsers = ref<any[]>([]);
  const collaborativeUsers = ref<any[]>([]);

  // 当前文件ID
  const currentFileId = ref('');
  const currentDocType = ref('DEPT');
  // 初始化接口返回的原始文件名
  const originalFileName = ref('');

  // 协同办公是否可用
  const isCollaborativeEnabled = ref(true);

  // 支持协同办公的文件格式
  const collaborativeFormats = ['doc', 'docx', 'xlsx', 'xls', 'pptx', 'ppt', 'wps', 'et'];

  // 用户选择弹窗
  const [registerUsersSelect, { openModal: openUsersSelectModal }] = useModal();
  const currentSelectType = ref('');

  // 打开弹窗并加载详情
  async function open(fileId: string, docType?: string) {
    if (!fileId) {
      return;
    }

    currentFileId.value = fileId;
    currentDocType.value = docType || 'DEPT';

    // 先打开弹窗
    openModal(true);

    try {
      // 获取文件详情
      const res = await getFileDetail(fileId);

      if (res.data) {
        const detail = res.data;

        // 检查文件格式是否支持协同办公
        checkCollaborativeSupport(detail.fileName);

        // 填充表单数据
        Object.assign(formData, {
          fileTitle: detail.fileTitle || detail.fileName || '',
          description: detail.description || '',
          enabled: String(detail.enabled || '1'),
          docEditAuthType: detail.docEditAuthType || 'ALL',
          docViewAuthType: detail.docViewAuthType || 'ALL',
          // 如果文件格式不支持协同办公，强制设为关闭
          collaborative: isCollaborativeEnabled.value ? String(detail.collaborative || '0') : '0',
          collaborativeAuthType: detail.collaborativeAuthType || 'ALL',
        });

        // 记录初始化接口返回的文件名
        originalFileName.value = detail.fileName || '';

        console.log('[文件设置] 是否支持协同办公:', isCollaborativeEnabled.value);
        console.log('[文件设置] 协同办公状态:', formData.collaborative);

        // 加载用户详细信息
        await loadUserDetails(detail);
      }
    } catch (error) {
      console.error('获取文件详情失败:', error);
      createMessage.error('获取文件详情失败');
    }
  }

  // 检查文件格式是否支持协同办公
  function checkCollaborativeSupport(fileName: string) {
    if (!fileName) {
      isCollaborativeEnabled.value = false;
      console.log('[协同办公检查] 文件名为空，禁用协同办公');
      return;
    }

    // 提取文件扩展名（最后一个点后面的部分）
    const lastDotIndex = fileName.lastIndexOf('.');
    if (lastDotIndex === -1) {
      // 没有扩展名
      isCollaborativeEnabled.value = false;
      console.log('[协同办公检查] 文件无扩展名，禁用协同办公');
      return;
    }

    const fileExtension = fileName.substring(lastDotIndex + 1).toLowerCase();
    console.log('[协同办公检查] 文件名:', fileName, '扩展名:', fileExtension);

    // 检查是否在支持的格式列表中
    if (collaborativeFormats.includes(fileExtension)) {
      isCollaborativeEnabled.value = true;
      console.log('[协同办公检查] 文件格式支持协同办公');
    } else {
      isCollaborativeEnabled.value = false;
      console.log('[协同办公检查] 文件格式不支持协同办公，支持的格式:', collaborativeFormats);
    }
  }

  // 加载用户详细信息
  async function loadUserDetails(detail: any) {
    try {
      // 加载文档编辑人员
      if (detail.docEditUsers && detail.docEditUsers.length > 0 && detail.docEditUsers[0].fullName) {
        docEditUsers.value = detail.docEditUsers;
      } else if (detail.docEditAuthIds && detail.docEditAuthIds.length > 0) {
        const res = await getUserInfoList(detail.docEditAuthIds);
        docEditUsers.value = res.data?.list || [];
      } else {
        docEditUsers.value = [];
      }

      // 加载文档查阅人员
      if (detail.docViewUsers && detail.docViewUsers.length > 0 && detail.docViewUsers[0].fullName) {
        docViewUsers.value = detail.docViewUsers;
      } else if (detail.docViewAuthIds && detail.docViewAuthIds.length > 0) {
        const res = await getUserInfoList(detail.docViewAuthIds);
        docViewUsers.value = res.data?.list || [];
      } else {
        docViewUsers.value = [];
      }

      // 加载协同办公人员
      if (detail.collaborativeUsers && detail.collaborativeUsers.length > 0 && detail.collaborativeUsers[0].fullName) {
        collaborativeUsers.value = detail.collaborativeUsers;
      } else if (detail.collaborativeAuthIds && detail.collaborativeAuthIds.length > 0) {
        const res = await getUserInfoList(detail.collaborativeAuthIds);
        collaborativeUsers.value = res.data?.list || [];
      } else {
        collaborativeUsers.value = [];
      }
    } catch (error) {
      console.error('加载用户详细信息失败:', error);
      docEditUsers.value = [];
      docViewUsers.value = [];
      collaborativeUsers.value = [];
    }
  }

  // 打开用户选择弹窗
  function openUserSelectModal(type: string) {
    currentSelectType.value = type;

    // 根据类型获取预填充的用户ID
    let preSelectedIds: string[] = [];
    switch (type) {
      case 'docEdit':
        preSelectedIds = docEditUsers.value.map(user => user.id);
        break;
      case 'docView':
        preSelectedIds = docViewUsers.value.map(user => user.id);
        break;
      case 'collaborative':
        preSelectedIds = collaborativeUsers.value.map(user => user.id);
        break;
    }

    openUsersSelectModal(true, { preSelectedIds });
  }

  // 处理用户选择
  function handleUserSelect(users: any[]) {
    switch (currentSelectType.value) {
      case 'docEdit':
        docEditUsers.value = users;
        break;
      case 'docView':
        docViewUsers.value = users;
        break;
      case 'collaborative':
        collaborativeUsers.value = users;
        break;
    }
  }

  // 移除单个用户
  function removeUser(type: string, userId: string) {
    switch (type) {
      case 'docEdit':
        docEditUsers.value = docEditUsers.value.filter(user => user.id !== userId);
        break;
      case 'docView':
        docViewUsers.value = docViewUsers.value.filter(user => user.id !== userId);
        break;
      case 'collaborative':
        collaborativeUsers.value = collaborativeUsers.value.filter(user => user.id !== userId);
        break;
    }
  }

  // 更新文件
  async function handleUpdateFile() {
    // 验证必填字段
    if (!formData.fileTitle.trim()) {
      createMessage.error('文件名称不能为空');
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

    // 当协同办公人员不为"全院"时，必须选择特定人员
    if (formData.collaborativeAuthType !== 'ALL' && collaborativeUsers.value.length === 0) {
      createMessage.error('请选择特定人员');
      return;
    }

    try {
      // 准备API参数
      const params: any = {
        fileTitle: formData.fileTitle.trim(),
        description: formData.description || '',
        enabled: formData.enabled,
        docEditAuthType: formData.docEditAuthType,
        docViewAuthType: formData.docViewAuthType,
        docEditAuthIds: docEditUsers.value.map(user => user.id),
        docViewAuthIds: docViewUsers.value.map(user => user.id),
        collaborative: formData.collaborative,
        collaborativeAuthType: formData.collaborativeAuthType,
        collaborativeAuthIds: collaborativeUsers.value.map(user => user.id),
        // 文档类型(DEPT-科室资料库,TOPIC-专题信息库,PRIVATE-个人知识库)
        docType: currentDocType.value,
        // 对象类型，文件固定为FILE
        objType: 'FILE',
        // 保持与后端兼容，传入初始化时的原始文件名
        fileName: originalFileName.value,
      };

      // 调用API更新文件
      await updateFile(currentFileId.value, params);

      // createMessage.success('文件更新成功！');

      // 关闭弹窗
      closeModal();

      // 触发成功事件，通知父组件刷新数据
      emit('success');
    } catch (error) {
      console.error('更新文件失败:', error);
      createMessage.error('更新文件失败，请重试');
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

  .user-select-wrapper {
    width: 100%;
  }

  .user-select-btn {
    width: 100%;
    text-align: left;
  }

  .user-tags {
    margin-top: 8px;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .text-red-500 {
    color: #ef4444;
  }

  .text-gray-500 {
    color: #6b7280;
  }

  .text-sm {
    font-size: 0.875rem;
  }

  .ml-2 {
    margin-left: 0.5rem;
  }
</style>
