<template>
  <BasicModal
    @register="registerModal"
    title="新增变更"
    :width="800"
    :showOkBtn="true"
    :showCancelBtn="true"
    okText="确认"
    cancelText="取消"
    @ok="handleSubmit"
    @cancel="handleCancel">
    <div class="modal-content">
      <a-form :model="formData" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" class="centered-form">
        <!-- 变更类型 -->
        <a-form-item label="变更类型" required>
          <a-select v-model:value="formData.operationType" placeholder="请选择变更类型" @change="handleOperationTypeChange">
            <a-select-option value="1">名称变更</a-select-option>
            <a-select-option value="2">科室废除</a-select-option>
            <a-select-option value="3">科室合并</a-select-option>
          </a-select>
        </a-form-item>

        <!-- 名称变更 (operationType = 1) -->
        <template v-if="formData.operationType === '1'">
          <a-form-item label="原科室名称" required>
            <a-input v-model:value="formData.oldName" readonly placeholder="请选择原科室">
              <template #suffix>
                <a-button type="link" size="small" @click="handleSelectOldOrganize">选择</a-button>
              </template>
            </a-input>
          </a-form-item>
          <a-form-item label="现科室名称" required>
            <a-input v-model:value="formData.newName" placeholder="请输入现科室名称" />
          </a-form-item>
          <a-form-item label="批准文号" required>
            <a-input v-model:value="formData.approvalDoc" placeholder="请输入批准文号" />
          </a-form-item>
          <a-form-item label="变动描述">
            <a-textarea v-model:value="formData.description" placeholder="请输入变动描述" :rows="4" />
          </a-form-item>
        </template>

        <!-- 科室废除 (operationType = 2) -->
        <template v-if="formData.operationType === '2'">
          <a-form-item label="要废除的科室" required>
            <a-input v-model:value="formData.oldName" readonly placeholder="请选择要废除的科室">
              <template #suffix>
                <a-button type="link" size="small" @click="handleSelectOldOrganize">选择</a-button>
              </template>
            </a-input>
          </a-form-item>
          <a-form-item label="批准文号" required>
            <a-input v-model:value="formData.approvalDoc" placeholder="请输入批准文号" />
          </a-form-item>
          <a-form-item label="变动描述">
            <a-textarea v-model:value="formData.description" placeholder="请输入变动描述" :rows="4" />
          </a-form-item>
        </template>

        <!-- 科室合并 (operationType = 3) -->
        <template v-if="formData.operationType === '3'">
          <a-form-item label="被合并的科室" required>
            <div class="organize-select-wrapper">
              <a-input v-model:value="selectedOldOrganizesText" readonly placeholder="请选择被合并的科室（可多选）">
                <template #suffix>
                  <a-button type="link" size="small" @click="handleSelectOldOrganizes">选择</a-button>
                </template>
              </a-input>
              <div v-if="selectedOldOrganizes.length > 0" class="selected-tags">
                <a-tag v-for="(org, index) in selectedOldOrganizes" :key="org.id" closable @close="handleRemoveOldOrganize(index)" class="mt-10px">
                  {{ org.fullName }}
                </a-tag>
              </div>
            </div>
          </a-form-item>
          <a-form-item label="被合并到的科室" required>
            <a-input v-model:value="formData.newName" readonly placeholder="请选择被合并到的科室">
              <template #suffix>
                <a-button type="link" size="small" @click="handleSelectNewOrganize">选择</a-button>
              </template>
            </a-input>
          </a-form-item>
          <a-form-item label="批准文号" required>
            <a-input v-model:value="formData.approvalDoc" placeholder="请输入批准文号" />
          </a-form-item>
          <a-form-item label="变动描述">
            <a-textarea v-model:value="formData.description" placeholder="请输入变动描述" :rows="4" />
          </a-form-item>
        </template>
      </a-form>
    </div>
    <!-- 组织选择弹窗（单选） -->
    <OrganizeSelectModal ref="oldOrganizeModalRef" @register="registerOldOrganizeModal" @select="handleOldOrganizeSelect" />
    <OrganizeSelectModal ref="newOrganizeModalRef" @register="registerNewOrganizeModal" @select="handleNewOrganizeSelect" />
    <!-- 组织选择弹窗（多选） -->
    <OrganizeMultiSelectModal ref="oldOrganizesModalRef" @register="registerOldOrganizesModal" @select="handleOldOrganizesSelect" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicModal, useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useUserStore } from '/@/store/modules/user';
  import { createChange } from '/@/api/permission/change';
  import OrganizeSelectModal from '/@/views/permission/deptAttach/components/OrganizeSelectModal.vue';
  import OrganizeMultiSelectModal from './OrganizeMultiSelectModal.vue';

  const emit = defineEmits(['success']);

  const { createMessage } = useMessage();
  const userStore = useUserStore();
  const [registerModal, { openModal, closeModal }] = useModal();
  const [registerOldOrganizeModal] = useModal();
  const [registerNewOrganizeModal] = useModal();
  const [registerOldOrganizesModal] = useModal();

  const oldOrganizeModalRef = ref();
  const newOrganizeModalRef = ref();
  const oldOrganizesModalRef = ref();

  // 表单数据
  const formData = ref({
    operationType: '1', // 默认选中名称变更
    oldName: '',
    oldOrganizeId: '',
    newName: '',
    organizeId: '', // 合并时使用
    approvalDoc: '',
    description: '',
  });

  // 被合并的科室列表（多选）
  const selectedOldOrganizes = ref<any[]>([]);

  // 被合并的科室显示文本
  const selectedOldOrganizesText = computed(() => {
    if (selectedOldOrganizes.value.length === 0) return '';
    return selectedOldOrganizes.value.map(org => org.fullName).join('、');
  });

  // 打开弹窗
  function open() {
    resetForm();
    openModal(true);
  }

  // 重置表单
  function resetForm() {
    formData.value = {
      operationType: '1',
      oldName: '',
      oldOrganizeId: '',
      newName: '',
      organizeId: '',
      approvalDoc: '',
      description: '',
    };
    selectedOldOrganizes.value = [];
  }

  // 变更类型改变
  function handleOperationTypeChange() {
    // 清空相关字段
    formData.value.oldName = '';
    formData.value.oldOrganizeId = '';
    formData.value.newName = '';
    formData.value.organizeId = '';
    formData.value.approvalDoc = '';
    formData.value.description = '';
    selectedOldOrganizes.value = [];
  }

  // 选择原科室（单选）
  function handleSelectOldOrganize() {
    oldOrganizeModalRef.value?.open();
  }

  // 处理原科室选择（单选）
  function handleOldOrganizeSelect(organize: any) {
    formData.value.oldName = organize.fullName || '';
    // 名称变更和科室废除都使用 organizeId
    formData.value.organizeId = organize.id || '';
  }

  // 选择被合并的科室（多选）
  function handleSelectOldOrganizes() {
    oldOrganizesModalRef.value?.open(selectedOldOrganizes.value);
  }

  // 处理被合并的科室选择（多选）
  function handleOldOrganizesSelect(organizes: any[]) {
    selectedOldOrganizes.value = organizes;
  }

  // 移除被合并的科室
  function handleRemoveOldOrganize(index: number) {
    selectedOldOrganizes.value.splice(index, 1);
  }

  // 选择新科室（合并时使用）
  function handleSelectNewOrganize() {
    newOrganizeModalRef.value?.open();
  }

  // 处理新科室选择（合并时使用）
  function handleNewOrganizeSelect(organize: any) {
    formData.value.newName = organize.fullName || '';
    formData.value.organizeId = organize.id || '';
  }

  // 提交表单
  async function handleSubmit() {
    // 验证必填字段
    if (!formData.value.operationType) {
      createMessage.error('请选择变更类型');
      return;
    }

    const operationType = formData.value.operationType;

    // 名称变更验证
    if (operationType === '1') {
      if (!formData.value.oldName || !formData.value.organizeId) {
        createMessage.error('请选择原科室名称');
        return;
      }
      if (!formData.value.newName?.trim()) {
        createMessage.error('请输入现科室名称');
        return;
      }
      if (!formData.value.approvalDoc?.trim()) {
        createMessage.error('请输入批准文号');
        return;
      }
    }

    // 科室废除验证
    if (operationType === '2') {
      if (!formData.value.oldName || !formData.value.organizeId) {
        createMessage.error('请选择要废除的科室');
        return;
      }
      if (!formData.value.approvalDoc?.trim()) {
        createMessage.error('请输入批准文号');
        return;
      }
    }

    // 科室合并验证
    if (operationType === '3') {
      if (selectedOldOrganizes.value.length === 0) {
        createMessage.error('请选择被合并的科室');
        return;
      }
      if (!formData.value.newName || !formData.value.organizeId) {
        createMessage.error('请选择被合并到的科室');
        return;
      }
      if (!formData.value.approvalDoc?.trim()) {
        createMessage.error('请输入批准文号');
        return;
      }
    }

    const hide = createMessage.loading('提交中...', 0);

    try {
      // 构建提交参数
      const params: any = {
        operationType: formData.value.operationType,
        approvalDoc: formData.value.approvalDoc?.trim() || '',
        description: formData.value.description?.trim() || '',
      };

      if (operationType === '1') {
        // 名称变更
        params.oldName = formData.value.oldName;
        params.organizeId = formData.value.organizeId;
        params.newName = formData.value.newName.trim();
      } else if (operationType === '2') {
        // 科室废除
        params.oldName = formData.value.oldName;
        params.organizeId = formData.value.organizeId;
      } else if (operationType === '3') {
        // 科室合并
        // 获取被合并科室的ID和名称，保持顺序一致
        const oldOrganizeIds = selectedOldOrganizes.value.map(org => org.id);
        const oldNames = selectedOldOrganizes.value.map(org => org.fullName || '');

        params.oldOrganizeId = oldOrganizeIds.join(',');
        params.oldName = oldNames.join(',');
        params.organizeId = formData.value.organizeId;
        params.newName = formData.value.newName || '';

        // 获取当前用户信息
        const currentUser = userStore.getUserInfo;
        params.creatorUserId = currentUser?.userId || '';
        params.creatorUserName = currentUser?.userName || '';

        // 获取当前时间戳
        params.changeTime = Date.now();
      }

      await createChange(params);

      hide();
      createMessage.success('新增成功！');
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

  defineExpose({
    open,
  });
</script>

<style lang="less" scoped>
  .modal-content {
    padding: 20px;
  }

  .centered-form {
    .ant-form-item {
      margin-bottom: 24px;
    }
  }

  .organize-select-wrapper {
    width: 100%;

    .selected-tags {
      margin-top: 8px;
    }
  }
</style>
