<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #tableTitle>
          <div class="table-header-wrapper">
            <!-- 操作按钮 -->
            <div class="action-buttons">
              <Button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd"> 新建模板 </Button>
            </div>
          </div>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'headerName'">
            <a @click="handleView(record)" class="redtemp-link">{{ record.headerName }}</a>
          </template>
          <template v-if="column.key === 'status'">
            <Tag :color="getStatusColor(record.status)">
              {{ String(record.status) === '1' ? '启用' : '禁用' }}
            </Tag>
          </template>
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>

    <!-- 模板配置编辑弹窗 -->
    <RedTempForm @register="registerRedTempForm" @refresh="reload" />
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
  import RedTempForm from './RedTempForm.vue';
  import type { TemplateRecord } from './types';
  import { DOC_CLASS_TYPE_DICT_CODE, ENABLE_OR_DISABLE_DICT_CODE, TEMPLATE_TYPE_DICT_CODE } from './types';
  import { getRedTempListApi, deleteRedTempApi, updateRedTempApi } from '/@/api/pub/document/redTemp';
  import { useBaseStore } from '/@/store/modules/base';
  import { getSelectedList } from '/@/api/permission/user';

  defineOptions({ name: 'TemplateConfigManagement' });

  const { createMessage } = useMessage();
  const baseStore = useBaseStore();

  // 模板类型选项（从字典获取）
  const templateTypeOptions = ref<any[]>([]);
  // 应用范围选项（从字典获取）
  const docClassTypeOptions = ref<any[]>([]);
  // 是否有效选项（从字典获取）
  const enableOrDisableOptions = ref<any[]>([]);

  // 表格列配置
  const columns: BasicColumn[] = [
    { 
      title: '模板名称', 
      dataIndex: 'headerName', 
      key: 'headerName', 
      ellipsis: true, 
      width: 200 
    },
    { 
      title: '模板类型', 
      dataIndex: 'tempType', 
      width: 120,
      customRender: ({ record }) => {
        const option = templateTypeOptions.value.find(opt => String(opt.enCode) === String(record.tempType));
        return option?.fullName || '-';
      }
    },
    { 
      title: '应用范围', 
      dataIndex: 'docClassType', 
      width: 120,
      customRender: ({ record }) => {
        const option = docClassTypeOptions.value.find(opt => String(opt.enCode) === String(record.docClassType));
        return option?.fullName || '-';
      }
    },
    { 
      title: '更新人', 
      dataIndex: 'lastModifyUserId', 
      width: 120,
      customRender: ({ record }) => {
        // 优先显示通过API获取的用户名称，否则显示原始字段
        return record.lastModifyUserName || record.lastModifyUserId || '-';
      }
    },
    { 
      title: '更新时间', 
      dataIndex: 'lastModifyTime', 
      width: 180, 
      format: 'date|YYYY-MM-DD HH:mm:ss' 
    },
    { 
      title: '是否有效', 
      dataIndex: 'status', 
      key: 'status', 
      width: 100, 
      align: 'center',
      customRender: ({ record }) => {
        return String(record.status) === '1' ? '启用' : '禁用';
      },
    },
  ];

  // 搜索表单配置
  const searchFormSchema: FormSchema[] = [
    {
      field: 'headerName',
      label: '模板名称',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入模板名称',
      },
    },
    {
      field: 'tempType',
      label: '模板类型',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: computed(() => ({
        placeholder: '请选择模板类型',
        allowClear: true,
        options: templateTypeOptions.value,
        fieldNames: { label: 'fullName', value: 'enCode' },
      })),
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
      field: 'lastModifyUserName',
      label: '更新人',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入更新人',
      },
    },
    {
      field: '[startTime, endTime]',
      label: '更新时间',
      component: 'DatePicker',
      colProps: { span: 6 },
      componentProps: {
        placeholder: ['开始时间', '结束时间'],
        showTime: true,
        format: 'YYYY-MM-DD HH:mm:ss',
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
  ];

  // 表格配置
  const [registerTable, { reload }] = useTable({
    api: getRedTempListApi,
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
        .filter(item => item.lastModifyUserId)
        .map(item => item.lastModifyUserId)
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
      
      // 为每条记录添加用户名称
      data.forEach(item => {
        // 设置最后修改人名称
        if (item.lastModifyUserId && userMap.has(item.lastModifyUserId)) {
          item.lastModifyUserName = userMap.get(item.lastModifyUserId);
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
  const [registerRedTempForm, { openModal: openRedTempFormModal }] = useModal();

  // 获取表格操作按钮
  function getTableActions(record: TemplateRecord): ActionItem[] {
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
          title: '确定要删除这个模板吗？',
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

  // 新建模板
  function handleAdd() {
    openRedTempFormModal(true, { isEdit: false });
  }

  // 编辑模板
  function handleEdit(record: TemplateRecord) {
    openRedTempFormModal(true, { isEdit: true, record });
  }

  // 查看模板
  function handleView(record: TemplateRecord) {
    openRedTempFormModal(true, { isEdit: false, record, isView: true });
  }

  // 切换状态
  async function handleToggleStatus(record: TemplateRecord) {
    try {
      const newStatus = String(record.status) === '1' ? 0 : 1;
      const statusText = newStatus === 1 ? '启用' : '禁用';
      
      // 构建完整的更新数据
      const updateData = {
        headerName: record.headerName,
        tempType: record.tempType,
        docClassType: record.docClassType,
        status: newStatus,
      };
      
      await updateRedTempApi(record.id, updateData);
      createMessage.success(`${statusText}成功`);
      reload();
    } catch (error) {
      console.error('切换状态失败:', error);
      createMessage.error('操作失败，请重试');
    }
  }

  // 删除模板
  async function handleDelete(record: TemplateRecord) {
    try {
      await deleteRedTempApi(record.id);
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
      // 加载模板类型字典
      const templateTypeList = await baseStore.getDictionaryData(TEMPLATE_TYPE_DICT_CODE);
      templateTypeOptions.value = Array.isArray(templateTypeList) ? templateTypeList : [];

      // 加载应用范围字典
      const typeList = await baseStore.getDictionaryData(DOC_CLASS_TYPE_DICT_CODE);
      docClassTypeOptions.value = Array.isArray(typeList) ? typeList : [];
      
      // 加载是否有效字典
      const statusList = await baseStore.getDictionaryData(ENABLE_OR_DISABLE_DICT_CODE);
      enableOrDisableOptions.value = Array.isArray(statusList) ? statusList : [];
    } catch (error) {
      console.error('字典加载失败:', error);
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

  .redtemp-link {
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