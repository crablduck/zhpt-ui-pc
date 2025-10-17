<template>
  <BasicModal 
    v-bind="$attrs" 
    @register="registerModal" 
    title="浏览记录" 
    :width="1000"
    :height="600"
    :showOkBtn="false"
    :showCancelBtn="false"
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
    
    <!-- 底部按钮 -->
    <div class="footer-btns">
      <a-button @click="handleClose">
        关闭
      </a-button>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { Icon } from '/@/components/Icon';
  import { BasicTable, useTable, BasicColumn } from '/@/components/Table';
  import { getViewRecordsApi, getViewRecordDetailApi } from '/@/api/system/announcement';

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
    { 
      title: '最后查看时间', 
      dataIndex: 'viewTime', 
      width: 200,
      customRender: ({ record }) => {
        // 处理时间戳格式（毫秒）
        if (record.viewTime) {
          // 如果是数字（时间戳），直接使用
          if (typeof record.viewTime === 'number') {
            return new Date(record.viewTime).toLocaleString('zh-CN');
          }
          // 如果是字符串（ISO格式），也转换
          return new Date(record.viewTime).toLocaleString('zh-CN');
        }
        return '-';
      }
    },
    { title: '总共查看次数', dataIndex: 'viewCount', key: 'viewCount', width: 150 },
  ];

  // 详细记录列定义
  const detailColumns: BasicColumn[] = [
    { title: '序号', dataIndex: 'index', width: 70, customRender: ({ index }) => index + 1 },
    { 
      title: '查看时间', 
      dataIndex: 'viewTime', 
      width: 200,
      customRender: ({ record }) => {
        // 处理时间戳格式（毫秒）
        if (record.viewTime) {
          // 如果是数字（时间戳），直接使用
          if (typeof record.viewTime === 'number') {
            return new Date(record.viewTime).toLocaleString('zh-CN');
          }
          // 如果是字符串（ISO格式），也转换
          return new Date(record.viewTime).toLocaleString('zh-CN');
        }
        return '-';
      }
    },
    { title: '用户名', dataIndex: 'userName', width: 120 },
    { title: '查看次数', dataIndex: 'viewCount', width: 100 },
  ];

  // 用户汇总表格
  const [registerTable, { reload: reloadTable }] = useTable({
    api: getViewRecordsApi,
    beforeFetch: () => {
      console.log('表格beforeFetch，公告ID:', announcementId.value);
      // 返回公告ID作为API参数
      return announcementId.value;
    },
    afterFetch: (data) => {
      console.log('表格afterFetch，原始数据:', data);
      
      // 如果data是数组，直接返回
      if (Array.isArray(data)) {
        console.log('数据是数组，直接返回:', data);
        return data;
      }
      
      // 如果data有data字段且是数组，返回data.data
      if (data && data.data && Array.isArray(data.data)) {
        console.log('返回data.data:', data.data);
        return data.data;
      }
      
      console.warn('数据格式不正确:', data);
      return [];
    },
    columns,
    showIndexColumn: false,
    rowKey: 'userId', // 使用userId作为行键
    pagination: false, // 暂时禁用分页，直接显示所有数据
    bordered: true,
    showTableSetting: false,
    canResize: false,
    scroll: { y: 400 },
    immediate: false, // 不立即加载数据，等待手动触发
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
    console.log('ViewRecord初始化，接收到的数据:', data);
    announcementId.value = data.id;
    announcementTitle.value = data.title || '公告标题';
    isDrillDown.value = false;
    console.log('开始加载浏览记录，公告ID:', announcementId.value);
    
    // 延迟一点时间再刷新数据，确保组件已经渲染完成
    setTimeout(() => {
      console.log('弹窗打开，开始加载浏览记录数据');
      reloadTable();
    }, 100);
  }


  // 查看用户详细记录（下钻）
  async function handleViewDetails(record: any) {
    currentUser.value = record.userName;
    currentUserViewCount.value = record.viewCount || 0;
    isDrillDown.value = true;
    
    try {
      // 获取该用户的详细浏览记录
      const res = await getViewRecordDetailApi(announcementId.value, {
        userId: record.userId,
        pageSize: 100, // 获取所有记录
        currentPage: 1,
        sort: 'DESC',
        sidx: 'viewTime',
      });
      
      if (res && res.data && res.data.list) {
        currentUserDetails.value = res.data.list;
      } else {
        currentUserDetails.value = [];
      }
    } catch (error) {
      console.error('获取用户详细记录失败:', error);
      currentUserDetails.value = [];
    }
  }

  // 返回用户列表
  function handleBack() {
    isDrillDown.value = false;
    currentUserDetails.value = [];
  }

  function handleClose() {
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

  .footer-btns {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 30px;
    padding-top: 20px;
    border-top: 1px solid #e8e8e8;

    :deep(.anticon) {
      margin-right: 5px;
    }
  }
</style>
