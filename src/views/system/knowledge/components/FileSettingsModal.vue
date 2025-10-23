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
            <a-input v-model:value="formData.fileName" placeholder="请输入文件名称" />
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
          <h4>协同办公设置</h4>
          <a-form-item label="协同办公">
            <a-radio-group v-model:value="formData.collaborative">
              <a-radio value="1">开启</a-radio>
              <a-radio value="0">关闭</a-radio>
            </a-radio-group>
          </a-form-item>
          <a-form-item label="协同办公人员">
            <a-radio-group v-model:value="formData.collaborativeAuthType">
              <a-radio value="ALL">全院</a-radio>
              <a-radio value="DEPT">本科室</a-radio>
              <a-radio value="USERS">特定人群</a-radio>
              <a-radio value="POSITION">岗位群组</a-radio>
              <a-radio value="PRIVATE">私人群组</a-radio>
            </a-radio-group>
          </a-form-item>
          <a-form-item label="特定人员" v-if="formData.collaborativeAuthType !== 'ALL'" required>
            <div class="user-select-wrapper">
              <a-button @click="openUserSelectModal" class="user-select-btn"> 选择特定人员 </a-button>
              <div class="user-tags" v-if="collaborativeUsers.length > 0">
                <a-tag v-for="user in collaborativeUsers" :key="user.id" closable @close="removeUser(user.id)">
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
    fileName: '',
    description: '',
    enabled: '1',
    collaborative: '0',
    collaborativeAuthType: 'ALL',
  });

  // 用户选择数据
  const collaborativeUsers = ref<any[]>([]);

  // 当前文件ID
  const currentFileId = ref('');
  const currentDocType = ref('DEPT');

  // 用户选择弹窗
  const [registerUsersSelect, { openModal: openUsersSelectModal }] = useModal();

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

        // 填充表单数据
        Object.assign(formData, {
          fileName: detail.fileName || '',
          description: detail.description || '',
          enabled: detail.enabled || '1',
          collaborative: detail.collaborative || '0',
          collaborativeAuthType: detail.collaborativeAuthType || 'ALL',
        });

        // 加载协同办公人员详细信息
        await loadCollaborativeUsers(detail);
      }
    } catch (error) {
      console.error('获取文件详情失败:', error);
      createMessage.error('获取文件详情失败');
    }
  }

  // 加载协同办公人员详细信息
  async function loadCollaborativeUsers(detail: any) {
    try {
      // 如果返回的是用户对象数组（有 fullName 字段），直接使用
      if (detail.collaborativeUsers && detail.collaborativeUsers.length > 0 && detail.collaborativeUsers[0].fullName) {
        collaborativeUsers.value = detail.collaborativeUsers;
      } else if (detail.collaborativeAuthIds && detail.collaborativeAuthIds.length > 0) {
        // 如果返回的是 ID 数组，调用 API 获取用户信息
        const res = await getUserInfoList(detail.collaborativeAuthIds);
        collaborativeUsers.value = res.data?.list || [];
      } else {
        collaborativeUsers.value = [];
      }
    } catch (error) {
      console.error('加载协同办公人员信息失败:', error);
      collaborativeUsers.value = [];
    }
  }

  // 打开用户选择弹窗
  function openUserSelectModal() {
    // 提取已选用户的ID进行预填充
    const preSelectedIds = collaborativeUsers.value.map(user => user.id);
    openUsersSelectModal(true, { preSelectedIds });
  }

  // 处理用户选择
  function handleUserSelect(users: any[]) {
    collaborativeUsers.value = users;
  }

  // 移除单个用户
  function removeUser(userId: string) {
    collaborativeUsers.value = collaborativeUsers.value.filter(user => user.id !== userId);
  }

  // 更新文件
  async function handleUpdateFile() {
    // 验证必填字段
    if (!formData.fileName.trim()) {
      createMessage.error('文件名称不能为空');
      return;
    }

    // 当协同办公人员不为"全院"时，必须选择特定人员
    if (formData.collaborativeAuthType !== 'ALL' && collaborativeUsers.value.length === 0) {
      createMessage.error('请选择特定人员');
      return;
    }

    try {
      // 准备API参数
      const params: UpdateFileParams = {
        fileName: formData.fileName.trim(),
        description: formData.description || '',
        enabled: formData.enabled,
        collaborative: formData.collaborative,
        collaborativeAuthType: formData.collaborativeAuthType,
        collaborativeAuthIds: collaborativeUsers.value.map(user => user.id),
        // 文档类型(DEPT-科室资料库,TOPIC-专题信息库)
        docType: currentDocType.value,
        // 对象类型，文件固定为FILE
        objType: 'FILE',
      };

      // 调用API更新文件
      await updateFile(currentFileId.value, params);

      createMessage.success('文件更新成功！');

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
</style>
