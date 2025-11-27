<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="zhpt-content-wrapper-content">
        <a-tabs v-model:activeKey="activeTab" @change="handleTabChange">
          <a-tab-pane key="receive" tab="收件箱附件"></a-tab-pane>
          <a-tab-pane key="send" tab="发件箱附件"></a-tab-pane>
        </a-tabs>

        <div class="table-container">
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
        </div>
      </div>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useTabs } from '/@/hooks/web/useTabs';
  import { defHttp } from '/@/utils/http/axios';

  defineOptions({ name: 'attachment-manage' });

  const { createMessage } = useMessage();
  const { setTitle } = useTabs();

  // 当前激活的Tab
  const activeTab = ref<string>('receive');

  // 选中的行
  const selectedRowKeys = ref<string[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);

  // 格式化日期
  const formatDate = (timestamp: number | string) => {
    if (timestamp === null || timestamp === undefined || timestamp === '') return '-';
    const numeric = typeof timestamp === 'string' ? Number(timestamp) : timestamp;
    if (!numeric || Number.isNaN(numeric)) return '-';
    const date = new Date(numeric);
    if (Number.isNaN(date.getTime())) return '-';
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // 格式化文件大小
  const formatSize = (size: number | string) => {
    const numericSize = typeof size === 'string' ? Number(size) : size;
    if (!numericSize || Number.isNaN(numericSize)) return '-';
    return numericSize.toFixed(2);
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
      dataIndex: 'sendTime',
      width: 120,
      align: 'center',
      customRender: ({ record }) => formatDate(record.sendTime),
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
          component: 'Input',
          componentProps: {
            placeholder: '请输入附件类型，如docx等',
            submitOnPressEnter: true,
          },
          colProps: { span: 7 },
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

  // 从响应头中提取文件名
  const extractFilenameFromHeaders = (headers: any): string | null => {
    const contentDisposition = headers['content-disposition'] || headers['Content-Disposition'];
    if (!contentDisposition) {
      return null;
    }

    // 匹配 filename= 后面的值
    const filenameMatch = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
    if (filenameMatch && filenameMatch[1]) {
      let filename = filenameMatch[1];
      // 移除引号
      filename = filename.replace(/['"]/g, '');
      // URL 解码
      try {
        filename = decodeURIComponent(filename);
      } catch (e) {
        // 如果解码失败，使用原始值
        console.warn('文件名解码失败，使用原始值:', filename);
      }
      return filename;
    }
    return null;
  };

  // 下载单个附件
  const downloadSingleAttachment = async (attachId: string, attachName: string) => {
    try {
      // 调用下载接口，使用 isReturnNativeResponse 获取完整响应对象（包含响应头）
      const response = await defHttp.get(
        {
          url: `/api/common/upload/${attachId}`,
          responseType: 'blob',
        },
        {
          isTransformResponse: false, // 不转换响应数据，直接返回blob
          isReturnNativeResponse: true, // 返回原生响应对象，以便获取响应头
        },
      );

      // 从响应头中提取文件名
      let downloadFileName = attachName; // 默认使用传入的文件名
      const extractedFilename = extractFilenameFromHeaders(response.headers);
      if (extractedFilename) {
        downloadFileName = extractedFilename;
      }

      // 创建下载链接
      const blob = new Blob([response.data], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = downloadFileName;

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
      await downloadSingleAttachment(record.attachId, record.attachName);
      createMessage.success('下载成功！');
    } catch (error) {
      console.error('下载附件失败:', error);
      createMessage.error('下载附件失败，请重试');
    }
  }

  // 批量下载附件（打包下载）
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
      // 收集所有选中附件的 ID
      const attachIds: string[] = [];
      selectedRows.forEach((attachment: any) => {
        if (attachment.attachId) {
          attachIds.push(attachment.attachId);
        }
      });

      if (attachIds.length === 0) {
        createMessage.warning('没有可下载的附件');
        return;
      }

      // 将 ID 用逗号连接成字符串
      const filelds = attachIds.join(',');

      // 调用打包下载接口，使用 isReturnNativeResponse 获取完整响应对象（包含响应头）
      const response = await defHttp.get(
        {
          url: `/api/common/upload/packageDownload/${filelds}`,
          responseType: 'blob',
        },
        {
          isTransformResponse: false, // 不转换响应数据，直接返回blob
          isReturnNativeResponse: true, // 返回原生响应对象，以便获取响应头
        },
      );

      // 从响应头中提取文件名
      let downloadFileName = `附件打包_${new Date().getTime()}.zip`; // 默认文件名
      const extractedFilename = extractFilenameFromHeaders(response.headers);
      if (extractedFilename) {
        downloadFileName = extractedFilename;
      }

      // 创建下载链接
      const blob = new Blob([response.data], { type: 'application/octet-stream' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = downloadFileName;

      // 触发下载
      document.body.appendChild(link);
      link.click();

      // 清理
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      createMessage.success(`成功下载 ${attachIds.length} 个附件！`);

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

  // 组件挂载时设置标题
  onMounted(() => {
    setTitle('附件管理');
  });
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
    flex-shrink: 0;
  }

  :deep(.ant-tabs-content-holder) {
    display: none;
  }

  .table-container {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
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
