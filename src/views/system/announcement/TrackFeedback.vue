<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="反馈列表" :width="800" :showOkBtn="false" :showCancelBtn="false">
    <div class="track-feedback-container">
      <div class="tabs-wrapper">
        <a-tabs default-active-key="feedback" @change="handleTabChange">
          <a-tab-pane key="feedback" tab="反馈信息">
            <BasicTable @register="registerFeedbackTable">
              <template #tableTitle>
                <div class="table-header">
                  <span class="announcement-title">公告标题：{{ announcementTitle }}</span>
                </div>
              </template>
            </BasicTable>
          </a-tab-pane>
          <a-tab-pane key="unfeedback" tab="未反馈人员">
            <div class="unfeedback-header">
              <a-button type="primary" @click="handleBatchRemind"> 群发提醒 </a-button>
            </div>
            <BasicTable @register="registerUnfeedbackTable"> </BasicTable>
          </a-tab-pane>
        </a-tabs>
      </div>
      <div class="footer-btns">
        <a-button @click="handleClose">
          关闭
        </a-button>
      </div>
    </div>
  </BasicModal>
  
  <!-- 反馈详情弹窗 - 按需显示 -->
  <BasicModal
    v-if="showFeedbackDetailModal"
    @register="registerFeedbackDetailModal"
    title="反馈信息"
    :width="600"
    :showOkBtn="false"
    :showCancelBtn="false"
    :destroyOnClose="true"
    :maskClosable="true"
  >
    <div class="feedback-detail">
      <div class="detail-item">
        <span class="label">接收人：</span>
        <span class="value">{{ feedbackDetailData.receiverName || '-' }}</span>
      </div>
      
      <div class="detail-item">
        <span class="label">反馈信息：</span>
        <div class="feedback-content">
          {{ feedbackDetailData.feedbackContent || '-' }}
        </div>
      </div>
      
      <div class="detail-item">
        <span class="label">附件信息：</span>
        <div class="attachment-info">
          <template v-if="feedbackDetailData.attachmentInfo && feedbackDetailData.attachmentInfo !== '无附件'">
            <span class="attachment-link">📄 {{ feedbackDetailData.attachmentInfo }}</span>
          </template>
          <span v-else class="no-attachment">无附件</span>
        </div>
      </div>
      
      <div class="detail-item">
        <span class="label">反馈时间：</span>
        <span class="value">{{ feedbackDetailData.formattedTime || '-' }}</span>
      </div>
      
      <!-- <div class="detail-item">
        <span class="label">确认状态：</span>
        <span class="value" :style="{ color: feedbackDetailData.confirmed === 1 ? '#52c41a' : '#999' }">
          {{ feedbackDetailData.confirmed === 1 ? '已确认' : '未确认' }}
        </span>
      </div> -->
    </div>
    
    <template #footer>
      <a-button @click="handleCloseFeedbackDetail">关闭</a-button>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, h, nextTick } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicTable, useTable } from '/@/components/Table';
  // import { Icon } from '/@/components/Icon';
  import { Button } from 'ant-design-vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { 
    getBulletinFeedbackListApi, 
    getUnfeedbackUsersApi, 
    remindSingleUserApi,
    batchRemindUsersApi,
    // type BulletinFeedbackQuery,
    // type BulletinUnFeedbackVo
  } from '/@/api/system/announcement';


  defineOptions({ name: 'AnnouncementTrackFeedback' });

  const { createMessage } = useMessage();

  // 公告ID
  const announcementId = ref<string>('');
  // 公告标题
  const announcementTitle = ref<string>('');
  // 反馈详情数据
  const feedbackDetailData = ref<any>({});
  // 控制反馈详情弹窗是否显示
  const showFeedbackDetailModal = ref(false);

  // 反馈列表表格
  const [registerFeedbackTable, { reload: reloadFeedbackTable }] = useTable({
    api: getBulletinFeedbackListApi,
    beforeFetch: () => {
      // 返回公告ID作为API参数
      return announcementId.value;
    },
    afterFetch: (data) => {
      // 如果data是数组，直接返回
      if (Array.isArray(data)) {
        return data;
      }
      
      // 如果data有data字段且是数组，返回data.data
      if (data && data.data && Array.isArray(data.data)) {
        return data.data;
      }
      
      return [];
    },
    showTableSetting: false,
    canResize: false,
    useSearchForm: false,
    pagination: {
      pageSize: 10,
      showSizeChanger: true,
      showTotal: (total: number) => `共 ${total} 条数据`,
    },
    rowKey: 'id',
    immediate: false, // 不立即加载数据，等待手动触发
    customRow: (record) => {
      return {
        onClick: () => {
          handleShowFeedbackDetail(record);
        },
        style: { cursor: 'pointer' }
      };
    },
    columns: [
      {
        title: '确认',
        dataIndex: 'confirmed',
        width: 60,
        align: 'center',
        customRender: ({ record }) => {
          if (record.confirmed === 1) {
            return h('span', { style: { color: '#52c41a' } }, '已确认');
          }
          // 只显示状态，不添加点击事件
          return h('span', { style: { color: '#999' } }, '✔');
        },
      },
      {
        title: '接收人',
        dataIndex: 'receiverName', // 根据接口文档使用receiverName
        width: 120,
      },
      {
        title: '反馈内容',
        dataIndex: 'feedbackContent',
        ellipsis: true,
      },
      {
        title: '反馈人',
        dataIndex: 'feedbackUserName', // 根据接口文档使用feedbackUserName
        width: 100,
        customRender: ({ record }) => {
          // 处理feedbackUserName为null的情况
          return record.feedbackUserName || record.receiverName || '-';
        },
      },
      {
        title: '反馈时间',
        dataIndex: 'feedbackTime',
        width: 150,
        customRender: ({ record }) => {
          // 处理feedbackTime数组格式 [2025, 10, 17, 13, 38, 24]
          if (record.feedbackTime && Array.isArray(record.feedbackTime)) {
            const [year, month, day, hour, minute, second] = record.feedbackTime;
            return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
          }
          return record.feedbackTime || '-';
        },
      }
    ],
  });

  // 未反馈人员表格
  const [registerUnfeedbackTable, { reload: reloadUnfeedbackTable, getSelectRows }] = useTable({
    api: async () => {
      const res = await getUnfeedbackUsersApi(announcementId.value);
      // 处理API响应，根据接口文档，返回的是数组
      if (res && res.data && Array.isArray(res.data)) {
        return {
          list: res.data,
          total: res.data.length,
        };
      }
      // 提供默认的空数据结构
      return {
        list: [],
        total: 0,
      };
    },
    useSearchForm: false,
    showTableSetting: false,
    canResize: false,
    pagination: {
      pageSize: 10,
      showSizeChanger: true,
      showTotal: (total: number) => `共 ${total} 条数据`,
    },
    rowKey: 'userId', // 根据接口文档使用userId作为rowKey
    rowSelection: {
      type: 'checkbox',
    },
    columns: [
      {
        title: '姓名',
        dataIndex: 'realName', // 根据接口文档使用realName
        width: 120,
      },
      {
        title: '工号',
        dataIndex: 'staffNumber', // 根据接口文档使用staffNumber
        width: 150,
      },
      {
        title: '联系方式',
        dataIndex: 'mobilePhone', // 根据接口文档使用mobilePhone
      },
      {
        title: '操作',
        width: 80,
        align: 'center',
        fixed: 'right',
        customRender: ({ record }) => h(Button, { type: 'link', onClick: () => handleRemind(record) }, '提醒'),
      },
    ],
  });

  const [registerModal, { closeModal }] = useModalInner(data => {
    // 重置表单
    announcementId.value = data.id || '';
    announcementTitle.value = data.title || '';
    
    // 弹窗打开后，延迟一点时间再刷新数据，避免重复调用
    setTimeout(() => {
      reloadFeedbackTable();
    }, 100);
  });

  // 反馈详情弹窗注册 - 必须在setup阶段初始化
  const [registerFeedbackDetailModal, { closeModal: closeFeedbackDetailModal, setModalProps: setFeedbackDetailModalProps }] = useModalInner(() => {
    // 弹窗打开时的初始化逻辑
  });


  // 切换标签页
  function handleTabChange(activeKey: string) {
    // 使用nextTick确保表格组件已渲染完成再刷新数据
    nextTick(() => {
      if (activeKey === 'feedback') {
        reloadFeedbackTable();
      } else if (activeKey === 'unfeedback') {
        reloadUnfeedbackTable();
      }
    });
  }

  // 显示反馈详情
  function handleShowFeedbackDetail(record) {
    
    // 处理反馈时间格式
    let formattedTime = '';
    if (record.feedbackTime && Array.isArray(record.feedbackTime)) {
      const [year, month, day, hour, minute, second] = record.feedbackTime;
      formattedTime = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
    }
    
    // 处理附件信息
    let attachmentInfo = '';
    if (record.attachmentInfo && record.attachmentInfo.trim()) {
      attachmentInfo = record.attachmentInfo;
    } else if (record.attachment && record.attachment !== '[]') {
      try {
        const attachments = JSON.parse(record.attachment);
        if (Array.isArray(attachments) && attachments.length > 0) {
          attachmentInfo = attachments.map(att => att.name || att).join(', ');
        }
      } catch (error) {
        // 解析附件信息失败，使用默认值
      }
    }
    
    // 设置反馈详情数据
    feedbackDetailData.value = {
      ...record,
      formattedTime,
      attachmentInfo: attachmentInfo || '无附件'
    };
    
    // 显示弹窗组件
    showFeedbackDetailModal.value = true;
    
    // 等待组件渲染完成后打开弹窗
    nextTick(() => {
      setFeedbackDetailModalProps({ visible: true });
    });
  }

  // 关闭反馈详情弹窗
  function handleCloseFeedbackDetail() {
    closeFeedbackDetailModal();
    // 隐藏弹窗组件
    showFeedbackDetailModal.value = false;
    // 清空数据
    feedbackDetailData.value = {};
  }

  // 确认反馈功能已移除，只显示状态

  // 单个提醒
  async function handleRemind(record: any) {
    try {
      await remindSingleUserApi(announcementId.value, record.userId);
      createMessage.success(`已提醒 ${record.realName}`);
      // 刷新未反馈人员列表
      reloadUnfeedbackTable();
    } catch (error) {
      createMessage.error('提醒失败');
    }
  }

  // 群发提醒
  async function handleBatchRemind() {
    const selectedRows = getSelectRows();
    if (selectedRows.length === 0) {
      createMessage.warning('请先选择要提醒的人员');
      return;
    }
    
    try {
      const userIds = selectedRows.map(row => row.userId);
      await batchRemindUsersApi(announcementId.value, userIds);
      createMessage.success(`已成功提醒 ${selectedRows.length} 人`);
      // 刷新未反馈人员列表
      reloadUnfeedbackTable();
    } catch (error) {
      createMessage.error('批量提醒失败');
    }
  }

  // 关闭弹窗
  function handleClose() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  .track-feedback-container {
    padding: 20px;
    display: flex;
    flex-direction: column;
    height: 100%;

    .tabs-wrapper {
      flex: 1;
      margin-bottom: 0;
      display: flex;
      flex-direction: column;

      :deep(.ant-tabs) {
        flex: 1;
        display: flex;
        flex-direction: column;

        .ant-tabs-content-holder {
          flex: 1;
        }

        .ant-tabs-tab {
          font-size: 14px;
          font-weight: 500;
        }
      }
    }

    .table-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
      padding: 10px 16px;
      background-color: #fafafa;
      border-radius: 4px;

      .announcement-title {
        font-size: 14px;
        color: #333;
        font-weight: 500;
      }
    }

    .unfeedback-header {
      margin-bottom: 16px;
    }

    .footer-btns {
      display: flex;
      justify-content: flex-end;
      gap: 10px;
      margin-top: 20px;
      padding-top: 20px;
      border-top: 1px solid #e8e8e8;

      :deep(.anticon) {
        margin-right: 5px;
      }
    }
  }

  .feedback-detail {
    .detail-item {
      display: flex;
      margin-bottom: 16px;
      align-items: flex-start;

      .label {
        min-width: 80px;
        color: #333;
        font-weight: 500;
        flex-shrink: 0;
      }

      .value {
        color: #666;
        flex: 1;
      }

      .feedback-content {
        flex: 1;
        padding: 8px 12px;
        background-color: #f5f5f5;
        border-radius: 4px;
        min-height: 80px;
        white-space: pre-wrap;
        word-break: break-word;
        line-height: 1.5;
      }

      .attachment-info {
        flex: 1;

        .attachment-link {
          padding: 0;
          color: #1890ff;
          text-decoration: none;

          &:hover {
            text-decoration: underline;
          }
        }

        .no-attachment {
          color: #999;
        }
      }
    }
  }
</style>
