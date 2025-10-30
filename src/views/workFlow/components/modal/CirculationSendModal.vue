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

    <!-- 人员选择弹窗 -->
    <ZhptUsersSelect
      v-model:value="selectedUsers"
      :multiple="true"
      buttonType="modal"
      modalTitle="选择传阅人员"
      @change="handleUserChange"
      ref="userSelectRef" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, reactive, nextTick } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { CloseOutlined } from '@ant-design/icons-vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import ZhptUsersSelect from '/@/components/Zhpt/ZhptUsersSelect.vue';
  import dayjs from 'dayjs';

  defineOptions({ name: 'CirculationSendModal' });

  const emit = defineEmits(['register', 'confirm']);
  const { createMessage } = useMessage();

  const userSelectRef = ref();
  const selectedUsers = ref<string[]>([]);
  const pendingUserList = ref<any[]>([]);
  const readUserList = ref<any[]>([]);
  
  const formState = reactive({
    circulationOpinion: '',
    needFeedback: 1,
  });

  // 待阅人员列表列配置
  const pendingColumns = [
    {
      title: '工号',
      dataIndex: 'userAccount',
      key: 'userAccount',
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
      dataIndex: 'userAccount',
      key: 'userAccount',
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

  const [registerModal, { closeModal, setModalProps }] = useModalInner((data) => {
    // 重置表单
    formState.circulationOpinion = '';
    formState.needFeedback = 1;
    pendingUserList.value = [];
    selectedUsers.value = [];
    
    // 加载已阅人员列表(如果是查看历史传阅记录)
    if (data?.readUserList) {
      readUserList.value = data.readUserList;
    } else {
      readUserList.value = [];
    }
    
    // 如果是编辑模式,回填数据
    if (data?.circulationOpinion) {
      formState.circulationOpinion = data.circulationOpinion;
      formState.needFeedback = data.needFeedback ?? 1;
    }
    
    // 如果传入了待阅人员,回填
    if (data?.pendingUserList) {
      pendingUserList.value = data.pendingUserList;
      selectedUsers.value = data.pendingUserList.map(u => u.userId);
    }
  });

  // 打开人员选择
  function handleSelectUser() {
    nextTick(() => {
      userSelectRef.value?.openModal?.();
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
        userAccount: user.account,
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
  function handleSubmit() {
    // 验证
    if (pendingUserList.value.length === 0) {
      createMessage.warning('请选择传阅人员');
      return;
    }
    
    if (!formState.circulationOpinion.trim()) {
      createMessage.warning('请输入传阅意见');
      return;
    }
    
    // 提交数据
    const data = {
      userList: pendingUserList.value,
      circulationOpinion: formState.circulationOpinion,
      needFeedback: formState.needFeedback,
    };
    
    emit('confirm', data);
    closeModal();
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

