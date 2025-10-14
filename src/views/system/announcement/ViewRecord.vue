<template>
  <BasicModal 
    v-bind="$attrs" 
    @register="registerModal" 
    :title="modalTitle" 
    :width="800"
    :showOkBtn="false"
    :showCancelBtn="false"
  >
    <div class="p-4">
      <a-alert 
        :message="`公告标题：${announcementTitle}`" 
        type="info" 
        show-icon 
        class="mb-4" 
      />
      
      <div class="mb-4">
        <a-statistic-group>
          <a-row :gutter="16">
            <a-col :span="8">
              <a-statistic 
                title="总浏览人数" 
                :value="statistics.totalUsers" 
                suffix="人"
                :value-style="{ color: '#3f8600' }"
              />
            </a-col>
            <a-col :span="8">
              <a-statistic 
                title="总浏览次数" 
                :value="statistics.totalViews" 
                suffix="次"
                :value-style="{ color: '#1890ff' }"
              />
            </a-col>
            <a-col :span="8">
              <a-statistic 
                title="平均浏览时长" 
                :value="statistics.avgDuration" 
                suffix="分钟"
                :value-style="{ color: '#cf1322' }"
              />
            </a-col>
          </a-row>
        </a-statistic-group>
      </div>

      <BasicTable @register="registerTable">
        <template #toolbar>
          <div class="flex justify-between items-center w-full">
            <h3 class="text-lg font-medium">详细浏览记录</h3>
            <a-button type="primary" @click="exportRecords">
              导出记录
            </a-button>
          </div>
        </template>
      </BasicTable>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, reactive } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicTable, useTable, BasicColumn } from '/@/components/Table';
  import { getViewRecordsApi } from '/@/api/system/announcement';
  import { useMessage } from '/@/hooks/web/useMessage';

  const announcementId = ref('');
  const announcementTitle = ref('');
  const { createMessage } = useMessage();

  const statistics = reactive({
    totalUsers: 0,
    totalViews: 0,
    avgDuration: 0,
  });

  const modalTitle = computed(() => '浏览记录详情');

  const emit = defineEmits(['register']);

  const columns: BasicColumn[] = [
    {
      title: '序号',
      dataIndex: 'index',
      width: 60,
      customRender: ({ index }) => index + 1,
    },
    {
      title: '用户姓名',
      dataIndex: 'userName',
      width: 100,
    },
    {
      title: '所属部门',
      dataIndex: 'department',
      width: 120,
    },
    {
      title: '用户ID',
      dataIndex: 'userId',
      width: 120,
    },
    {
      title: '浏览时间',
      dataIndex: 'viewTime',
      width: 160,
      format: 'date|YYYY-MM-DD HH:mm:ss',
    },
    {
      title: '浏览时长',
      dataIndex: 'viewDuration',
      width: 100,
    },
    {
      title: 'IP地址',
      dataIndex: 'ipAddress',
      width: 130,
    },
    {
      title: '浏览器',
      dataIndex: 'browser',
      width: 120,
    },
    {
      title: '操作系统',
      dataIndex: 'os',
      ellipsis: true,
    },
  ];

  const [registerTable, { reload: reloadTable }] = useTable({
    api: getViewRecordsData,
    columns,
    showIndexColumn: false,
    size: 'small',
    bordered: true,
  });

  const [registerModal, { closeModal, changeLoading }] = useModalInner(init);

  async function init(data) {
    announcementId.value = data.id;
    announcementTitle.value = data.title || '公告标题';
    await loadData();
  }

  async function loadData() {
    changeLoading(true);
    try {
      await reloadTable();
      // 加载统计数据
      await loadStatistics();
    } catch (error) {
      createMessage.error('加载浏览记录失败');
    } finally {
      changeLoading(false);
    }
  }

  async function getViewRecordsData() {
    const res = await getViewRecordsApi(announcementId.value);
    
    // 扩展Mock数据，添加更多字段
    const mockData = {
      code: 200,
      data: {
        list: [
          {
            id: '1',
            userId: 'user001',
            userName: '张三',
            department: '技术部',
            viewTime: '2025-08-10 14:30:00',
            viewDuration: '5分钟',
            ipAddress: '192.168.1.100',
            browser: 'Chrome 96',
            os: 'Windows 10'
          },
          {
            id: '2',
            userId: 'user002',
            userName: '李四',
            department: '人事部',
            viewTime: '2025-08-10 15:20:00',
            viewDuration: '3分钟',
            ipAddress: '192.168.1.101',
            browser: 'Firefox 95',
            os: 'macOS 12'
          },
          {
            id: '3',
            userId: 'user003',
            userName: '王五',
            department: '财务部',
            viewTime: '2025-08-10 16:10:00',
            viewDuration: '8分钟',
            ipAddress: '192.168.1.102',
            browser: 'Safari 15',
            os: 'macOS 12'
          },
          {
            id: '4',
            userId: 'user004',
            userName: '赵六',
            department: '技术部',
            viewTime: '2025-08-10 17:00:00',
            viewDuration: '4分钟',
            ipAddress: '192.168.1.103',
            browser: 'Edge 96',
            os: 'Windows 11'
          },
          {
            id: '5',
            userId: 'user005',
            userName: '孙七',
            department: '市场部',
            viewTime: '2025-08-10 18:30:00',
            viewDuration: '6分钟',
            ipAddress: '192.168.1.104',
            browser: 'Chrome 96',
            os: 'Ubuntu 20.04'
          }
        ],
        total: 5
      },
      msg: '获取成功'
    };
    
    return mockData;
  }

  async function loadStatistics() {
    // Mock统计数据
    statistics.totalUsers = 5;
    statistics.totalViews = 8;
    statistics.avgDuration = 5.2;
  }

  function exportRecords() {
    // 这里可以实现导出功能
    createMessage.success('导出功能待实现');
  }
</script>

<style scoped>
.ant-statistic-group {
  background: #fafafa;
  border-radius: 6px;
  padding: 16px;
}
</style>
