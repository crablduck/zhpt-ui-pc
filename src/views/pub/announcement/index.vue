<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="announcement-layout">
        <div class="announcement-sidebar" v-if="buttonConfig.showOrgTree">
          <AnnouncementOrgTree :title="buttonConfig.labels.orgTree" :show-toggle="true" :default-expand-all="true" @select="handleOrgSelect" />
        </div>
        <div class="zhpt-content-wrapper-content">
          <BasicTable @register="registerTable">
            <template #tableTitle>
              <div class="table-header-wrapper" v-if="enableFlow">
                <!-- 流程模式：操作按钮 -->
                <div class="action-buttons">
                  <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd()">
                    {{ activeTab === 'published' ? buttonConfig.labels.publish : '发起流程' }}
                  </a-button>
                  <!-- 置顶排序按钮 -->
                  <a-button
                    v-if="activeTab === 'published' && buttonConfig.showTopSort"
                    type="primary"
                    ghost
                    @click="handleTopSort"
                    style="margin-left: 12px">
                    置顶排序
                  </a-button>
                  <a-button
                    v-if="activeTab === 'published' && buttonConfig.showFloating"
                    type="primary"
                    ghost
                    preIcon="icon-zhpt icon-zhpt-formExample1"
                    @click="handleSetFloating"
                    :disabled="!hasSelected">
                    {{ buttonConfig.labels.floating }}
                  </a-button>
                  <a-button
                    v-if="activeTab === 'published' && buttonConfig.showTrackFeedback && showTrackFeedbackBtn"
                    type="primary"
                    ghost
                    preIcon="icon-zhpt icon-zhpt-chat"
                    @click="handleTrackFeedback"
                    :disabled="!hasSelected">
                    {{ buttonConfig.labels.trackFeedback }}
                  </a-button>
                </div>

                <!-- Tab栏导航 -->
                <div class="tab-navigation">
                  <a-tabs v-model:activeKey="activeTab" @change="handleTabChange" class="announcement-tabs" size="small">
                    <a-tab-pane key="published" tab="公告管理" />
                    <a-tab-pane key="pending" tab="待办列表" />
                    <a-tab-pane key="completed" tab="已办列表" />
                    <a-tab-pane key="myDrafts" tab="我的发起" />
                  </a-tabs>
                </div>
              </div>

              <!-- 非流程模式：原有按钮布局 -->
              <div v-else>
                <a-button v-if="buttonConfig.showPublish" type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd()">
                  {{ buttonConfig.labels.publish }}
                </a-button>
                <a-button
                  v-if="buttonConfig.showTopSort"
                  type="primary"
                  ghost
                  @click="handleTopSort">
                  置顶排序
                </a-button>
                <a-button
                  v-if="buttonConfig.showFloating"
                  type="primary"
                  ghost
                  preIcon="icon-zhpt icon-zhpt-formExample1"
                  @click="handleSetFloating"
                  :disabled="!hasSelected">
                  {{ buttonConfig.labels.floating }}
                </a-button>
                <a-button
                  v-if="buttonConfig.showTrackFeedback && showTrackFeedbackBtn"
                  type="primary"
                  ghost
                  preIcon="icon-zhpt icon-zhpt-chat"
                  @click="handleTrackFeedback"
                  :disabled="!hasSelected">
                  {{ buttonConfig.labels.trackFeedback }}
                </a-button>
              </div>
            </template>
            <template #bodyCell="{ column, record }">
              <template v-if="column.dataIndex === 'subject'">
                <a style="color: #1890ff; cursor: pointer;" @click="handlePreview(record.id)">{{ record.subject || '-' }}</a>
              </template>
              <template v-if="column.key === 'needFeedback' && buttonConfig.showNeedFeedbackFilter">
                <a-tag :color="record.needFeedback ? 'warning' : 'default'">
                  {{ record.needFeedback ? '是' : '否' }}
                </a-tag>
              </template>
              <template v-if="column.key === 'flowStatusName' && buttonConfig.showStatusFilter">
                <a-tag :color="record.flowStatus === 4 ? 'success' : record.flowStatus === 0 ? 'warning' : 'processing'">
                  {{ record.flowStatusName }}
                </a-tag>
              </template>
              <template v-if="column.key === 'scanTotal' && buttonConfig.showViewRecord">
                <a-button type="link" @click="handleViewRecord(record)"> 浏览记录 ({{ record.scanTotal || 0 }}) </a-button>
              </template>
              <template v-if="column.key === 'status' && activeTab === 'myDrafts'">
                <a-tag color="processing" v-if="record.status == 1">等待审核</a-tag>
                <a-tag color="success" v-else-if="record.status == 2">审核通过</a-tag>
                <a-tag color="error" v-else-if="record.status == 3">审核退回</a-tag>
                <a-tag v-else-if="record.status == 4 || record.status == 7">流程撤回</a-tag>
                <a-tag v-else-if="record.status == 5">审核终止</a-tag>
                <a-tag color="error" v-else-if="record.status == 6">已被挂起</a-tag>
                <a-tag color="warning" v-else>等待提交</a-tag>
              </template>
              <template v-if="column.key === 'completion' && activeTab === 'myDrafts'">
                <p v-if="record.status == 5 || record.completion == 0">----</p>
                <p v-else-if="record.completion == 100">已完成</p>
                <a-progress :percent="record.completion" size="small" v-else></a-progress>
              </template>
              <template v-if="column.key === 'action'">
                <TableAction :actions="getTableActions(record)" />
              </template>
            </template>
          </BasicTable>
        </div>
      </div>
    </div>
    <Form @register="registerForm" @reload="reload" />
    <ViewRecord @register="registerViewRecord" />
    <Preview @register="registerPreview" @prev="handlePreviewPrev" @next="handlePreviewNext" />
    <TopManage @register="registerTopManage" @success="reload" />
    <TopSortModal @register="registerTopSort" @success="reload" />
    <FloatingModal @register="registerFloating" @success="reload" />
    <TrackFeedbackModal
      @register="registerTrackFeedback"
      bizTitleLabel="公告标题"
      :showUnfeedback="true"
      :getFeedbackListApi="getBulletinFeedbackListApi"
      :getUnfeedbackListApi="getUnfeedbackUsersApi"
      :remindSingleApi="remindSingleUserApi"
      :batchRemindApi="batchRemindUsersApi" />
    <FlowParser @register="registerFlowParser" @reload="reload" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted, nextTick, watch } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import type { FormSchema } from '/@/components/Form';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useModal } from '/@/components/Modal';
  import { usePopup } from '/@/components/Popup';
  import { useRoute } from 'vue-router';
  import { getAnnouncementListApi, deleteAnnouncementApi, getBulletinConfigByCodeApi, type BulletinConfig } from '../../../api/pub/announcement/announcement';
  import { getSelectedList } from '/@/api/permission/user';
  import { useBaseStore } from '/@/store/modules/base';
  import { useDefineSetting } from '/@/hooks/setting/useDefineSetting';
  import { getFlowBeforeList } from '/@/api/workFlow/flowBefore';
  import { getFlowLaunchList, delFlowLaunch } from '/@/api/workFlow/flowLaunch';
  import Form from './Form.vue';
  import ViewRecord from './ViewRecord.vue';
  import Preview from './Preview.vue';
  import TopManage from './TopManage.vue';
  import FloatingModal from './FloatingModal.vue';
  import AnnouncementOrgTree from '/@/components/Zhpt/Organize/src/AnnouncementOrgTree.vue';
  import { TrackFeedbackModal, TopSortModal } from '/@/components/CommonModal';
  import FlowParser from '/@/views/workFlow/components/FlowParser.vue';
  import { getBulletinFeedbackListApi, getUnfeedbackUsersApi, remindSingleUserApi, batchRemindUsersApi } from '../../../api/pub/announcement/announcement';

  defineOptions({ name: 'system-announcement' });

  // 声明组件可能发出的事件
  defineEmits(['register', 'reload', 'success']);

  const { t } = useI18n();
  const { createMessage } = useMessage();
  const route = useRoute();
  const baseStore = useBaseStore();
  const { flowStatusList, getUrgentText } = useDefineSetting();

  // 获取URL参数anID和modCode
  const anID = computed(() => (route.query.anID as string) || '0');
  const modCode = computed(() => (route.query.modCode as string) || '');

  // 公告流程模板ID（后备默认值，优先使用配置中的flowTemplateId）
  const ANNOUNCEMENT_FLOW_ID = ref('755043243745366853');

  // 公告配置
  const bulletinConfig = ref<BulletinConfig | null>(null);

  // 流程模式相关状态
  const activeTab = ref<string>('published');
  const enableFlow = computed(() => bulletinConfig.value?.enableFlow === 1);
  const flowTemplateId = computed(() => ANNOUNCEMENT_FLOW_ID.value); //bulletinConfig.value?.flowTemplateId ||

  // 加载字典数据
  async function getDictionaryData() {
    try {
      const [noticeStatusList, isRequiredList, noticeTypeList] = await Promise.all([
        baseStore.getDictionaryData('NoticeStatus') as Promise<any[]>,
        baseStore.getDictionaryData('IsRequired') as Promise<any[]>,
        baseStore.getDictionaryData('NoticeType') as Promise<any[]>,
      ]);

      console.log('[字典数据] 原始数据:', { noticeStatusList, isRequiredList, noticeTypeList });

      // 直接使用原始字典数据，通过fieldNames映射
      getForm().updateSchema([
        {
          field: 'bulletinType',
          componentProps: {
            options: noticeTypeList,
            fieldNames: { label: 'fullName', value: 'enCode' },
          },
        },
        {
          field: 'isTop',
          componentProps: {
            options: isRequiredList,
            fieldNames: { label: 'fullName', value: 'enCode' },
          },
        },
        {
          field: 'needFeedback',
          componentProps: {
            options: isRequiredList,
            fieldNames: { label: 'fullName', value: 'enCode' },
          },
        },
        {
          field: 'flowStatus',
          componentProps: {
            options: noticeStatusList,
            fieldNames: { label: 'fullName', value: 'enCode' },
          },
        },
      ]);

      console.log('[字典数据] Schema已更新');
    } catch (error) {
      console.error('[字典数据] 更新失败，将在500ms后重试:', error);
      // 如果失败，延迟后重试一次
      setTimeout(async () => {
        try {
          const [noticeStatusList, isRequiredList, noticeTypeList] = await Promise.all([
            baseStore.getDictionaryData('NoticeStatus') as Promise<any[]>,
            baseStore.getDictionaryData('IsRequired') as Promise<any[]>,
            baseStore.getDictionaryData('NoticeType') as Promise<any[]>,
          ]);

          getForm().updateSchema([
            { field: 'bulletinType', componentProps: { options: noticeTypeList, fieldNames: { label: 'fullName', value: 'enCode' } } },
            { field: 'isTop', componentProps: { options: isRequiredList, fieldNames: { label: 'fullName', value: 'enCode' } } },
            { field: 'needFeedback', componentProps: { options: isRequiredList, fieldNames: { label: 'fullName', value: 'enCode' } } },
            { field: 'flowStatus', componentProps: { options: noticeStatusList, fieldNames: { label: 'fullName', value: 'enCode' } } },
          ]);
          console.log('[字典数据] 重试成功');
        } catch (retryError) {
          console.error('[字典数据] 重试也失败:', retryError);
        }
      }, 500);
    }
  }

  // 加载公告配置
  async function loadBulletinConfig() {
    if (modCode.value) {
      try {
        const res = await getBulletinConfigByCodeApi(modCode.value);
        if (res && res.data) {
          bulletinConfig.value = res.data;
          console.log('[公告配置] 已加载:', bulletinConfig.value);
        }
      } catch (error) {
        console.error('[公告配置] 加载失败:', error);
      }
    }
  }

  onMounted(() => {
    // 加载公告配置
    loadBulletinConfig();

    // 延迟执行，等待表单渲染完成
    setTimeout(() => {
      getDictionaryData();
    }, 2000);

    // 检查是否有 previewId 查询参数，如果有则自动预览
    const previewId = route.query.previewId as string;
    if (previewId) {
      // 等待表格数据加载完成后再预览
      setTimeout(() => {
        handlePreview(previewId);
      }, 1000);
    }
  });

  const [registerForm, { openPopup: openFormPopup }] = usePopup();
  const [registerViewRecord, { openModal: openViewRecordModal }] = useModal();
  const [registerPreview, { openModal: openPreviewModal }] = useModal();
  const [registerTopManage, { openModal: openTopManageModal }] = useModal();
  const [registerTopSort, { openModal: openTopSortModal }] = useModal();
  const [registerFloating, { openModal: openFloatingModal }] = useModal();
  const [registerTrackFeedback, { openModal: openTrackFeedbackModal }] = useModal();
  const [registerFlowParser, { openPopup: openFlowParser }] = usePopup();

  // 选中的行
  const selectedRowKeys = ref<string[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);
  const selectedRowKey = computed(() => (selectedRowKeys.value.length > 0 ? selectedRowKeys.value[0] : ''));

  // 选中的部门ID
  const selectedDeptId = ref<string>('');

  // 计算是否显示跟踪反馈按钮（当选中的公告需要反馈时才显示）
  const showTrackFeedbackBtn = computed(() => {
    if (!hasSelected.value) return false;
    const selectedRows = getSelectRows();
    if (selectedRows && selectedRows.length > 0) {
      // needFeedback 为 1 或 true 时显示跟踪反馈按钮
      return selectedRows[0].needFeedback === 1 || selectedRows[0].needFeedback === true;
    }
    return false;
  });

  // 获取流程状态文本
  function getFlowStatusText(value: number) {
    const status = flowStatusList.find(item => item.id === value);
    return status ? status.fullName : '-';
  }

  // 获取任务状态文本
  function getTaskStatusText(value: string | number) {
    const taskStatusMap = {
      0: '待处理',
      1: '处理中',
      2: '已完成',
      3: '已退回',
    };
    return taskStatusMap[value] || value || '-';
  }

  // 动态计算表格列配置
  const columns = computed((): BasicColumn[] => {
    // 如果启用流程，根据当前tab返回不同的列配置
    if (enableFlow.value) {
      switch (activeTab.value) {
        case 'pending':
          // 待办列表的列配置
          return [
            { title: '流程标题', dataIndex: 'fullName', width: 200 },
            { title: '所属流程', dataIndex: 'flowName', width: 150 },
            { title: '发起时间', dataIndex: 'startTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
            { title: '发起人员', dataIndex: 'userName', width: 120 },
            { title: '当前节点名称', dataIndex: 'nodeName', width: 120 },
            {
              title: '当前运行节点',
              dataIndex: 'thisStep',
              width: 150,
              customRender: ({ text, record }) => {
                const hasTimeLimit = record.timeLimit || record.deadline || record.endTime;
                if (hasTimeLimit) {
                  return `${text || '-'} <span style="color: #ff7f00; font-weight: bold;">【限时办结】</span>`;
                }
                return text || '-';
              },
            },
            {
              title: '紧急程度',
              dataIndex: 'flowUrgent',
              width: 100,
              align: 'center',
              customRender: ({ text }) => {
                const urgentText = text || '';
                if (urgentText.includes('特提') || urgentText.includes('特急') || urgentText.includes('加急')) {
                  return `<span style="color: #ff4d4f; font-weight: bold;">${urgentText}</span>`;
                }
                return urgentText;
              },
            },
            { title: '流程状态', dataIndex: 'status', width: 120, align: 'center' },
            { title: '接收时间', dataIndex: 'creatorTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
          ];

        case 'completed':
          // 已办列表的列配置
          return [
            { title: '流程标题', dataIndex: 'fullName', width: 200 },
            { title: '所属流程', dataIndex: 'flowName', width: 150 },
            { title: '发起时间', dataIndex: 'startTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
            { title: '发起人员', dataIndex: 'userName', width: 120 },
            { title: '审批节点', dataIndex: 'thisStep', width: 150 },
            { title: '紧急程度', dataIndex: 'flowUrgent', width: 100, align: 'center' },
            { title: '流程状态', dataIndex: 'status', width: 120, align: 'center' },
            { title: '任务状态', dataIndex: 'taskStatus', width: 120, align: 'center' },
            { title: '办理时间', dataIndex: 'creatorTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
          ];

        case 'myDrafts':
          // 我的发起列表的列配置
          return [
            { title: '流程标题', dataIndex: 'fullName', key: 'fullName', width: 200 },
            { title: '所属流程', dataIndex: 'flowName', key: 'flowName', width: 150 },
            { title: '发起时间', dataIndex: 'startTime', key: 'startTime', width: 150, format: 'date|YYYY-MM-DD HH:mm:ss' },
            { title: '审批节点', dataIndex: 'thisStep', key: 'thisStep', width: 150 },
            { title: '紧急程度', dataIndex: 'flowUrgent', key: 'flowUrgent', width: 100, align: 'center' },
            { title: '流程状态', dataIndex: 'status', key: 'status', width: 120, align: 'center' },
            { title: '流程进度', dataIndex: 'completion', key: 'completion', width: 150 },
          ];
      }
    }

    // 非流程模式或公告管理tab的列配置
    const baseColumns: BasicColumn[] = [
      {
        title: '公告类型',
        dataIndex: 'bulletinTypeName',
        width: 120,
        align: 'center',
      },
      {
        title: '标题',
        dataIndex: 'subject',
        ellipsis: true,
      },
      {
        title: '发布处室',
        dataIndex: 'draftDept',
        width: 120,
      },
      {
        title: '发布人',
        dataIndex: 'draftUser',
        width: 100,
        customRender: ({ record }) => {
          return record.draftUserName || record.draftUser || '-';
        },
      },
      {
        title: '发起时间',
        dataIndex: 'draftTime',
        width: 150,
        format: 'date|YYYY-MM-DD HH:mm:ss',
      },
      {
        title: '是否置顶',
        dataIndex: 'isTop',
        width: 100,
        align: 'center',
        customRender: ({ text }) => (text === 1 ? '是' : '否'),
      },
    ];

    // 根据配置动态添加列
    if (buttonConfig.value.showNeedFeedbackFilter) {
      baseColumns.push({
        title: '是否需要反馈',
        dataIndex: 'needFeedback',
        width: 120,
        align: 'center',
        customRender: ({ text }) => {
          if (text === null || text === undefined) return '-';
          return text ? '是' : '否';
        },
      });
    }

    if (buttonConfig.value.showStatusFilter) {
      baseColumns.push({
        title: '公告状态',
        dataIndex: 'flowStatusName',
        width: 100,
        align: 'center',
      });
    }

    if (buttonConfig.value.showViewRecord) {
      baseColumns.push({
        title: '浏览记录',
        dataIndex: 'scanTotal',
        width: 120,
        align: 'center',
        customRender: ({ text }) => `${text || 0} 次`,
      });
    }

    if (['1', '2'].includes(anID.value)) {
      baseColumns.push({
        title: '是否已读',
        dataIndex: 'isRead',
        width: 100,
        align: 'center',
        customRender: ({ text }) => (text === 1 ? '已读' : '未读'),
      });
    }

    return baseColumns;
  });

  // 根据tab动态选择API
  const getApiByTab = params => {
    if (enableFlow.value) {
      switch (activeTab.value) {
        case 'pending':
          // 待办列表使用 flowBefore API (category: 1)
          return getFlowBeforeList({ ...params, category: 1, templateId: '749894846335947845' });
        case 'completed':
          // 已办列表使用 flowBefore API (category: 2)
          return getFlowBeforeList({ ...params, category: 2, templateId: '749894846335947845' });
        case 'myDrafts':
          // 我的发起使用 flowLaunch API
          return getFlowLaunchList({ ...params, templateId: '749894846335947845' });
      }
    }
    // 公告管理或非流程模式使用原有API
    params.menuType = anID.value;
    return getAnnouncementListApi(params);
  };

  const [registerTable, { reload, getSelectRows, setSelectedRowKeys, getDataSource, getForm }] = useTable({
    api: getApiByTab,
    columns,
    useSearchForm: true,
    beforeFetch: params => {
      // 处理日期范围参数
      if (params.draftTime && Array.isArray(params.draftTime) && params.draftTime.length === 2) {
        // 将时间戳转换为 yyyy-MM-DD 格式
        const formatDate = timestamp => {
          if (!timestamp) return '';
          const date = new Date(timestamp);
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        };

        params.draftTimeStart = formatDate(params.draftTime[0]);
        params.draftTimeEnd = formatDate(params.draftTime[1]);
        delete params.draftTime; // 删除原始字段
      }
      return params;
    },
    afterFetch: async data => {
      // 对待办、已办和我的发起列表进行字典转换
      if (enableFlow.value && (activeTab.value === 'pending' || activeTab.value === 'completed' || activeTab.value === 'myDrafts')) {
        return data.map(record => {
          // 紧急程度转换
          if (record.flowUrgent !== undefined) {
            record.flowUrgent = getUrgentText(record.flowUrgent);
          }
          // 流程状态转换（仅对待办和已办列表）
          // 我的发起列表的 status 保留原始数值，用于模板中的判断逻辑
          if (activeTab.value !== 'myDrafts' && record.status !== undefined) {
            record.status = getFlowStatusText(record.status);
          }
          // 任务状态转换（仅已办列表）
          if (activeTab.value === 'completed' && record.taskStatus !== undefined) {
            record.taskStatus = getTaskStatusText(record.taskStatus);
          }
          return record;
        });
      }

      // 对公告管理列表进行用户名称转换
      // 收集所有需要查询的用户ID，参考UserSelect.vue的实现
      // 处理draftUser字段，去掉--user后缀
      const userIds = data
        .filter(item => item.draftUser)
        .map(item => {
          const draftUser = item.draftUser;
          // 如果包含--user后缀，则去掉后缀，否则直接使用原值
          return draftUser.includes('--user') ? draftUser.replace('--user', '') : draftUser;
        });
      const uniqueUserIds = [...new Set(userIds)]; // 去重
      console.log(uniqueUserIds, 'uniqueUserIds');

      if (uniqueUserIds.length > 0) {
        try {
          // 使用与UserSelect.vue相同的API调用方式
          const userRes = await getSelectedList(uniqueUserIds);

          // 构建用户ID到用户名的映射，参考UserSelect.vue的数据结构处理
          const userMap = new Map();
          if (userRes && userRes.data && userRes.data.list && Array.isArray(userRes.data.list)) {
            userRes.data.list.forEach(user => {
              // 使用fullName字段，与UserSelect.vue保持一致
              userMap.set(user.id, user.fullName);
            });
          }

          // 为每条记录添加用户名称字段
          data.forEach(item => {
            if (item.draftUser) {
              // 提取真实的用户ID（去掉--user后缀）
              const realUserId = item.draftUser.includes('--user') ? item.draftUser.replace('--user', '') : item.draftUser;

              if (userMap.has(realUserId)) {
                item.draftUserName = userMap.get(realUserId);
              }
            }
          });
        } catch (error) {
          console.error('获取用户信息失败:', error);
          // 失败时不影响原有数据显示
        }
      }

      return data;
    },
    rowSelection: computed(() => {
      // 根据buttonConfig控制选择功能
      if (buttonConfig.value.showRowSelection) {
        return {
          type: 'checkbox',
          hideSelectAll: true, // 隐藏表头的全选框
          onChange: (keys: string[]) => {
            // 实现单选效果：只保留最后一个选中的项
            if (keys.length > 1) {
              const lastKey = keys[keys.length - 1];
              selectedRowKeys.value = [lastKey];
              // 使用BasicTable的方法来设置选择状态
              setSelectedRowKeys([lastKey]);
            } else {
              selectedRowKeys.value = keys;
              setSelectedRowKeys(keys);
            }
          },
        };
      }
      // 其他情况不显示选择功能
      return undefined;
    }),
    formConfig: computed(() => {
      const baseSchemas: FormSchema[] = [
        // 添加隐藏的部门ID字段，用于组织架构树筛选
        {
          field: 'deptId',
          label: '',
          component: 'Input',
          show: false,
          colProps: { span: 0 },
        },
        {
          field: 'bulletinType',
          label: '公告类型',
          component: 'Select',
          componentProps: {
            placeholder: '请选择',
            allowClear: true,
            options: [],
          },
          colProps: { span: 6 },
        },
        {
          field: 'draftTime',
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
          field: 'subject',
          label: '标题',
          component: 'Input',
          componentProps: {
            placeholder: '请输入标题关键字',
            submitOnPressEnter: true,
          },
          colProps: { span: 6 },
        },
        {
          field: 'draftDept',
          label: '发布处室',
          component: 'Input',
          componentProps: {
            placeholder: '请输入发布处室',
            submitOnPressEnter: true,
          },
          colProps: { span: 6 },
        },
        {
          field: 'draftUser',
          label: '发布人',
          component: 'Input',
          componentProps: {
            placeholder: '请输入发布人',
            submitOnPressEnter: true,
          },
          colProps: { span: 6 },
        },
        {
          field: 'isTop',
          label: '是否置顶',
          component: 'Select',
          componentProps: {
            placeholder: '请选择',
            allowClear: true,
            options: [],
          },
          colProps: { span: 6 },
        },
      ];

      // 根据配置动态添加字段
      if (buttonConfig.value.showNeedFeedbackFilter) {
        baseSchemas.push({
          field: 'needFeedback',
          label: '是否需要反馈',
          component: 'Select',
          componentProps: {
            placeholder: '请选择',
            allowClear: true,
            options: [],
          },
          colProps: { span: 6 },
        });
      }

      if (buttonConfig.value.showStatusFilter) {
        baseSchemas.push({
          field: 'flowStatus',
          label: '公告状态',
          component: 'Select',
          componentProps: {
            placeholder: '请选择',
            allowClear: true,
            options: [],
          },
          colProps: { span: 6 },
        });
      }

      return {
        schemas: baseSchemas,
      };
    }),
    actionColumn: {
      width: 180,
      title: '操作',
      dataIndex: 'action',
    },
    customRow: (record) => {
      return {
        onDblclick: () => {
          // 根据不同tab调用不同的查看方法
          if (enableFlow.value) {
            switch (activeTab.value) {
              case 'pending':
                // 待办列表：执行审批
                handleFlowDetail(record, 1);
                break;
              case 'completed':
                // 已办列表：查看详情
                handleFlowDetail(record, 2);
                break;
              case 'myDrafts':
                // 我的发起：查看详情
                handleMyDraftDetail(record);
                break;
              default:
                // 公告管理：预览
                handlePreview(record.id);
                break;
            }
          } else {
            // 非流程模式：预览
            handlePreview(record.id);
          }
        },
        style: { cursor: 'pointer' },
      };
    },
  });

  // 表格操作按钮
  // 按钮配置对象，用于控制各按钮的显示状态和文字
  const buttonConfig = computed(() => {
    const currentAnID = anID.value;

    // 根据anID参数配置不同的功能显示
    switch (currentAnID) {
      case '0':
        // anID=0: 显示全部功能，隐藏左侧组织架构树
        return {
          // 顶部工具栏按钮显示控制
          showPublish: true, // 发布公告
          showFloating: true, // 设为漂浮公告
          showTrackFeedback: true, // 跟踪反馈
          showTopSort: true, // 置顶排序
          showOrgTree: false, // 隐藏组织结构树

          // 搜索表单字段显示控制
          showNeedFeedbackFilter: true, // 是否需要反馈筛选
          showStatusFilter: true, // 公告状态筛选
          showViewRecord: true, // 浏览记录列
          showRowSelection: true, // 表格行选择功能

          // 表格行内按钮显示控制
          showToggleTop: true, // 置顶/取消置顶
          showPreview: true, // 预览
          showEdit: true, // 编辑
          showDelete: true, // 删除

          // 按钮显示文字配置
          labels: {
            // 顶部工具栏按钮文字
            publish: '发布公告',
            floating: '设为漂浮公告',
            trackFeedback: '跟踪反馈',
            orgTree: '组织结构',

            // 表格行内按钮文字
            toggleTop: '置顶',
            preview: '预览',
            edit: t('common.editText'),
            delete: t('common.delText'),
          },
        };

      case '1':
        // anID=1: 仅显示预览按钮，文字为"浏览"，隐藏左侧组织架构树
        return {
          // 顶部工具栏按钮显示控制
          showPublish: false, // 隐藏发布公告
          showFloating: false, // 隐藏设为漂浮公告
          showTrackFeedback: false, // 隐藏跟踪反馈
          showTopSort: false, // 隐藏置顶排序
          showOrgTree: false, // 隐藏组织结构树

          // 搜索表单字段显示控制
          showNeedFeedbackFilter: false, // 隐藏是否需要反馈筛选
          showStatusFilter: false, // 隐藏公告状态筛选
          showViewRecord: false, // 隐藏浏览记录列
          showRowSelection: false, // 隐藏表格行选择功能

          // 表格行内按钮显示控制
          showToggleTop: false, // 隐藏置顶/取消置顶
          showPreview: true, // 仅显示预览
          showEdit: false, // 隐藏编辑
          showDelete: false, // 隐藏删除

          // 按钮显示文字配置
          labels: {
            // 顶部工具栏按钮文字
            publish: '发布公告',
            floating: '设为漂浮公告',
            trackFeedback: '跟踪反馈',
            orgTree: '组织结构',

            // 表格行内按钮文字
            toggleTop: '置顶',
            preview: '浏览', // 预览文字改为"浏览"
            edit: t('common.editText'),
            delete: t('common.delText'),
          },
        };

      case '2':
        // anID=2: 仅显示预览按钮，隐藏左侧组织架构树
        return {
          // 顶部工具栏按钮显示控制
          showPublish: false, // 隐藏发布公告
          showFloating: false, // 隐藏设为漂浮公告
          showTrackFeedback: false, // 隐藏跟踪反馈
          showTopSort: false, // 隐藏置顶排序
          showOrgTree: true, // 显示组织结构树

          // 搜索表单字段显示控制
          showNeedFeedbackFilter: false, // 隐藏是否需要反馈筛选
          showStatusFilter: false, // 隐藏公告状态筛选
          showViewRecord: false, // 隐藏浏览记录列
          showRowSelection: false, // 隐藏表格行选择功能

          // 表格行内按钮显示控制
          showToggleTop: false, // 隐藏置顶/取消置顶
          showPreview: true, // 仅显示预览
          showEdit: false, // 隐藏编辑
          showDelete: false, // 隐藏删除

          // 按钮显示文字配置
          labels: {
            // 顶部工具栏按钮文字
            publish: '发布公告',
            floating: '设为漂浮公告',
            trackFeedback: '跟踪反馈',
            orgTree: '组织结构',

            // 表格行内按钮文字
            toggleTop: '置顶',
            preview: '预览', // 保持"预览"文字
            edit: t('common.editText'),
            delete: t('common.delText'),
          },
        };

      default:
        // 默认情况：显示全部功能
        return {
          // 顶部工具栏按钮显示控制
          showPublish: true, // 发布公告
          showFloating: true, // 设为漂浮公告
          showTrackFeedback: true, // 跟踪反馈
          showTopSort: true, // 置顶排序
          showOrgTree: true, // 显示组织结构树

          // 搜索表单字段显示控制
          showNeedFeedbackFilter: true, // 是否需要反馈筛选
          showStatusFilter: true, // 公告状态筛选
          showViewRecord: true, // 浏览记录列
          showRowSelection: true, // 表格行选择功能

          // 表格行内按钮显示控制
          showToggleTop: true, // 置顶/取消置顶
          showPreview: true, // 预览
          showEdit: true, // 编辑
          showDelete: true, // 删除

          // 按钮显示文字配置
          labels: {
            // 顶部工具栏按钮文字
            publish: '发布公告',
            floating: '设为漂浮公告',
            trackFeedback: '跟踪反馈',
            orgTree: '组织结构',

            // 表格行内按钮文字
            toggleTop: '置顶',
            preview: '预览',
            edit: t('common.editText'),
            delete: t('common.delText'),
          },
        };
    }
  });

  // Tab切换处理
  function handleTabChange(key: string) {
    activeTab.value = key;
    reload();
  }

  // 流程详情处理函数
  function handleFlowDetail(record, opType: number) {
    openFlowParser(true, {
      taskId: record.id,
      processId: record.processId,
      opType: opType, // 1: 待办, 2: 已办
    });
  }

  // 我的发起-编辑
  function handleMyDraftEdit(record) {
    openFlowParser(true, {
      taskId: record.id,
      processId: record.processId,
      flowId: record.flowId,
      opType: -1, // -1 表示编辑草稿
    });
  }

  // 我的发起-删除
  async function handleMyDraftDelete(id: string) {
    try {
      await delFlowLaunch(id);
      createMessage.success('删除成功');
      reload();
    } catch (error) {
      createMessage.error('删除失败');
    }
  }

  // 我的发起-详情
  function handleMyDraftDetail(record) {
    openFlowParser(true, {
      taskId: record.id,
      processId: record.processId,
      opType: 3, // 3 表示查看详情
    });
  }

  function getTableActions(record): ActionItem[] {
    const actions: ActionItem[] = [];

    // 如果启用流程，根据不同的tab显示不同的操作按钮
    if (enableFlow.value) {
      switch (activeTab.value) {
        case 'pending':
          // 待办列表的操作按钮
          actions.push({
            label: '详情',
            onClick: () => handleFlowDetail(record, 1),
          });
          break;

        case 'completed':
          // 已办列表的操作按钮
          actions.push({
            label: '详情',
            onClick: () => handleFlowDetail(record, 2),
          });
          break;

        case 'myDrafts':
          // 我的发起列表的操作按钮
          if (record.status == 0) {
            // 草稿状态可以编辑和删除
            actions.push(
              {
                label: '编辑',
                onClick: () => handleMyDraftEdit(record),
              },
              {
                label: '删除',
                color: 'error',
                modelConfirm: {
                  onOk: () => handleMyDraftDelete(record.id),
                },
              },
            );
          }
          // 所有状态都可以查看详情
          actions.push({
            label: '详情',
            onClick: () => handleMyDraftDetail(record),
          });
          break;
      }

      // 流程模式下，公告管理tab显示原有按钮
      if (activeTab.value === 'published') {
        if (buttonConfig.value.showToggleTop) {
          actions.push({
            label: buttonConfig.value.labels.toggleTop,
            color: record.isTop ? 'warning' : undefined,
            onClick: handleToggleTop.bind(null, record),
          });
        }

        if (buttonConfig.value.showPreview) {
          actions.push({
            label: buttonConfig.value.labels.preview,
            onClick: handlePreview.bind(null, record.id),
          });
        }

        if (buttonConfig.value.showEdit) {
          actions.push({
            label: buttonConfig.value.labels.edit,
            onClick: handleEdit.bind(null, record.id),
          });
        }

        if (buttonConfig.value.showDelete) {
          actions.push({
            label: buttonConfig.value.labels.delete,
            color: 'error',
            modelConfirm: {
              onOk: handleDelete.bind(null, record.id),
            },
          });
        }
      }

      return actions;
    }

    // 非流程模式，显示原有按钮
    if (buttonConfig.value.showToggleTop) {
      actions.push({
        label: buttonConfig.value.labels.toggleTop,
        color: record.isTop ? 'warning' : undefined,
        onClick: handleToggleTop.bind(null, record),
      });
    }

    if (buttonConfig.value.showPreview) {
      actions.push({
        label: buttonConfig.value.labels.preview,
        onClick: handlePreview.bind(null, record.id),
      });
    }

    if (buttonConfig.value.showEdit) {
      actions.push({
        label: buttonConfig.value.labels.edit,
        onClick: handleEdit.bind(null, record.id),
      });
    }

    if (buttonConfig.value.showDelete) {
      actions.push({
        label: buttonConfig.value.labels.delete,
        color: 'error',
        modelConfirm: {
          onOk: handleDelete.bind(null, record.id),
        },
      });
    }

    return actions;
  }

  // 新增/编辑
  function handleAdd() {
    if (enableFlow.value) {
      // 流程模式：打开 FlowParser
      openFlowParser(true, {
        flowId: flowTemplateId.value,
        opType: -1, // -1 表示新建
      });
    } else {
      // 非流程模式：打开原有 Form
      openFormPopup(true, {
        id: '',
        bulletinConfig: bulletinConfig.value,
      });
    }
  }

  function handleEdit(id: string) {
    if (enableFlow.value && activeTab.value === 'published') {
      // 流程模式下的公告管理，可能需要打开FlowParser编辑
      // 这里需要根据实际情况判断，暂时保持原有逻辑
      openFormPopup(true, {
        id,
        bulletinConfig: bulletinConfig.value,
      });
    } else {
      // 非流程模式：打开原有 Form
      openFormPopup(true, {
        id,
        bulletinConfig: bulletinConfig.value,
      });
    }
  }

  // 删除
  async function handleDelete(id: string) {
    try {
      const res = await deleteAnnouncementApi(id);
      createMessage.success(res.msg);
      reload();
    } catch (error) {
      createMessage.error('删除失败');
    }
  }

  // 置顶/取消置顶
  function handleToggleTop(record) {
    openTopManageModal(true, {
      id: record.id,
      title: record.subject, // 根据接口文档使用subject字段
      isTop: record.isTop,
      topExpireDate: record.topExpireDate,
    });
  }

  // 预览
  function handlePreview(id: string) {
    // 获取当前表格数据
    const tableData = getDataSource();
    const currentIndex = tableData.findIndex(item => item.id === id);

    console.log('预览数据准备:', {
      id,
      tableDataLength: tableData.length,
      currentIndex,
      tableData: tableData.map(item => ({ id: item.id, subject: item.subject })),
    });

    openPreviewModal(true, {
      id,
      listData: tableData,
      currentIndex: currentIndex >= 0 ? currentIndex : 0,
    });
  }

  // 预览上一篇
  function handlePreviewPrev(prevId: string) {
    handlePreview(prevId);
  }

  // 预览下一篇
  function handlePreviewNext(nextId: string) {
    handlePreview(nextId);
  }

  // 设为漂浮公告
  function handleSetFloating() {
    if (!hasSelected.value) {
      createMessage.warning('请先选择要设为漂浮公告的记录');
      return;
    }
    // 获取选中的行数据
    const selectedRows = getSelectRows();
    if (selectedRows && selectedRows.length > 0) {
      // 打开漂浮公告弹窗，并传递真实标题
      openFloatingModal(true, {
        id: selectedRowKey.value,
        title: selectedRows[0].subject || '选中的公告', // 根据接口文档使用subject字段
        floatingDeadline: '', // 初始化有效期为空
      });
    }
  }

  // 跟踪反馈
  function handleTrackFeedback() {
    if (!hasSelected.value) {
      createMessage.warning('请先选择要跟踪反馈的记录');
      return;
    }

    const selectedRows = getSelectRows();
    if (selectedRows && selectedRows.length > 0) {
      openTrackFeedbackModal(true, {
        bizId: selectedRowKey.value,
        bizTitle: selectedRows[0].subject || selectedRows[0].title || '公告',
      });
    }
  }

  // 查看浏览记录
  function handleViewRecord(record) {
    openViewRecordModal(true, { id: record.id, title: record.subject }); // 根据接口文档使用subject字段
  }

  // 置顶排序
  function handleTopSort() {
    openTopSortModal(true, {
      listApi: getAnnouncementListApi,
    });
  }

  // 处理组织选择
  function handleOrgSelect(selectedKeys, node) {
    console.log('选择的组织:', selectedKeys, node);
    // 获取选中的部门ID
    const deptId = selectedKeys.length > 0 ? selectedKeys[0] : '';
    selectedDeptId.value = deptId;
    console.log('选中的部门ID:', deptId);

    // 使用searchInfo包装参数
    reload({ searchInfo: { deptId: deptId } });
  }
</script>

<style lang="less" scoped>
  .zhpt-content-wrapper {
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .zhpt-content-wrapper-center {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .announcement-layout {
    display: flex;
    flex: 1;
    gap: 10px;
    min-height: 0;

    .announcement-sidebar {
      width: 200px;
      flex-shrink: 0;
      overflow-y: auto;
    }

    .zhpt-content-wrapper-content {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
      min-height: 0;
    }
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

  // 确保分页组件底部有足够空间
  :deep(.ant-pagination-options) {
    margin-bottom: 0;
  }

  :deep(.ant-pagination-item) {
    margin-bottom: 0;
  }

  // 为表格底部添加额外的空间
  :deep(.ant-table-pagination) {
    margin-bottom: 20px;
  }

  // Tab布局样式
  .table-header-wrapper {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    width: 100%;
    gap: 16px;
  }

  .action-buttons {
    display: flex;
    gap: 8px;
    flex-shrink: 0;
  }

  .tab-navigation {
    flex: 1;
    display: flex;
    justify-content: flex-end;
  }

  .announcement-tabs {
    :deep(.ant-tabs-nav) {
      margin-bottom: 0;
    }

    :deep(.ant-tabs-tab) {
      padding: 6px 12px;
      font-weight: 500;
      font-size: 13px;
    }

    :deep(.ant-tabs-tab-active) {
      color: #1890ff;
    }

    :deep(.ant-tabs-ink-bar) {
      background-color: #1890ff;
    }
  }
</style>
