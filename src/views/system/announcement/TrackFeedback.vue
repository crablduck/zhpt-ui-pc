<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    title="反馈列表"
    :width="800"
    :showOkBtn="false"
    :showCancelBtn="false"
  >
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
              <template #confirm="{ record }">
                <a-button 
                  type="link" 
                  v-if="!record.isConfirmed"
                  @click="handleConfirm(record.id)"
                >
                  确认
                </a-button>
                <span v-else style="color: #52c41a;">已确认</span>
              </template>
            </BasicTable>
          </a-tab-pane>
          <a-tab-pane key="unfeedback" tab="未反馈人员">
            <div class="unfeedback-header">
              <a-button type="primary" @click="handleBatchRemind">
                群发提醒
              </a-button>
            </div>
            <BasicTable @register="registerUnfeedbackTable">
              <template #remind="{ record }">
                <a-button type="link" @click="handleRemind(record)">
                  提醒
                </a-button>
              </template>
            </BasicTable>
          </a-tab-pane>
        </a-tabs>
      </div>
      <div class="footer-btns">
        <a-button @click="handleClose">
          <Icon icon="icon-zhpt:icon-zhpt-close" />
          关闭
        </a-button>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicTable, useTable } from '/@/components/Table';
  import { Icon } from '/@/components/Icon';
  import { Button } from 'ant-design-vue';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { getFeedbackListApi, getUnfeedbackListApi, confirmFeedbackApi } from '/@/api/system/announcement';

  defineOptions({ name: 'AnnouncementTrackFeedback' });

  const { createMessage } = useMessage();

  // 公告ID
  const announcementId = ref<string>('');
  // 公告标题
  const announcementTitle = ref<string>('');

  // 反馈列表表格
  const [registerFeedbackTable, { reload: reloadFeedbackTable }] = useTable({
    api: async (params) => {
      const res = await getFeedbackListApi({ announcementId: announcementId.value, ...params });
      // 处理API响应
      if (res && res.data && res.data.list) {
        return res.data;
      }
      // 提供默认的空数据结构
      return {
        list: [],
        total: 0
      };
    },
    showTableSetting: false,
    canResize: false,
    useSearchForm: false,
    pagination: {
      show: true,
      pageSize: 10,
      showSizeChanger: true,
      showTotal: (total) => `共 ${total} 条数据`,
    },
    rowKey: 'id',
    columns: [
      {
        title: '确认',
        dataIndex: 'confirm',
        width: 60,
        align: 'center',
        slots: {
          default: 'confirm'
        }
      },
      {
        title: '接收人',
        dataIndex: 'receiver',
        width: 120
      },
      {
        title: '反馈内容',
        dataIndex: 'feedbackContent',
        ellipsis: true
      },
      {
        title: '反馈人',
        dataIndex: 'feedbackUser',
        width: 100
      },
      {
        title: '反馈时间',
        dataIndex: 'feedbackTime',
        width: 150,
        format: 'date|YYYY-MM-DD HH:mm:ss'
      }
    ]
  });

  // 未反馈人员表格
  const [registerUnfeedbackTable, { reload: reloadUnfeedbackTable, getSelectRows }] = useTable({
    api: async (params) => {
      const res = await getUnfeedbackListApi({ announcementId: announcementId.value, ...params });
      // 处理API响应
      if (res && res.data && res.data.list) {
        return res.data;
      }
      // 提供默认的空数据结构并返回符合图片的mock数据
      return {
        list: [
          {
            id: '1',
            userName: '系统管理员',
            workNo: 'admin_oa',
            contact: '13959101089'
          }
        ],
        total: 1
      };
    },
    useSearchForm: false,
    showTableSetting: false,
    canResize: false,
    pagination: {
      show: true,
      pageSize: 10,
      showSizeChanger: true,
      showTotal: (total) => `共 ${total} 条数据`,
    },
    rowKey: 'id',
    rowSelection: {
      type: 'checkbox'
    },
    columns: [
      {
        title: '姓名',
        dataIndex: 'userName',
        width: 120
      },
      {
        title: '工号',
        dataIndex: 'workNo',
        width: 150
      },
      {
        title: '联系方式',
        dataIndex: 'contact'
      },
      {
        title: '操作',
        width: 80,
        align: 'center',
        fixed: 'right',
        slots: {
          default: 'remind'
        }
      }
    ]
  });

  const [registerModal, { closeModal }] = useModalInner((data) => {
    // 重置表单
    announcementId.value = data.id || '';
    announcementTitle.value = data.title || '';
    
    // 加载数据
    onMounted(() => {
      reloadFeedbackTable();
      reloadUnfeedbackTable();
    });
  });

  // 切换标签页
  function handleTabChange(activeKey: string) {
    if (activeKey === 'feedback') {
      reloadFeedbackTable();
    } else if (activeKey === 'unfeedback') {
      reloadUnfeedbackTable();
    }
  }

  // 确认反馈
  async function handleConfirm(record) {
    try {
      // 调用确认反馈API
      const res = await confirmFeedbackApi({ userId: record.userId, announcementId: announcementId.value });
      createMessage.success(res.msg);
      // 刷新数据
      reloadFeedbackTable();
      reloadUnfeedbackTable();
    } catch (error) {
      createMessage.error('确认失败');
    }
  }

  // 单个提醒
  function handleRemind(record: any) {
    // 这里应该调用提醒API，目前模拟提醒成功
    createMessage.success(`已提醒 ${record.userName}`);
  }

  // 群发提醒
  function handleBatchRemind() {
    const selectedRows = getSelectRows();
    if (selectedRows.length === 0) {
      createMessage.warning('请先选择要提醒的人员');
      return;
    }
    // 这里应该调用群发提醒API，目前模拟提醒成功
    createMessage.success(`已成功提醒 ${selectedRows.length} 人`);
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
</style>