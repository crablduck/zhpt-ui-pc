<template>
  <BasicModal 
    v-bind="$attrs" 
    @register="registerModal" 
    title="反馈记录" 
    :width="900" 
    :showOkBtn="false" 
    :showCancelBtn="false">
    <div class="track-feedback-container">
      <div class="tabs-wrapper">
        <a-tabs v-model:activeKey="activeTabKey" @change="handleTabChange">
          <a-tab-pane key="feedback" tab="反馈信息">
            <BasicTable @register="registerFeedbackTable">
              <template #tableTitle>
                <div class="table-header">
                  <span class="biz-title">{{ bizTitleLabel }}：{{ bizTitle }}</span>
                </div>
              </template>
            </BasicTable>
          </a-tab-pane>
          <a-tab-pane key="unfeedback" tab="未反馈人员" v-if="showUnfeedback">
            <div class="unfeedback-header">
              <a-button type="primary" @click="handleBatchRemind"> 群发提醒 </a-button>
            </div>
            <BasicTable @register="registerUnfeedbackTable" />
          </a-tab-pane>
        </a-tabs>
      </div>
      <div class="footer-btns">
        <a-button @click="handleClose">关闭</a-button>
      </div>
    </div>
  </BasicModal>
  
  <!-- 反馈详情弹窗 -->
  <BasicModal
    @register="registerFeedbackDetailModal"
    title="反馈信息"
    :width="600"
    :showOkBtn="false"
    :showCancelBtn="false"
    :destroyOnClose="true"
    :maskClosable="true">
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
      
      <div class="detail-item" v-if="feedbackDetailData.attachments && feedbackDetailData.attachments.length > 0">
        <span class="label">附件信息：</span>
        <div class="attachment-info">
          <FileManager
            :value="feedbackDetailData.attachments"
            :showUploadButton="false"
            :showDelete="false"
            :showPreview="true"
            :showDownload="true"
            :enableOfficePreview="true"
            simple />
        </div>
      </div>
      
      <div class="detail-item">
        <span class="label">反馈时间：</span>
        <span class="value">{{ feedbackDetailData.formattedTime || '-' }}</span>
      </div>
    </div>
    
    <template #footer>
      <a-button @click="handleCloseFeedbackDetail">关闭</a-button>
    </template>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, h, nextTick } from 'vue';
  import { BasicModal, useModalInner, useModal } from '/@/components/Modal';
  import { BasicTable, useTable } from '/@/components/Table';
  import { Button } from 'ant-design-vue';
  import { FileManager } from '/@/components/FileManager';
  import { useMessage } from '/@/hooks/web/useMessage';

  defineOptions({ name: 'CommonTrackFeedbackModal' });

  const props = defineProps({
    // 业务类型标题标签(默认"公告标题")
    bizTitleLabel: {
      type: String,
      default: '标题',
    },
    // 是否显示未反馈人员Tab
    showUnfeedback: {
      type: Boolean,
      default: true,
    },
    // 获取反馈列表API
    getFeedbackListApi: {
      type: Function,
      required: true,
    },
    // 获取未反馈人员列表API
    getUnfeedbackListApi: {
      type: Function,
      required: false,
    },
    // 单个提醒API
    remindSingleApi: {
      type: Function,
      required: false,
    },
    // 批量提醒API
    batchRemindApi: {
      type: Function,
      required: false,
    },
  });

  const { createMessage } = useMessage();

  const bizId = ref<string>('');
  const bizTitle = ref<string>('');
  const activeTabKey = ref<string>('feedback');
  const feedbackDetailData = ref<any>({});

  // 反馈列表表格
  const [registerFeedbackTable, { reload: reloadFeedbackTable }] = useTable({
    api: props.getFeedbackListApi,
    beforeFetch: () => bizId.value,
    afterFetch: (data) => {
      if (Array.isArray(data)) return data;
      if (data && data.data && Array.isArray(data.data)) return data.data;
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
    immediate: false,
    customRow: (record) => ({
      onClick: () => handleShowFeedbackDetail(record),
      style: { cursor: 'pointer' },
    }),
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
          return h('span', { style: { color: '#999' } }, '✔');
        },
      },
      {
        title: '接收人',
        dataIndex: 'receiverName',
        width: 120,
        customRender: ({ record }) => record.receiverName || '-',
      },
      {
        title: '反馈内容',
        dataIndex: 'feedbackContent',
        ellipsis: true,
      },
      {
        title: '反馈人',
        dataIndex: 'feedbackUserName',
        width: 100,
        customRender: ({ record }) => record.feedbackUserName || record.receiverName || '-',
      },
      {
        title: '反馈时间',
        dataIndex: 'feedbackTime',
        width: 150,
        customRender: ({ record }) => {
          if (record.feedbackTime && Array.isArray(record.feedbackTime)) {
            const [year, month, day, hour, minute, second] = record.feedbackTime;
            return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
          }
          return record.feedbackTime || '-';
        },
      },
    ],
  });

  // 未反馈人员表格
  const [registerUnfeedbackTable, {
    reload: reloadUnfeedbackTable,
    getSelectRows,
    setTableData: setUnfeedbackTableData,
    clearSelectedRowKeys,
  }] = useTable({
    api: async (params) => {
      if (!props.getUnfeedbackListApi) return { items: [], total: 0 };
      const { currentPage = 1, pageSize = 10 } = params || {};
      return await props.getUnfeedbackListApi(bizId.value, { currentPage, pageSize });
    },
    useSearchForm: false,
    showTableSetting: false,
    canResize: false,
    pagination: {
      pageSize: 10,
      showSizeChanger: true,
      showTotal: (total: number) => `共 ${total} 条数据`,
    },
    rowKey: 'userId',
    immediate: false,
    rowSelection: {
      type: 'checkbox',
    },
    columns: [
      {
        title: '姓名',
        dataIndex: 'realName',
        width: 120,
        customRender: ({ record }) => record.realName || record.userName || '-',
      },
      {
        title: '工号',
        dataIndex: 'staffNumber',
        width: 150,
        customRender: ({ record }) => record.staffNumber || record.userAccount || '-',
      },
      {
        title: '联系方式',
        dataIndex: 'mobilePhone',
        customRender: ({ record }) => record.mobilePhone || record.phone || '-',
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
    bizId.value = data.bizId || data.id || '';
    bizTitle.value = data.bizTitle || data.title || '';
    activeTabKey.value = 'feedback';
    
    nextTick(() => {
      reloadFeedbackTable();
      if (props.showUnfeedback) {
        setUnfeedbackTableData([]);
        clearSelectedRowKeys();
      }
    });
  });

  const [registerFeedbackDetailModal, { closeModal: closeFeedbackDetailModal, openModal: openFeedbackDetailModal }] = useModal();

  // 切换标签页
  function handleTabChange(activeKey: string) {
    nextTick(() => {
      if (activeKey === 'feedback') {
        reloadFeedbackTable();
      } else if (activeKey === 'unfeedback') {
        clearSelectedRowKeys();
        reloadUnfeedbackTable();
      }
    });
  }

  // 解析附件信息
  function parseAttachments(record): any[] {
    let attachments: any[] = [];
    
    try {
      // 优先处理 attachmentInfo 对象数组（多文件）
      if (record.attachmentInfo && typeof record.attachmentInfo === 'object' && !Array.isArray(record.attachmentInfo)) {
        // 单个附件对象
        const file = record.attachmentInfo;
        const fullPath = file.path && file.fileName ? `${file.path}${file.fileName}` : file.filePath || '';
        attachments.push({
          fileId: record.attachment || file.id,
          name: file.originalFilename || file.fileName || '附件',
          fileName: file.originalFilename || file.fileName || '附件',
          fileExtension: (file.ext || '').toLowerCase(),
          fileSize: file.size || 0,
          filePath: fullPath,
          url: file.url || '',
        });
      } else if (Array.isArray(record.attachmentInfo) && record.attachmentInfo.length > 0) {
        // 多个附件对象数组
        attachments = record.attachmentInfo.map((file: any) => {
          const fullPath = file.path && file.fileName ? `${file.path}${file.fileName}` : file.filePath || '';
          return {
            fileId: file.id,
            name: file.originalFilename || file.fileName || '附件',
            fileName: file.originalFilename || file.fileName || '附件',
            fileExtension: (file.ext || '').toLowerCase(),
            fileSize: file.size || 0,
            filePath: fullPath,
            url: file.url || '',
          };
        });
      } else if (record.attachment && record.attachment !== '[]' && record.attachment !== '') {
        // 兼容旧格式：逗号分隔的文件ID字符串
        if (typeof record.attachment === 'string') {
          const fileIds = record.attachment.split(',').filter(Boolean);
          const fileNames = record.attachmentInfo && typeof record.attachmentInfo === 'string' 
            ? record.attachmentInfo.split(',').filter(Boolean) 
            : [];
          
          fileIds.forEach((fileId, index) => {
            const fileName = fileNames[index] || `附件${index + 1}`;
            const fileExtension = fileName.split('.').pop() || '';
            
            attachments.push({
              fileId: fileId.trim(),
              name: fileName.trim(),
              fileName: fileName.trim(),
              fileExtension: fileExtension.toLowerCase(),
              filePath: '',
              url: '',
            });
          });
        } else if (Array.isArray(record.attachment)) {
          // 兼容：attachment 本身是数组
          attachments = record.attachment.map(item => ({
            fileId: item.fileId || item.id || '',
            name: item.name || item.fileName || '附件',
            fileName: item.name || item.fileName || '附件',
            fileExtension: (item.fileExtension || item.ext || '').toLowerCase(),
            fileSize: item.size || item.fileSize || 0,
            filePath: item.filePath || (item.path && item.fileName ? `${item.path}${item.fileName}` : ''),
            url: item.url || '',
          }));
        }
      }
    } catch (error) {
      console.error('解析附件信息失败:', error);
    }
    
    return attachments;
  }

  // 显示反馈详情
  function handleShowFeedbackDetail(record) {
    let formattedTime = '';
    if (record.feedbackTime && Array.isArray(record.feedbackTime)) {
      const [year, month, day, hour, minute, second] = record.feedbackTime;
      formattedTime = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')} ${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:${String(second).padStart(2, '0')}`;
    }
    
    const attachments = parseAttachments(record);
    
    feedbackDetailData.value = {
      ...record,
      formattedTime,
      attachments,
    };
    
    openFeedbackDetailModal(true);
  }

  // 关闭反馈详情弹窗
  function handleCloseFeedbackDetail() {
    closeFeedbackDetailModal();
    feedbackDetailData.value = {};
  }

  // 单个提醒
  async function handleRemind(record: any) {
    if (!props.remindSingleApi) {
      createMessage.warning('未配置提醒功能');
      return;
    }
    
    try {
      await props.remindSingleApi(bizId.value, record.userId);
      createMessage.success(`已提醒 ${record.realName || record.userName}`);
      reloadUnfeedbackTable();
    } catch (error) {
      createMessage.error('提醒失败');
    }
  }

  // 群发提醒
  async function handleBatchRemind() {
    if (!props.batchRemindApi) {
      createMessage.warning('未配置批量提醒功能');
      return;
    }
    
    const selectedRows = getSelectRows();
    if (selectedRows.length === 0) {
      createMessage.warning('请先选择要提醒的人员');
      return;
    }
    
    try {
      const userIds = selectedRows.map(row => row.userId);
      await props.batchRemindApi(bizId.value, userIds);
      createMessage.success(`已成功提醒 ${selectedRows.length} 人`);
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

      .biz-title {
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
      }
    }
  }
</style>

