<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="announcement-layout">
        <div class="announcement-sidebar" v-if="buttonConfig.showOrgTree">
          <AnnouncementOrgTree 
            :title="buttonConfig.labels.orgTree"
            :show-toggle="true"
            :default-expand-all="true"
            @select="handleOrgSelect"
          />
        </div>
        <div class="zhpt-content-wrapper-content">
          <BasicTable @register="registerTable">
            <template #tableTitle>
              <a-button v-if="buttonConfig.showPublish" type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd()"> {{ buttonConfig.labels.publish }} </a-button>
              <a-button v-if="buttonConfig.showFloating" type="primary" ghost preIcon="icon-zhpt icon-zhpt-formExample1" @click="handleSetFloating" :disabled="!hasSelected"> {{ buttonConfig.labels.floating }} </a-button>
              <a-button v-if="buttonConfig.showTrackFeedback" type="primary" ghost preIcon="icon-zhpt icon-zhpt-chat" @click="handleTrackFeedback" :disabled="!hasSelected"> {{ buttonConfig.labels.trackFeedback }} </a-button>
            </template>
            <template #bodyCell="{ column, record }">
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
    <FloatingModal @register="registerFloating" @success="reload" />
    <TrackFeedbackModal 
      @register="registerTrackFeedback" 
      bizTitleLabel="公告标题"
      :showUnfeedback="true"
      :getFeedbackListApi="getBulletinFeedbackListApi"
      :getUnfeedbackListApi="getUnfeedbackUsersApi"
      :remindSingleApi="remindSingleUserApi"
      :batchRemindApi="batchRemindUsersApi" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import type { FormSchema } from '/@/components/Form';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useModal } from '/@/components/Modal';
  import { usePopup } from '/@/components/Popup';
  import { useRoute } from 'vue-router';
  import { 
    getAnnouncementListApi,
    deleteAnnouncementApi,
    getBulletinConfigByCodeApi,
    type BulletinConfig
  } from '../../../api/pub/announcement/announcement';
  import { getSelectedList } from '/@/api/permission/user';
  import { useBaseStore } from '/@/store/modules/base';
  import Form from './Form.vue';
  import ViewRecord from './ViewRecord.vue';
  import Preview from './Preview.vue';
  import TopManage from './TopManage.vue';
  import FloatingModal from './FloatingModal.vue';
  import AnnouncementOrgTree from '/@/components/Zhpt/Organize/src/AnnouncementOrgTree.vue';
  import { TrackFeedbackModal } from '/@/components/CommonModal';
  import { 
    getBulletinFeedbackListApi,
    getUnfeedbackUsersApi,
    remindSingleUserApi,
    batchRemindUsersApi,
  } from '../../../api/pub/announcement/announcement';

  defineOptions({ name: 'system-announcement' });
  
  // 声明组件可能发出的事件
  defineEmits(['register', 'reload', 'success']);

  const { t } = useI18n();
  const { createMessage } = useMessage();
  const route = useRoute();
  const baseStore = useBaseStore();

  // 获取URL参数anID和modCode
  const anID = computed(() => route.query.anID as string || '0');
  const modCode = computed(() => route.query.modCode as string || '');
  
  // 公告配置
  const bulletinConfig = ref<BulletinConfig | null>(null);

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
            fieldNames: { label: 'fullName', value: 'enCode' }
          } 
        },
        { 
          field: 'isTop', 
          componentProps: { 
            options: isRequiredList,
            fieldNames: { label: 'fullName', value: 'enCode' }
          } 
        },
        { 
          field: 'needFeedback', 
          componentProps: { 
            options: isRequiredList,
            fieldNames: { label: 'fullName', value: 'enCode' }
          } 
        },
        { 
          field: 'flowStatus', 
          componentProps: { 
            options: noticeStatusList,
            fieldNames: { label: 'fullName', value: 'enCode' }
          } 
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
  });

  const [registerForm, { openPopup: openFormPopup }] = usePopup();
  const [registerViewRecord, { openModal: openViewRecordModal }] = useModal();
  const [registerPreview, { openModal: openPreviewModal }] = useModal();
  const [registerTopManage, { openModal: openTopManageModal }] = useModal();
  const [registerFloating, { openModal: openFloatingModal }] = useModal();
  const [registerTrackFeedback, { openModal: openTrackFeedbackModal }] = useModal();

  // 选中的行
  const selectedRowKeys = ref<string[]>([]);
  const hasSelected = computed(() => selectedRowKeys.value.length > 0);
  const selectedRowKey = computed(() => selectedRowKeys.value.length > 0 ? selectedRowKeys.value[0] : '');

  // 选中的部门ID
  const selectedDeptId = ref<string>('');

  // 动态计算表格列配置
  const columns = computed((): BasicColumn[] => {
    const baseColumns: BasicColumn[] = [
      { 
        title: '公告类型', 
        dataIndex: 'bulletinTypeName', // 根据接口文档使用bulletinTypeName
        width: 120, 
        align: 'center' 
      },
      { 
        title: '标题', 
        dataIndex: 'subject', // 根据接口文档使用subject
        ellipsis: true 
      },
      { 
        title: '发布处室', 
        dataIndex: 'draftDept', // 根据接口文档使用draftDept
        width: 120 
      },
      { 
        title: '发布人', 
        dataIndex: 'draftUser', // 根据接口文档使用draftUser
        width: 100,
        customRender: ({ record }) => {
          // 优先显示通过API获取的用户名称，否则显示原始字段
          return record.draftUserName || record.draftUser || '-';
        }
      },
      { 
        title: '发起时间', 
        dataIndex: 'draftTime', // 根据接口文档使用creatorTime
        width: 150, 
        format: 'date|YYYY-MM-DD HH:mm:ss' 
      },
      { 
        title: '是否置顶', 
        dataIndex: 'isTop', 
        width: 100, 
        align: 'center',
        customRender: ({ text }) => text === 1 ? '是' : '否' // 数字转换为文字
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
        }
      });
    }

    if (buttonConfig.value.showStatusFilter) {
      baseColumns.push({ 
        title: '公告状态', 
        dataIndex: 'flowStatusName', // 根据接口文档使用flowStatusName
        width: 100, 
        align: 'center' 
      });
    }

    // 根据配置显示浏览记录列
    if (buttonConfig.value.showViewRecord) {
      baseColumns.push({ 
        title: '浏览记录', 
        dataIndex: 'scanTotal', // 根据接口文档使用scanTotal
        width: 120, 
        align: 'center',
        customRender: ({ text }) => `${text || 0} 次`
      });
    }

    return baseColumns;
  });

  const [registerTable, { reload, getSelectRows, setSelectedRowKeys, getDataSource, getForm }] = useTable({
    api: getAnnouncementListApi,
    columns,
    useSearchForm: true,
    beforeFetch: (params) => {
      // 处理日期范围参数
      if (params.draftTime && Array.isArray(params.draftTime) && params.draftTime.length === 2) {
        // 将时间戳转换为 yyyy-MM-DD 格式
        const formatDate = (timestamp) => {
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
      afterFetch: async (data) => {
        // 收集所有需要查询的用户ID，参考UserSelect.vue的实现
        // 处理draftUser字段，去掉--user后缀
        const userIds = data.filter(item => item.draftUser).map(item => {
          const draftUser = item.draftUser;
          // 如果包含--user后缀，则去掉后缀，否则直接使用原值
          return draftUser.includes('--user') ? draftUser.replace('--user', '') : draftUser;
        });
        const uniqueUserIds = [...new Set(userIds)]; // 去重
        console.log(uniqueUserIds,'uniqueUserIds');
        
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
                const realUserId = item.draftUser.includes('--user') 
                  ? item.draftUser.replace('--user', '') 
                  : item.draftUser;
                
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
          showPublish: true,        // 发布公告
          showFloating: true,       // 设为漂浮公告
          showTrackFeedback: true,  // 跟踪反馈
          showOrgTree: false,       // 隐藏组织结构树
          
          // 搜索表单字段显示控制
          showNeedFeedbackFilter: true,  // 是否需要反馈筛选
          showStatusFilter: true,        // 公告状态筛选
          showViewRecord: true,          // 浏览记录列
          showRowSelection: true,        // 表格行选择功能
          
          // 表格行内按钮显示控制
          showToggleTop: true,      // 置顶/取消置顶
          showPreview: true,        // 预览
          showEdit: true,           // 编辑
          showDelete: true,         // 删除
          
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
          }
        };
      
      case '1':
        // anID=1: 仅显示预览按钮，文字为"浏览"，隐藏左侧组织架构树
        return {
          // 顶部工具栏按钮显示控制
          showPublish: false,       // 隐藏发布公告
          showFloating: false,      // 隐藏设为漂浮公告
          showTrackFeedback: false, // 隐藏跟踪反馈
          showOrgTree: false,       // 隐藏组织结构树
          
          // 搜索表单字段显示控制
          showNeedFeedbackFilter: false, // 隐藏是否需要反馈筛选
          showStatusFilter: false,       // 隐藏公告状态筛选
          showViewRecord: false,         // 隐藏浏览记录列
          showRowSelection: false,       // 隐藏表格行选择功能
          
          // 表格行内按钮显示控制
          showToggleTop: false,     // 隐藏置顶/取消置顶
          showPreview: true,        // 仅显示预览
          showEdit: false,          // 隐藏编辑
          showDelete: false,        // 隐藏删除
          
          // 按钮显示文字配置
          labels: {
            // 顶部工具栏按钮文字
            publish: '发布公告',
            floating: '设为漂浮公告',
            trackFeedback: '跟踪反馈',
            orgTree: '组织结构',
            
            // 表格行内按钮文字
            toggleTop: '置顶',
            preview: '浏览',          // 预览文字改为"浏览"
            edit: t('common.editText'),
            delete: t('common.delText'),
          }
        };
      
      case '2':
        // anID=2: 仅显示预览按钮，隐藏左侧组织架构树
        return {
          // 顶部工具栏按钮显示控制
          showPublish: false,       // 隐藏发布公告
          showFloating: false,      // 隐藏设为漂浮公告
          showTrackFeedback: false, // 隐藏跟踪反馈
          showOrgTree: true,        // 显示组织结构树
          
          // 搜索表单字段显示控制
          showNeedFeedbackFilter: false, // 隐藏是否需要反馈筛选
          showStatusFilter: false,       // 隐藏公告状态筛选
          showViewRecord: false,         // 隐藏浏览记录列
          showRowSelection: false,       // 隐藏表格行选择功能
          
          // 表格行内按钮显示控制
          showToggleTop: false,     // 隐藏置顶/取消置顶
          showPreview: true,        // 仅显示预览
          showEdit: false,          // 隐藏编辑
          showDelete: false,        // 隐藏删除
          
          // 按钮显示文字配置
          labels: {
            // 顶部工具栏按钮文字
            publish: '发布公告',
            floating: '设为漂浮公告',
            trackFeedback: '跟踪反馈',
            orgTree: '组织结构',
            
            // 表格行内按钮文字
            toggleTop: '置顶',
            preview: '预览',          // 保持"预览"文字
            edit: t('common.editText'),
            delete: t('common.delText'),
          }
        };
      
      default:
        // 默认情况：显示全部功能
        return {
    // 顶部工具栏按钮显示控制
    showPublish: true,        // 发布公告
    showFloating: true,       // 设为漂浮公告
    showTrackFeedback: true,  // 跟踪反馈
          showOrgTree: true,        // 显示组织结构树
          
          // 搜索表单字段显示控制
          showNeedFeedbackFilter: true,  // 是否需要反馈筛选
          showStatusFilter: true,        // 公告状态筛选
          showViewRecord: true,          // 浏览记录列
          showRowSelection: true,        // 表格行选择功能
    
    // 表格行内按钮显示控制
    showToggleTop: true,      // 置顶/取消置顶
    showPreview: true,        // 预览
    showEdit: true,           // 编辑
    showDelete: true,         // 删除
    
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
          }
        };
    }
  });

  function getTableActions(record): ActionItem[] {
    const actions: ActionItem[] = [];
    
    // 根据配置添加行内按钮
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
    openFormPopup(true, { 
      id: '', 
      bulletinConfig: bulletinConfig.value 
    });
  }

  function handleEdit(id: string) {
    openFormPopup(true, { 
      id, 
      bulletinConfig: bulletinConfig.value 
    });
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
      isTop: record.isTop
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
      tableData: tableData.map(item => ({ id: item.id, subject: item.subject }))
    });
    
    openPreviewModal(true, { 
      id,
      listData: tableData,
      currentIndex: currentIndex >= 0 ? currentIndex : 0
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
</style>