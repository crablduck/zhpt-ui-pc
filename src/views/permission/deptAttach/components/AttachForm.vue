<template>
  <BasicModal
    @register="registerModal"
    :title="isEdit ? '编辑附件' : '新建附件'"
    :width="800"
    :showOkBtn="true"
    :showCancelBtn="true"
    okText="确认"
    cancelText="取消"
    @ok="handleSubmit"
    @cancel="handleCancel">
    <div class="modal-content">
      <a-form :model="formData" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" class="centered-form">
        <a-form-item label="科室" required>
          <a-input v-model:value="formData.organizeName" readonly placeholder="请选择科室">
            <template #suffix>
              <a-button v-if="!organizeId" type="link" size="small" @click="handleSelectOrganize">选择</a-button>
            </template>
          </a-input>
        </a-form-item>
        <a-form-item label="标题" required>
          <a-input v-model:value="formData.attachmentTitle" placeholder="请输入标题" />
        </a-form-item>
        <a-form-item label="描述" required>
          <a-textarea v-model:value="formData.description" placeholder="请输入描述" :rows="4" />
        </a-form-item>
        <a-form-item label="附件" required>
          <a-upload v-model:file-list="fileList" :before-upload="() => false" multiple :max-count="10" @remove="handleRemoveFile">
            <a-button type="primary" ghost>
              <template #icon>
                <Icon icon="ant-design:cloud-upload-outlined" />
              </template>
              附件上传
            </a-button>
          </a-upload>
          <div class="upload-tip">格式要求:支持所有类型文件，最多上传10个</div>
          <!-- 显示已上传的附件（编辑时） -->
          <div v-if="existingFiles.length > 0" class="existing-files">
            <div v-for="file in existingFiles" :key="file.id" class="file-item">
              <Icon icon="ant-design:file-outlined" />
              <span>{{ file.originalFilename }}</span>
              <a-button type="link" size="small" danger @click="handleRemoveExistingFile(file.id)">删除</a-button>
            </div>
          </div>
        </a-form-item>
        <a-form-item label="类型" required>
          <a-select v-model:value="formData.attachmentType" placeholder="请选择类型">
            <a-select-option value="奖励">奖励</a-select-option>
            <a-select-option value="惩罚">惩罚</a-select-option>
            <a-select-option value="其他">其他</a-select-option>
          </a-select>
        </a-form-item>
      </a-form>
    </div>
  </BasicModal>
  <!-- 组织选择弹窗 -->
  <OrganizeSelectModal @register="registerOrganizeModal" @select="handleOrganizeSelect" />
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useUserStore } from '/@/store/modules/user';
  import { upload } from '/@/api/common';
  import { createAttach, updateAttach, getAttachDetail, type CreateAttachParams } from '/@/api/pub/mail';
  import OrganizeSelectModal from './OrganizeSelectModal.vue';

  interface Props {
    organizeId?: string;
    organizeName?: string;
  }

  const props = defineProps<Props>();

  const emit = defineEmits(['success']);
  const { createMessage } = useMessage();
  const [registerModal, { openModal, closeModal }] = useModal();
  const [registerOrganizeModal, { openModal: openOrganizeModal }] = useModal();
  const userStore = useUserStore();

  // 获取当前用户信息
  const userInfo = computed(() => userStore.getUserInfo);

  // 是否编辑模式
  const isEdit = ref(false);
  const editId = ref('');

  // 表单数据
  const formData = ref<CreateAttachParams & { description: string }>({
    organizeId: '',
    organizeName: '',
    attachmentTitle: '',
    description: '',
    attachmentId: '',
    creatorUserName: '',
    creatorUserId: '',
    attachmentType: '',
  });

  // 文件列表
  const fileList = ref<any[]>([]);
  // 已存在的文件（编辑时）
  const existingFiles = ref<Array<{ id: string; originalFilename: string }>>([]);
  // 已删除的现有文件ID
  const removedFileIds = ref<string[]>([]);

  // 打开弹窗（新建）
  function open() {
    isEdit.value = false;
    editId.value = '';
    resetForm();
    // 如果传入了organizeId，自动填充
    if (props.organizeId && props.organizeName) {
      formData.value.organizeId = props.organizeId;
      formData.value.organizeName = props.organizeName;
    }
    openModal(true);
  }

  // 打开弹窗（编辑）
  async function openEdit(id: string) {
    isEdit.value = true;
    editId.value = id;
    resetForm();

    try {
      const hide = createMessage.loading('加载中...', 0);
      const res = await getAttachDetail(id);
      hide();

      const data = res.data;
      // 如果传入了organizeId，使用传入的值；否则使用详情返回的值
      formData.value = {
        organizeId: props.organizeId || data.organizeId || '',
        organizeName: props.organizeName || data.organizeName || '',
        attachmentTitle: data.attachmentTitle || '',
        description: data.description || '',
        attachmentId: data.attachmentId || '',
        creatorUserName: data.creatorUserName || '',
        creatorUserId: data.creatorUserId || '',
        attachmentType: data.attachmentType || '',
      };

      // 处理已存在的附件
      if (data.attachmentInfo && Array.isArray(data.attachmentInfo)) {
        existingFiles.value = data.attachmentInfo.map((item: any) => ({
          id: item.id,
          originalFilename: item.originalFilename || item.fileName || '',
        }));
      }

      openModal(true);
    } catch (error) {
      console.error('加载详情失败:', error);
      createMessage.error('加载详情失败，请重试');
    }
  }

  // 计算属性：是否允许选择组织（如果传入了organizeId，则不允许修改）
  const organizeId = computed(() => props.organizeId);

  // 选择组织
  function handleSelectOrganize() {
    if (organizeId.value) {
      return; // 如果传入了organizeId，不允许修改
    }
    openOrganizeModal(true);
  }

  // 处理组织选择
  function handleOrganizeSelect(organize: any) {
    if (organizeId.value) {
      return; // 如果传入了organizeId，不允许修改
    }
    formData.value.organizeId = organize.id;
    formData.value.organizeName = organize.fullName || '';
  }

  // 删除文件
  function handleRemoveFile(file: any) {
    const index = fileList.value.findIndex(item => item.uid === file.uid);
    if (index > -1) {
      fileList.value.splice(index, 1);
    }
  }

  // 删除已存在的文件
  function handleRemoveExistingFile(fileId: string) {
    const index = existingFiles.value.findIndex(item => item.id === fileId);
    if (index > -1) {
      existingFiles.value.splice(index, 1);
      removedFileIds.value.push(fileId);
    }
  }

  // 提交表单
  async function handleSubmit() {
    // 验证必填字段
    if (!formData.value.organizeId || !formData.value.organizeName) {
      createMessage.error('请选择科室');
      return;
    }
    if (!formData.value.attachmentTitle?.trim()) {
      createMessage.error('请输入标题');
      return;
    }
    if (!formData.value.description?.trim()) {
      createMessage.error('请输入描述');
      return;
    }
    if (fileList.value.length === 0 && existingFiles.value.length === 0) {
      createMessage.error('请上传附件');
      return;
    }
    if (!formData.value.attachmentType) {
      createMessage.error('请选择类型');
      return;
    }

    const hide = createMessage.loading('提交中...', 0);

    try {
      // 1. 上传新文件
      const newFileIds: string[] = [];
      if (fileList.value.length > 0) {
        for (const fileItem of fileList.value) {
          const file = fileItem.originFileObj || fileItem;
          if (file) {
            const uploadRes = await upload(file);
            if (uploadRes.data && uploadRes.data.fileId) {
              newFileIds.push(uploadRes.data.fileId);
            }
          }
        }
      }

      // 2. 合并文件ID（保留的现有文件 + 新上传的文件）
      const existingFileIds = existingFiles.value.map(item => item.id);
      const allFileIds = [...existingFileIds, ...newFileIds];
      const attachmentId = allFileIds.join(',');

      // 3. 获取当前用户信息
      const currentUser = userInfo.value;
      formData.value.creatorUserName = currentUser.userName || '';
      formData.value.creatorUserId = currentUser.userId || '';
      formData.value.attachmentId = attachmentId;

      // 4. 提交数据（如果传入了organizeId，优先使用传入的值）
      const finalOrganizeId = props.organizeId || formData.value.organizeId;
      const finalOrganizeName = props.organizeName || formData.value.organizeName;

      const params: CreateAttachParams = {
        organizeId: finalOrganizeId,
        organizeName: finalOrganizeName,
        attachmentTitle: formData.value.attachmentTitle.trim(),
        description: formData.value.description.trim(),
        attachmentId: formData.value.attachmentId,
        creatorUserName: formData.value.creatorUserName,
        creatorUserId: formData.value.creatorUserId,
        attachmentType: formData.value.attachmentType,
      };

      if (isEdit.value) {
        await updateAttach(editId.value, params);
      } else {
        await createAttach(params);
      }

      hide();
      createMessage.success(isEdit.value ? '编辑成功！' : '新建成功！');
      closeModal();
      resetForm();
      emit('success');
    } catch (error) {
      hide();
      console.error('提交失败:', error);
      createMessage.error('提交失败，请重试');
    }
  }

  // 取消
  function handleCancel() {
    closeModal();
    resetForm();
  }

  // 重置表单
  function resetForm() {
    formData.value = {
      organizeId: '',
      organizeName: '',
      attachmentTitle: '',
      description: '',
      attachmentId: '',
      creatorUserName: '',
      creatorUserId: '',
      attachmentType: '',
    };
    fileList.value = [];
    existingFiles.value = [];
    removedFileIds.value = [];
  }

  // 暴露方法
  defineExpose({
    open,
    openEdit,
  });
</script>

<style lang="less" scoped>
  .modal-content {
    padding: 20px;
    max-width: 100%;
    margin: 0 auto;
  }

  .centered-form {
    max-width: 800px;
    margin: 0 auto;
  }

  .upload-tip {
    color: #999;
    font-size: 12px;
    margin-top: 4px;
  }

  .existing-files {
    margin-top: 12px;
    padding: 12px;
    background: #f5f5f5;
    border-radius: 4px;

    .file-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px;
      background: #fff;
      border-radius: 4px;
      margin-bottom: 8px;

      &:last-child {
        margin-bottom: 0;
      }

      span {
        flex: 1;
      }
    }
  }
</style>
