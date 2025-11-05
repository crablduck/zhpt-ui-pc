<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="zhpt-content-wrapper-content">
        <a-tabs v-model:activeKey="activeTab" @change="handleTabChange">
          <a-tab-pane key="receive" tab="收件箱附件">
            <BasicTable @register="registerTable">
              <template #tableTitle>
                <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-download" @click="handleBatchDownload" :disabled="!hasSelected">
                  打包下载附件
                </a-button>
              </template>
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'lastModifyTime'">
                  {{ formatDate(record.lastModifyTime) }}
                </template>
                <template v-if="column.key === 'attachSize'">
                  {{ formatSize(record.attachSize) }}
                </template>
                <template v-if="column.key === 'action'">
                  <TableAction :actions="getTableActions(record)" />
                </template>
              </template>
            </BasicTable>
          </a-tab-pane>
          <a-tab-pane key="send" tab="发件箱附件">
            <BasicTable @register="registerTable">
              <template #tableTitle>
                <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-download" @click="handleBatchDownload" :disabled="!hasSelected">
                  打包下载附件
                </a-button>
              </template>
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'lastModifyTime'">
                  {{ formatDate(record.lastModifyTime) }}
                </template>
                <template v-if="column.key === 'attachSize'">
                  {{ formatSize(record.attachSize) }}
                </template>
                <template v-if="column.key === 'action'">
                  <TableAction :actions="getTableActions(record)" />
                </template>
              </template>
            </BasicTable>
          </a-tab-pane>
        </a-tabs>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import type { FormSchema } from '/@/components/Form';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { defHttp } from '/@/utils/http/axios';
  import { useBaseStore } from '/@/store/modules/base';

  defineOptions({ name: 'attachment-manage' });

  const { t } = useI18n();
  const { createMessage } = useMessage();
  const baseStore = useBaseStore();

  // 当前激活的Tab
  const activeTab = ref<string>('receive');

  // 选中的行
  const selectedRowKeys = ref<string[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);

  // 格式化日期
  const formatDate = (timestamp: number) => {
    if (!timestamp) return '-';
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // 格式化文件大小
  const formatSize = (size: number) => {
    if (!size) return '-';
    return size.toFixed(2);
  };

  // 表格列配置
  const columns = computed((): BasicColumn[] => [
    // {
    //   title: '序号',
    //   dataIndex: 'attachSort',
    //   width: 80,
    //   align: 'center',
    // },
    {
      title: '附件名称',
      dataIndex: 'attachOriginName',
      ellipsis: true,
    },
    {
      title: '发送日期',
      dataIndex: 'lastModifyTime',
      width: 120,
      align: 'center',
    },
    {
      title: '发件人',
      dataIndex: 'senderName',
      width: 120,
      align: 'center',
    },
    {
      title: '发布科室',
      dataIndex: 'senderDeptName',
      width: 150,
    },
    {
      title: '附件类型',
      dataIndex: 'attachType',
      width: 120,
      align: 'center',
    },
    {
      title: '附件大小(KB)',
      dataIndex: 'attachSize',
      width: 120,
      align: 'center',
    },
  ]);

  // 获取附件列表API
  const getAttachmentListApi = params => {
    return defHttp.get({
      url: '/api/pub/mail/attach',
      params: {
        ...params,
        mailType: activeTab.value,
      },
    });
  };

  const [registerTable, { reload, getSelectRows, setSelectedRowKeys, getDataSource }] = useTable({
    api: getAttachmentListApi,
    columns,
    useSearchForm: true,
    beforeFetch: params => {
      // 处理日期范围参数
      if (params.sendTime && Array.isArray(params.sendTime) && params.sendTime.length === 2) {
        // 将时间戳转换为 yyyy-MM-DD 格式
        const formatDate = timestamp => {
          if (!timestamp) return '';
          const date = new Date(timestamp);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        };

        params.sendTimeStart = formatDate(params.sendTime[0]);
        params.sendTimeEnd = formatDate(params.sendTime[1]);
        delete params.sendTime; // 删除原始字段
      }

      // 添加mailType参数
      params.mailType = activeTab.value;

      return params;
    },
    rowSelection: {
      type: 'checkbox',
      onChange: (keys: string[]) => {
        selectedRowKeys.value = keys;
        setSelectedRowKeys(keys);
      },
    },
    formConfig: {
      schemas: [
        {
          field: 'attachOriginName',
          label: '附件名称',
          component: 'Input',
          componentProps: {
            placeholder: '请输入附件名称',
            submitOnPressEnter: true,
          },
          colProps: { span: 6 },
        },
        {
          field: 'sendTime',
          label: '发起时间',
          component: 'DateRange',
          componentProps: {
            format: 'YYYY-MM-DD',
            placeholder: ['开始时间', '结束时间'],
            valueFormat: 'YYYY-MM-DD',
          },
          colProps: { span: 6 },
        },
        {
          field: 'senderName',
          label: '发布人',
          component: 'Input',
          componentProps: {
            placeholder: '请输入发布人',
            submitOnPressEnter: true,
          },
          colProps: { span: 6 },
        },
        {
          field: 'senderDeptName',
          label: '发布科室',
          component: 'Input',
          componentProps: {
            placeholder: '请输入发布科室',
            submitOnPressEnter: true,
          },
          colProps: { span: 6 },
        },
        {
          field: 'attachType',
          label: '附件类型',
          component: 'Select',
          componentProps: {
            placeholder: '请选择',
            allowClear: true,
            options: [],
          },
          colProps: { span: 6 },
        },
      ],
    },
    actionColumn: {
      width: 100,
      title: '操作',
      dataIndex: 'action',
    },
  });

  // 表格操作按钮
  function getTableActions(record): ActionItem[] {
    return [
      {
        label: '下载',
        onClick: handleDownload.bind(null, record),
      },
    ];
  }

  // 下载单个附件
  const downloadSingleAttachment = async (attachId: string, attachName: string) => {
    try {
      // 调用下载接口
      const response = await defHttp.get(
        {
          url: `/api/common/upload/${attachId}`,
          responseType: 'blob',
        },
        {
          isTransformResponse: false, // 不转换响应数据，直接返回blob
        },
      );

      // 创建下载链接
      const blob = new Blob([response], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = attachName;

      // 触发下载
      document.body.appendChild(link);
      link.click();

      // 清理
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(`下载附件 ${attachName} 失败:`, error);
      throw error;
    }
  };

  // 下载单个附件
  async function handleDownload(record: any) {
    try {
      await downloadSingleAttachment(record.id, record.attachName);
      createMessage.success('下载成功！');
    } catch (error) {
      console.error('下载附件失败:', error);
      createMessage.error('下载附件失败，请重试');
    }
  }

  // 批量下载附件
  async function handleBatchDownload() {
    if (!hasSelected.value) {
      createMessage.warning('请先选择要下载的附件');
      return;
    }

    const selectedRows = getSelectRows();
    if (!selectedRows || selectedRows.length === 0) {
      createMessage.warning('请先选择要下载的附件');
      return;
    }

    try {
      // 依次下载所有选中的附件
      for (let i = 0; i < selectedRows.length; i++) {
        const attachment = selectedRows[i];
        if (attachment.id) {
          await downloadSingleAttachment(attachment.id, attachment.attachName);
          // 添加短暂延迟，避免同时下载太多文件
          if (i < selectedRows.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 300));
          }
        }
      }

      createMessage.success(`成功下载 ${selectedRows.length} 个附件！`);

      // 清空选中状态
      selectedRowKeys.value = [];
      setSelectedRowKeys([]);
    } catch (error) {
      console.error('批量下载附件失败:', error);
      createMessage.error('批量下载附件失败，请重试');
    }
  }

  // Tab切换处理
  function handleTabChange(key: string) {
    activeTab.value = key;
    // 清空选中状态
    selectedRowKeys.value = [];
    setSelectedRowKeys([]);
    // 重新加载表格数据
    reload();
  }
</script>

<style lang="less" scoped>
  .zhpt-content-wrapper {
    overflow: hidden;
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .zhpt-content-wrapper-center {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .zhpt-content-wrapper-content {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  // Tab样式调整
  :deep(.ant-tabs) {
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  :deep(.ant-tabs-content-holder) {
    flex: 1;
    overflow: hidden;
  }

  :deep(.ant-tabs-content) {
    height: 100%;
  }

  :deep(.ant-tabs-tabpane) {
    height: 100%;
  }

  // 确保表格容器有足够空间显示分页
  :deep(.ant-table-wrapper) {
    flex: 1;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  :deep(.ant-table-container) {
    flex: 1;
    overflow: auto;
    min-height: 0;
  }

  :deep(.ant-pagination) {
    margin: 16px 0;
    padding: 0 16px;
    flex-shrink: 0;
    height: auto;
    min-height: 32px;
  }
</style>
