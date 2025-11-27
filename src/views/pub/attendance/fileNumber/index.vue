<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <div class="table-header-wrapper">
            <!-- 操作按钮 -->
            <div class="action-buttons">
              <Button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd"> 新建文件字 </Button>
            </div>
          </div>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'keyName'">
            <a @click="handleView(record)" class="file-number-link">{{ record.keyName }}</a>
          </template>
          <template v-if="column.key === 'status'">
            <Tag :color="getStatusColor(record.status)">
              {{ getStatusText(record.status) }}
            </Tag>
          </template>
          <template v-if="column.key === 'userYear'">
            {{ String(record.userYear) === '1' ? '是' : '否' }}
          </template>
          <template v-if="column.key === 'meetingSummary'">
            {{ String(record.meetingSummary) === '1' ? '是' : '否' }}
          </template>
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>

    <!-- 文件字设置编辑弹窗 -->
    <FileNumberForm @register="registerFileNumberForm" @refresh="reload" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed, onMounted } from 'vue';
  import { Tag, Button } from 'ant-design-vue';
  import { BasicTable, useTable, TableAction, ActionItem } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import type { BasicColumn } from '/@/components/Table';
  import { useModal } from '/@/components/Modal';
  import { useMessage } from '/@/hooks/web/useMessage';
  import FileNumberForm from './FileNumberForm.vue';
  import type { FileNumberRecord } from './types';
  import { DOC_CLASS_TYPE_DICT_CODE, ENABLE_OR_DISABLE_DICT_CODE } from './types';
  import { getFileNumberListApi, deleteFileNumberApi, updateFileNumberApi } from '/@/api/pub/document/fileNumber';
  import { useBaseStore } from '/@/store/modules/base';
  import { getSelectedList } from '/@/api/permission/user';
  import { useOrganizeStore } from '/@/store/modules/organize';

  defineOptions({ name: 'FileNumberManagement' });

  const { createMessage } = useMessage();
  const baseStore = useBaseStore();
  const organizeStore = useOrganizeStore();

  // 字典选项
  const docClassTypeOptions = ref<any[]>([]);
  const enableOrDisableOptions = ref<any[]>([]);

  // 表格列配置
  const columns: BasicColumn[] = [
    { title: '应用范围', dataIndex: 'docClassType', width: 120 },
    { title: '文件字名称', dataIndex: 'keyName', key: 'keyName', ellipsis: true, width: 150 },
    { 
      title: '使用部门', 
      dataIndex: 'deptName', 
      width: 200,
      ellipsis: true,
      customRender: ({ record }) => {
        return record.deptName || '-';
      }
    },
    { title: '流水号格式', dataIndex: 'flowFormat', ellipsis: true, width: 200 },
    { title: '流水号起始值', dataIndex: 'flowSeq', width: 120 },
    { title: '流水号位数', dataIndex: 'flowSeqDigit', width: 100 },
    { title: '是否使用年度', dataIndex: 'userYear', width: 120 },
    { title: '是否会议纪要', dataIndex: 'meetingSummary', width: 120 },
    { 
      title: '创建人', 
      dataIndex: 'creatorUserId', 
      width: 120,
      customRender: ({ record }) => {
        // 优先显示通过API获取的用户名称，否则显示原始字段
        return record.creatorUserName || record.creatorUserId || '-';
      }
    },
    { title: '创建时间', dataIndex: 'creatorTime', width: 180, format: 'date|YYYY-MM-DD HH:mm:ss' },
    { 
      title: '最后修改人', 
      dataIndex: 'lastModifyUserId', 
      width: 120,
      customRender: ({ record }) => {
        // 优先显示通过API获取的用户名称，否则显示原始字段
        return record.lastModifyUserName || record.lastModifyUserId || '-';
      }
    },
    { title: '最后修改时间', dataIndex: 'lastModifyTime', width: 180, format: 'date|YYYY-MM-DD HH:mm:ss' },
    { title: '是否有效', dataIndex: 'status', key: 'status', width: 100, align: 'center' },
  ];

  // 搜索表单配置
  const searchFormSchema: FormSchema[] = [
    {
      field: 'keyword',
      label: '关键词',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入关键词搜索',
      },
    },
    {
      field: 'docClassType',
      label: '应用范围',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: computed(() => ({
        placeholder: '请选择应用范围',
        allowClear: true,
        options: docClassTypeOptions.value,
        fieldNames: { label: 'fullName', value: 'enCode' },
      })),
    },
    {
      field: 'keyName',
      label: '文件字名称',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入文件字名称',
      },
    },
    {
      field: 'status',
      label: '是否有效',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: computed(() => ({
        placeholder: '请选择是否有效',
        allowClear: true,
        options: enableOrDisableOptions.value,
        fieldNames: { label: 'fullName', value: 'enCode' },
      })),
    },
    {
      field: '[startTime, endTime]',
      label: '创建时间',
      component: 'DatePicker',
      colProps: { span: 6 },
      componentProps: {
        placeholder: ['开始时间', '结束时间'],
        showTime: true,
        format: 'YYYY-MM-DD HH:mm:ss',
      },
    },
  ];

  // 表格配置
  const [registerTable, { reload }] = useTable({
    api: getFileNumberListApi,
    columns,
    useSearchForm: true,
    formConfig: {
      schemas: searchFormSchema,
      labelWidth: 80,
    },
    showTableSetting: true,
    tableSetting: { fullScreen: true },
    showIndexColumn: false,
    rowKey: 'id',
    afterFetch: async (data) => {
      // 收集所有需要查询的用户ID
      const userIds = data
        .filter(item => item.creatorUserId || item.lastModifyUserId)
        .flatMap(item => [item.creatorUserId, item.lastModifyUserId])
        .filter(Boolean)
        .filter(id => id && typeof id === 'string');
      
      const uniqueUserIds = [...new Set(userIds)];
      console.log('需要查询的用户ID:', uniqueUserIds);
      
      // 获取用户信息
      let userMap = new Map();
      if (uniqueUserIds.length > 0) {
        try {
          const userRes = await getSelectedList(uniqueUserIds);
          if (userRes && userRes.data && userRes.data.list && Array.isArray(userRes.data.list)) {
            userRes.data.list.forEach(user => {
              // 只显示用户名，不显示账号
              const displayName = user.fullName ? user.fullName.split('/')[0] : user.fullName;
              userMap.set(user.id, displayName);
            });
          }
        } catch (error) {
          console.error('获取用户信息失败:', error);
        }
      }

      // 收集所有需要查询的部门ID（支持逗号分隔的多个ID）
      const deptIds = data
        .filter(item => item.deptId)
        .flatMap(item => {
          const ids = typeof item.deptId === 'string' 
            ? item.deptId.split(',').map(id => id.trim()).filter(Boolean)
            : [item.deptId];
          return ids;
        })
        .filter(Boolean);
      
      const uniqueDeptIds = [...new Set(deptIds)];
      console.log('需要查询的部门ID:', uniqueDeptIds);
      
      // 获取部门信息
      let deptMap = new Map();
      if (uniqueDeptIds.length > 0) {
        try {
          const orgList = await organizeStore.getOrganizeList();
          orgList.forEach(org => {
            if (org.type === 'department' && uniqueDeptIds.includes(org.id)) {
              deptMap.set(org.id, org.fullName);
            }
          });
        } catch (error) {
          console.error('获取部门信息失败:', error);
        }
      }
      
      // 为每条记录添加用户名称和部门名称
      data.forEach(item => {
        // 设置创建人名称
        if (item.creatorUserId && userMap.has(item.creatorUserId)) {
          item.creatorUserName = userMap.get(item.creatorUserId);
        }
        
        // 设置最后修改人名称
        if (item.lastModifyUserId && userMap.has(item.lastModifyUserId)) {
          item.lastModifyUserName = userMap.get(item.lastModifyUserId);
        }
        
        // 设置部门名称（支持多个部门，逗号分隔）
        if (item.deptId && (!item.deptName || item.deptName.trim() === '')) {
          const deptIdArray = typeof item.deptId === 'string' 
            ? item.deptId.split(',').map(id => id.trim()).filter(Boolean)
            : [item.deptId];
          
          const deptNames = deptIdArray
            .map(id => deptMap.get(id))
            .filter(Boolean);
          
          if (deptNames.length > 0) {
            item.deptName = deptNames.join('、');
          }
        }
      });
      
      return data;
    },
    actionColumn: {
      width: 200,
      title: '操作',
      dataIndex: 'action',
    },
    pagination: {
      current: 1,
      pageSize: 10,
      showSizeChanger: true,
      showQuickJumper: true,
      showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
    },
  });

  // 弹窗配置
  const [registerFileNumberForm, { openModal: openFileNumberFormModal }] = useModal();

  // 获取表格操作按钮
  function getTableActions(record: FileNumberRecord): ActionItem[] {
    const actions: ActionItem[] = [
      {
        label: String(record.status) === '1' ? '禁用' : '启用',
        color: String(record.status) === '1' ? 'warning' : 'success',
        onClick: () => handleToggleStatus(record),
      },
      {
        label: '编辑',
        onClick: () => handleEdit(record),
      },
      {
        label: '删除',
        color: 'error',
        popConfirm: {
          title: '确定要删除这个文件字设置吗？',
          confirm: () => handleDelete(record),
        },
      },
    ];

    return actions;
  }

  // 状态颜色映射
  function getStatusColor(status: number | string): string {
    return String(status) === '1' ? 'green' : 'red';
  }

  // 状态文本映射
  function getStatusText(status: number | string): string {
    return String(status) === '1' ? '启用' : '禁用';
  }

  // 新建文件字设置
  function handleAdd() {
    openFileNumberFormModal(true, { isEdit: false });
  }

  // 编辑文件字设置
  function handleEdit(record: FileNumberRecord) {
    openFileNumberFormModal(true, { isEdit: true, record });
  }

  // 查看文件字设置
  function handleView(record: FileNumberRecord) {
    openFileNumberFormModal(true, { isEdit: false, record, isView: true });
  }

  // 切换状态
  async function handleToggleStatus(record: FileNumberRecord) {
    try {
      const newStatus = String(record.status) === '1' ? 0 : 1;
      
      // 构建完整的更新数据
      const updateData = {
        keyName: record.keyName,
        docClassType: record.docClassType,
        deptId: record.deptId,
        status: newStatus,
        userYear: record.userYear,
        flowSeq: record.flowSeq,
        flowSeqDigit: record.flowSeqDigit,
        flowFormat: record.flowFormat,
        meetingSummary: record.meetingSummary || '0',
        deptName: record.deptName,
        agencyUnit: record.agencyUnit,
        keySort: record.keySort,
      };
      
      await updateFileNumberApi(record.id, updateData);
      createMessage.success(`${newStatus === 1 ? '启用' : '禁用'}成功`);
      reload();
    } catch (error) {
      console.error('切换状态失败:', error);
      createMessage.error('操作失败，请重试');
    }
  }

  // 删除文件字设置
  async function handleDelete(record: FileNumberRecord) {
    try {
      await deleteFileNumberApi(record.id);
      createMessage.success('删除成功');
      reload();
    } catch (error) {
      console.error('删除失败:', error);
      createMessage.error('删除失败，请重试');
    }
  }

  // 加载字典数据
  async function loadDictionaryData() {
    try {
      // 加载应用范围字典
      const typeList = await baseStore.getDictionaryData(DOC_CLASS_TYPE_DICT_CODE);
      docClassTypeOptions.value = Array.isArray(typeList) ? typeList : [];
      console.log('[文件字管理] 应用范围字典加载成功:', docClassTypeOptions.value);

      // 加载是否有效字典
      const statusList = await baseStore.getDictionaryData(ENABLE_OR_DISABLE_DICT_CODE);
      enableOrDisableOptions.value = Array.isArray(statusList) ? statusList : [];
      console.log('[文件字管理] 是否有效字典加载成功:', enableOrDisableOptions.value);
    } catch (error) {
      console.error('[文件字管理] 字典加载失败:', error);
    }
  }

  // 组件挂载时加载字典
  onMounted(() => {
    loadDictionaryData();
  });
</script>

<style lang="less" scoped>
  .zhpt-content-wrapper {
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .zhpt-content-wrapper-content {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .table-header-wrapper {
    display: flex;
    justify-content: flex-start;
    align-items: center;
    width: 100%;
    gap: 16px;

    .action-buttons {
      display: flex;
      gap: 8px;
      flex-shrink: 0;
    }
  }

  .file-number-link {
    color: #1890ff;
    cursor: pointer;
    text-decoration: none;

    &:hover {
      color: #40a9ff;
      text-decoration: underline;
    }
  }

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
  }
</style>