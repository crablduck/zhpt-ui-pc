<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    :title="getTitle"
    :width="800"
    @ok="handleSubmit"
    :footer="null"
  >
    <div class="permission-content">
      <div class="permission-header">
        <h3>{{ templateInfo.moduleName }} - {{ permissionType === 'operation' ? '操作权限' : '查阅权限' }}</h3>
        <p>模块代码：{{ templateInfo.moduleCode }}</p>
      </div>

      <div class="select-section">
        <div class="select-title">选择授权用户</div>
        <ZhptUsersSelect
          v-model:value="selectedUserIds"
          multiple
          buttonType="button"
          modalTitle="选择用户"
          placeholder="请选择用户"
        />
      </div>

      <div class="button-section">
        <Button @click="handleCancel">取消</Button>
        <Button type="primary" @click="handleSubmit">确认</Button>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
import { reactive, ref, computed } from 'vue';
import { BasicModal, useModalInner } from '/@/components/Modal';
import { Button } from 'ant-design-vue';
import { useMessage } from '/@/hooks/web/useMessage';
import { ZhptUsersSelect } from '/@/components/Zhpt/Organize';
import { 
  saveUserPermissionApi,
  deleteUserPermissionApi,
} from '/@/api/system/template';

defineOptions({ name: 'TemplatePermissionManage' });

const emit = defineEmits(['success', 'register']);
const { createMessage } = useMessage();

const permissionType = ref('operation');
const templateInfo = reactive({
  id: '',
  moduleCode: '',
  moduleName: '',
});

// 选中的用户ID列表
const selectedUserIds = ref<string[]>([]);

const [registerModal, { setModalProps, closeModal, openModal }] = useModalInner(async (data) => {
  setModalProps({ confirmLoading: false });
  
  Object.assign(templateInfo, data.record);
  permissionType.value = data.type || 'operation';
  
  // 重置选择的用户
  selectedUserIds.value = [];
});

// 暴露openModal方法给父组件
defineExpose({
  openModal,
});

const getTitle = computed(() => `${templateInfo.moduleName} - ${permissionType.value === 'operation' ? '操作权限' : '查阅权限'}管理`);

async function handleSubmit() {
  try {
    // 处理选中的用户ID列表
    const processedUserIds = selectedUserIds.value.map(id => {
      // 从UsersSelect组件返回的ID格式通常是 'id--type'，需要提取纯ID
      const match = id.match(/^(.*?)--(user|department|role|position|group|system)$/);
      return match ? match[1] : id;
    });

    // 这里可以根据实际需求处理选中的用户
    for (const userId of processedUserIds) {
      await saveUserPermissionApi({
        templateId: templateInfo.id,
        userId: userId,
        permissionType: permissionType.value,
      });
    }

    createMessage.success('授权成功');
    closeModal();
    emit('success');
  } catch (error) {
    createMessage.error('授权失败');
  }
}

function handleCancel() {
  closeModal();
}
</script>

<style lang="less" scoped>
.permission-content {
  .permission-header {
    margin-bottom: 20px;
    padding-bottom: 16px;
    border-bottom: 1px solid #f0f0f0;

    h3 {
      margin: 0 0 8px 0;
      font-size: 16px;
      font-weight: 600;
    }

    p {
      margin: 0;
      color: #666;
    }
  }

  .select-section {
    margin-bottom: 20px;
    
    .select-title {
      margin-bottom: 8px;
      font-size: 14px;
      color: #333;
      font-weight: 500;
    }
  }

  .button-section {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 30px;
  }
}
</style>
