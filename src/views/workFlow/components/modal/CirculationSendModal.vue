<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="传阅"
    :width="1200"
    @ok="handleSubmit"
    @cancel="handleCancel">
    <div class="circulation-send-modal">
      <!-- 选择传阅人员按钮 -->
      <div class="select-user-section">
        <a-button type="primary" @click="handleSelectUser">
          选择传阅人员
        </a-button>
      </div>

      <!-- 待阅人员列表和已阅人员列表 -->
      <div class="user-list-section">
        <div class="user-list-container">
          <!-- 待阅人员列表 -->
          <div class="user-list-box">
            <div class="user-list-header">待阅人员列表</div>
            <div class="user-list-content">
              <a-table
                :columns="pendingColumns"
                :data-source="pendingUserList"
                :pagination="false"
                :scroll="{ y: 300 }"
                size="small"
                bordered>
                <template #bodyCell="{ column, record, index }">
                  <template v-if="column.key === 'index'">
                    {{ index + 1 }}
                  </template>
                  <template v-if="column.key === 'action'">
                    <a-button type="link" danger size="small" @click="handleRemoveUser(index)">
                      <CloseOutlined />
                    </a-button>
                  </template>
                </template>
              </a-table>
            </div>
          </div>

          <!-- 已阅人员列表 -->
          <div class="user-list-box">
            <div class="user-list-header">已阅人员列表</div>
            <div class="user-list-content">
              <a-table
                :columns="readColumns"
                :data-source="readUserList"
                :pagination="false"
                :scroll="{ y: 300 }"
                size="small"
                bordered>
                <template #bodyCell="{ column, record, index }">
                  <template v-if="column.key === 'index'">
                    {{ index + 1 }}
                  </template>
                </template>
              </a-table>
            </div>
          </div>
        </div>
      </div>

      <!-- 传阅意见 -->
      <div class="opinion-section">
        <div class="form-label">传阅意见:</div>
        <a-textarea
          v-model:value="formState.circulationOpinion"
          :rows="4"
          placeholder="请输入传阅意见"
          style="width: 100%;" />
      </div>

      <!-- 是否需要反馈 -->
      <div class="feedback-section">
        <div class="form-label">是否需要反馈:</div>
        <a-radio-group v-model:value="formState.needFeedback">
          <a-radio :value="1">是</a-radio>
          <a-radio :value="0">否</a-radio>
        </a-radio-group>
      </div>
    </div>
  </BasicModal>

  <!-- 人员选择弹窗（隐藏在视野外） -->
  <div class="circulation-hidden-select" style="position: fixed; left: -9999px; top: -9999px; visibility: hidden;">
    <ZhptUserSelect
      v-model:value="selectedUsers"
      :multiple="true"
      buttonType="button"
      modalTitle="选择传阅人员"
      @change="handleUserChange"
      ref="userSelectRef" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, reactive, nextTick } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { CloseOutlined } from '@ant-design/icons-vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { ZhptUserSelect } from '/@/components/Zhpt/Organize';
  import { useUserStore } from '/@/store/modules/user';
  import dayjs from 'dayjs';
  import { 
    sendCirculationWithHistoryApi, 
    getCirculationBizUsersApi,
    updateCirculationReceiversApi,
  } from '/@/api/workFlow/withFlow/circulation';

  defineOptions({ name: 'CirculationSendModal' });

  const emit = defineEmits(['register', 'confirm', 'success']);
  const { createMessage } = useMessage();
  const userStore = useUserStore();

  const userSelectRef = ref();
  const selectedUsers = ref<string[]>([]);
  const pendingUserList = ref<any[]>([]);
  const readUserList = ref<any[]>([]);
  const isEditMode = ref(false); // 是否为编辑模式
  const originalPendingUserIds = ref<string[]>([]); // 原始的待阅人员ID列表
  const batchId = ref(''); // 传阅批次ID
  
  // 业务数据
  const bizData = ref({
    bizType: '',
    bizId: '',
    bizTitle: '',
    flowId: '',
    nodeCode: '',
    nodeName: '',
  });
  
  const formState = reactive({
    circulationOpinion: '',
    needFeedback: 1,
  });

  // 待阅人员列表列配置
  const pendingColumns = [
    {
      title: '工号',
      dataIndex: 'staffNumber',
      key: 'staffNumber',
      width: 100,
    },
    {
      title: '姓名',
      dataIndex: 'userName',
      key: 'userName',
      width: 150,
    },
    {
      title: '传阅时间',
      dataIndex: 'circulationTime',
      key: 'circulationTime',
      width: 180,
    },
    {
      title: '操作',
      key: 'action',
      width: 60,
      fixed: 'right',
    },
  ];

  // 已阅人员列表列配置
  const readColumns = [
    {
      title: '工号',
      dataIndex: 'staffNumber',
      key: 'staffNumber',
      width: 100,
    },
    {
      title: '姓名',
      dataIndex: 'userName',
      key: 'userName',
      width: 150,
    },
    {
      title: '传阅时间',
      dataIndex: 'circulationTime',
      key: 'circulationTime',
      width: 180,
    },
    {
      title: '阅读时间',
      dataIndex: 'readTime',
      key: 'readTime',
      width: 180,
    },
  ];

  const [registerModal, { closeModal, setModalProps }] = useModalInner(async (data) => {
    // 重置表单
    formState.circulationOpinion = '';
    formState.needFeedback = 1;
    pendingUserList.value = [];
    readUserList.value = [];
    selectedUsers.value = [];
    isEditMode.value = false;
    originalPendingUserIds.value = [];
    batchId.value = '';
    
    // 保存业务数据
    bizData.value = {
      bizType: data?.bizType || '',
      bizId: data?.bizId || '',
      bizTitle: data?.bizTitle || '',
      flowId: data?.flowId || data?.bizId || '',
      nodeCode: data?.nodeCode || '',
      nodeName: data?.nodeName || '',
    };
    
    // 如果是编辑模式,回填数据
    if (data?.circulationOpinion) {
      formState.circulationOpinion = data.circulationOpinion;
      formState.needFeedback = data.needFeedback ?? 1;
    }
    
    // 如果传入了待阅人员,直接使用（用于新增模式）
    if (data?.pendingUserList && Array.isArray(data.pendingUserList) && data.pendingUserList.length > 0) {
      pendingUserList.value = data.pendingUserList;
      selectedUsers.value = data.pendingUserList.map(u => u.userId);
      isEditMode.value = false; // 新增模式
      return; // 直接返回，不再加载API数据
    }
    
    // 加载已有的传阅人员（待阅和已阅）
    if (data?.bizId && data?.bizType) {
      try {
        const res = await getCirculationBizUsersApi({
          bizId: data.bizId,
          bizType: data.bizType,
        });
        
        const result = res?.data || res || {};
        
        // 已阅人员列表
        if (Array.isArray(result.readUsers) && result.readUsers.length > 0) {
          readUserList.value = result.readUsers.map(u => {
            // 解析 userName，格式可能是 "角色/姓名" 或 "姓名"
            const nameParts = (u.userName || '').split('/');
            const actualName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : u.userName;
            
            return {
              userId: u.userId,
              userName: actualName || u.userName || '-',
              staffNumber: u.staffNumber || '',
              departmentName: u.departmentName || (nameParts.length > 1 ? nameParts[0] : ''),
              circulationTime: u.circulationTime || '',
              readTime: u.readTime || '',
            };
          });
        }
        
        // 待阅人员列表（用于编辑模式）
        if (Array.isArray(result.waitUsers) && result.waitUsers.length > 0) {
          const currentTime = dayjs().format('YYYY-MM-DD HH:mm:ss');
          
          pendingUserList.value = result.waitUsers.map(u => {
            // 解析 userName，格式可能是 "角色/姓名" 或 "姓名"
            const nameParts = (u.userName || '').split('/');
            const actualName = nameParts.length > 1 ? nameParts[nameParts.length - 1] : u.userName;
            
            return {
              userId: u.userId,
              userName: actualName || u.userName || '-',
              staffNumber: u.staffNumber || '',
              departmentName: u.departmentName || (nameParts.length > 1 ? nameParts[0] : ''),
              circulationTime: u.circulationTime || currentTime,
            };
          });
          selectedUsers.value = result.waitUsers.map(u => u.userId);
          originalPendingUserIds.value = result.waitUsers.map(u => u.userId); // 保存原始用户ID
          batchId.value = result.waitUsers[0]?.batchId || ''; // 保存batchId
          isEditMode.value = true; // 编辑模式
        }
      } catch (error) {
        console.error('加载传阅人员失败:', error);
      }
    }
  });

  // 打开人员选择
  function handleSelectUser() {
    nextTick(() => {
      // 直接通过 DOM 查找并点击隐藏的按钮
      const hiddenContainer = document.querySelector('.circulation-hidden-select');
      if (hiddenContainer) {
        const btn = hiddenContainer.querySelector('button');
        if (btn) {
          btn.click();
        }
      }
    });
  }

  // 人员选择变化
  function handleUserChange(values: string[], options: any[]) {
    if (!options || options.length === 0) {
      return;
    }
    
    const currentTime = dayjs().format('YYYY-MM-DD HH:mm:ss');
    
    // 找出新增的人员
    const newUsers = options.filter(opt => {
      return !pendingUserList.value.some(u => u.userId === opt.id);
    });
    
    // 添加新人员到待阅列表
    newUsers.forEach(user => {
      pendingUserList.value.push({
        userId: user.id,
        staffNumber: user.staffNumber,
        userName: user.fullName,
        departmentName: user.organize || user.department || '',
        circulationTime: currentTime,
      });
    });
    
    // 移除取消选择的人员
    pendingUserList.value = pendingUserList.value.filter(u => {
      return values.includes(u.userId);
    });
    
    // 更新选中的用户ID
    selectedUsers.value = values;
  }

  // 移除待阅人员
  function handleRemoveUser(index: number) {
    const removedUser = pendingUserList.value[index];
    pendingUserList.value.splice(index, 1);
    
    // 同步更新选中的用户ID
    selectedUsers.value = selectedUsers.value.filter(id => id !== removedUser.userId);
  }

  // 提交
  async function handleSubmit() {
    // 验证
    if (pendingUserList.value.length === 0 && !isEditMode.value) {
      createMessage.warning('请选择传阅人员');
      return;
    }
    
    if (!formState.circulationOpinion.trim()) {
      createMessage.warning('请输入传阅意见');
      return;
    }

    if (!bizData.value.bizId) {
      createMessage.error('缺少业务ID');
      return;
    }

    try {
      setModalProps({ confirmLoading: true });

      // 获取当前用户信息
      const currentUser = userStore.getUserInfo;
      
      if (isEditMode.value) {
        // 编辑模式：调用接口 8 - 更新传阅接收人
        const currentUserIds = pendingUserList.value.map(u => u.userId);
        
        // 计算新增的人员
        const addedUserIds = currentUserIds.filter(id => !originalPendingUserIds.value.includes(id));
        const addReceivers = pendingUserList.value
          .filter(u => addedUserIds.includes(u.userId))
          .map(u => ({
            userId: u.userId,
            userName: u.userName,
          }));
        
        // 计算删除的人员ID
        const removeReceiverIds = originalPendingUserIds.value.filter(id => !currentUserIds.includes(id));
        
        await updateCirculationReceiversApi({
          id: batchId.value,
          bizId: bizData.value.bizId,
          circulateUserId: currentUser?.userId || '',
          circulateUserName: currentUser?.userName || '',
          addReceivers: addReceivers.length > 0 ? addReceivers : undefined,
          removeReceiverIds: removeReceiverIds.length > 0 ? removeReceiverIds : undefined,
          opinions: formState.circulationOpinion,
          needFeedback: formState.needFeedback,
        });
        
        createMessage.success('更新成功');
      } else {
        // 新增模式：调用接口 4 - 创建传阅
        const receivers = pendingUserList.value.map(u => ({
          userId: u.userId,
          userName: u.userName,
        }));

        await sendCirculationWithHistoryApi({
          bizType: bizData.value.bizType,
          bizId: bizData.value.bizId,
          bizTitle: bizData.value.bizTitle,
          flowId: bizData.value.flowId,
          nodeCode: bizData.value.nodeCode,
          nodeName: bizData.value.nodeName,
          circulateUserName: currentUser?.userName || '',
          circulateUserId: currentUser?.userId || '',
          audienceType: 'user',
          audienceDesc: '',
          receivers,
          circulateTime: Date.now(),
          remarks: '',
          needFeedback: formState.needFeedback,
          opinions: formState.circulationOpinion,
        });
        
        createMessage.success('传阅成功');
      }
      
      // 触发成功事件
      emit('success');
      emit('confirm', {
        userList: pendingUserList.value,
        circulationOpinion: formState.circulationOpinion,
        needFeedback: formState.needFeedback,
      });

      closeModal();
    } catch (error) {
      console.error(isEditMode.value ? '更新失败' : '传阅失败', error);
      createMessage.error(isEditMode.value ? '更新失败' : '传阅失败');
    } finally {
      setModalProps({ confirmLoading: false });
    }
  }

  // 取消
  function handleCancel() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  .circulation-send-modal {
    padding: 16px 0;
    
    .select-user-section {
      margin-bottom: 16px;
    }
    
    .user-list-section {
      margin-bottom: 24px;
      
      .user-list-container {
        display: flex;
        gap: 16px;
        
        .user-list-box {
          flex: 1;
          border: 1px solid #d9d9d9;
          border-radius: 4px;
          overflow: hidden;
          
          .user-list-header {
            background-color: #fafafa;
            padding: 8px 12px;
            font-weight: 500;
            border-bottom: 1px solid #d9d9d9;
          }
          
          .user-list-content {
            :deep(.ant-table) {
              .ant-table-thead > tr > th {
                background-color: #fafafa;
              }
            }
          }
        }
      }
    }
    
    .opinion-section,
    .feedback-section {
      margin-bottom: 16px;
      
      .form-label {
        margin-bottom: 8px;
        font-weight: 500;
        
        &::before {
          content: '*';
          color: #ff4d4f;
          margin-right: 4px;
        }
      }
    }
  }
</style>

