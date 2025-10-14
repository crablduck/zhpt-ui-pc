<template>
  <BasicModal 
    v-bind="$attrs" 
    @register="registerModal" 
    title="浏览记录" 
    :width="1000"
    :height="600"
    @ok="handleOk"
  >
    <!-- 公告标题 -->
    <div class="announcement-title-bar">{{ announcementTitle }}</div>
    
    <!-- 面包屑导航 -->
    <div v-if="isDrillDown" class="breadcrumb-bar">
      <a-button type="link" @click="handleBack" class="back-btn">
        <Icon icon="icon-zhpt:icon-zhpt-arrow-left" />
        返回用户列表
      </a-button>
      <a-divider type="vertical" />
      <span class="current-user">{{ currentUser }}的查看详情（共{{ currentUserViewCount }}次）</span>
    </div>
    
    <!-- 用户汇总表格 -->
    <BasicTable v-show="!isDrillDown" @register="registerTable">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'viewCount'">
          <a-button type="link" @click="handleViewDetails(record)" class="view-count-link">
            {{ record.viewCount }}
          </a-button>
        </template>
      </template>
    </BasicTable>

    <!-- 用户详细记录表格 -->
    <BasicTable v-show="isDrillDown" @register="registerDetailTable" />
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { BasicTable, useTable, BasicColumn } from '/@/components/Table';
  import { getViewRecordsApi } from '/@/api/system/announcement';

  defineEmits(['register']);

  const announcementId = ref('');
  const announcementTitle = ref('');
  const isDrillDown = ref(false);
  const currentUser = ref('');
  const currentUserViewCount = ref(0);
  const currentUserDetails = ref<any[]>([]);

  // 用户汇总列表列定义
  const columns: BasicColumn[] = [
    { title: '查看人', dataIndex: 'userName', width: 150 },
    { title: '查看时间', dataIndex: 'lastViewTime', width: 200 },
    { title: '总共查看次数', dataIndex: 'viewCount', key: 'viewCount', width: 150 },
  ];

  // 详细记录列定义
  const detailColumns: BasicColumn[] = [
    { title: '序号', dataIndex: 'index', width: 70, customRender: ({ index }) => index + 1 },
    { title: '查看时间', dataIndex: 'viewTime', width: 200 },
    { title: '浏览时长', dataIndex: 'viewDuration', width: 120 },
    { title: 'IP地址', dataIndex: 'ipAddress', width: 150 },
    { title: '浏览器', dataIndex: 'browser', width: 150 },
    { title: '操作系统', dataIndex: 'os', width: 150 },
  ];

  // 用户汇总表格
  const [registerTable, { reload: reloadTable }] = useTable({
    api: getUserSummaryData,
    columns,
    showIndexColumn: false,
    pagination: false,
    bordered: true,
    showTableSetting: false,
    canResize: false,
    scroll: { y: 400 },
  });

  // 用户详细记录表格
  const [registerDetailTable] = useTable({
    dataSource: currentUserDetails,
    columns: detailColumns,
    showIndexColumn: false,
    pagination: false,
    bordered: true,
    showTableSetting: false,
    canResize: false,
    scroll: { y: 400 },
  });

  const [registerModal, { closeModal }] = useModalInner(init);

  async function init(data) {
    announcementId.value = data.id;
    announcementTitle.value = data.title || '公告标题';
    isDrillDown.value = false;
    await reloadTable();
  }

  // 获取用户汇总数据
  async function getUserSummaryData() {
    const res = await getViewRecordsApi(announcementId.value);
    
    // 处理API响应
    if (res && res.data) {
      return res.data;
    }
    
    // 提供默认的空数据结构
    return {
      list: [],
      total: 0
    };
  }

  // 查看用户详细记录（下钻）
  function handleViewDetails(record: any) {
    currentUser.value = record.userName;
    currentUserViewCount.value = record.viewCount || 0;
    currentUserDetails.value = record.details || [];
    isDrillDown.value = true;
  }

  // 返回用户列表
  function handleBack() {
    isDrillDown.value = false;
    currentUserDetails.value = [];
  }

  function handleOk() {
    closeModal();
  }
</script>

<style lang="less" scoped>
  .announcement-title-bar {
    padding: 10px 12px;
    margin-bottom: 12px;
    background-color: #f5f5f5;
    border-left: 3px solid #1890ff;
    font-size: 14px;
    color: #333;
  }

  .breadcrumb-bar {
    display: flex;
    align-items: center;
    padding: 8px 12px;
    margin-bottom: 12px;
    background-color: #fafafa;
    border-radius: 4px;

    .back-btn {
      padding: 0;
      color: #1890ff;
      font-size: 14px;
      
      :deep(.anticon) {
        margin-right: 4px;
      }
    }

    .current-user {
      color: #333;
      font-size: 14px;
      font-weight: 500;
    }
  }

  .view-count-link {
    padding: 0;
    color: #1890ff;
    font-weight: 500;
  }
</style>
