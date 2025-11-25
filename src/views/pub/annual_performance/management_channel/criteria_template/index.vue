<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #toolbar>
          <a-button type="primary" @click="handleAdd(1)">
            新增
          </a-button>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <TableAction :actions="getTableActions(record)" />
          </template>
        </template>
      </BasicTable>
    </div>

    <!-- 二级指标弹窗 -->
    <BasicModal
      @register="registerLevel2Modal"
      :title="level2ModalTitle"
      width="900px"
      @ok="handleLevel2ModalOk">
      <div class="modal-toolbar">
        <a-button type="primary" size="small" @click="handleAdd(2)">
          新增
        </a-button>
      </div>
      <a-table
        :columns="level2Columns"
        :data-source="level2Data"
        :pagination="false"
        size="small"
        bordered>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <a-space>
              <a @click="handleViewLevel3(record)">查看子指标</a>
              <a @click="handleEdit(2, record)">编辑</a>
              <a @click="handleDelete(2, record)" style="color: #ff4d4f">删除</a>
            </a-space>
          </template>
        </template>
      </a-table>
    </BasicModal>

    <!-- 三级指标弹窗 -->
    <BasicModal
      @register="registerLevel3Modal"
      :title="level3ModalTitle"
      width="700px"
      @ok="handleLevel3ModalOk">
      <div class="modal-toolbar">
        <a-button type="primary" size="small" @click="handleAdd(3)">
          新增
        </a-button>
      </div>
      <a-table
        :columns="level3Columns"
        :data-source="level3Data"
        :pagination="false"
        size="small"
        bordered>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'action'">
            <a-space>
              <a @click="handleEdit(3, record)">编辑</a>
              <a @click="handleDelete(3, record)" style="color: #ff4d4f">删除</a>
            </a-space>
          </template>
        </template>
      </a-table>
    </BasicModal>

    <!-- 表单弹窗 -->
    <CriteriaFormModal @register="registerFormModal" @success="handleFormSuccess" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { message, Modal } from 'ant-design-vue';
  import { BasicTable, useTable, TableAction, BasicColumn, ActionItem } from '/@/components/Table';
  import { BasicModal, useModal } from '/@/components/Modal';
  import CriteriaFormModal from './components/CriteriaFormModal.vue';

  defineOptions({ name: 'CriteriaTemplateIndex' });

  // Modal 注册
  const [registerLevel2Modal, { openModal: openLevel2Modal, closeModal: closeLevel2Modal }] = useModal();
  const [registerLevel3Modal, { openModal: openLevel3Modal, closeModal: closeLevel3Modal }] = useModal();
  const [registerFormModal, { openModal: openFormModal }] = useModal();

  // 当前操作的记录
  const currentLevel1 = ref<any>(null);
  const currentLevel2 = ref<any>(null);

  const level2ModalTitle = computed(() => `${currentLevel1.value?.name || ''} - 二级指标`);
  const level3ModalTitle = computed(() => `${currentLevel2.value?.name || ''} - 三级指标`);

  // 一级指标列定义
  const level1Columns: BasicColumn[] = [
    {
      title: '指标名称',
      dataIndex: 'name',
      width: 200,
    },
    {
      title: '状态',
      dataIndex: 'status',
      width: 80,
      align: 'center',
    },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      width: 160,
      align: 'center',
    },
  ];

  // 注册表格
  const [registerTable, { reload }] = useTable({
    api: async () => {
      // TODO: 替换为实际接口
      return Promise.resolve({
        code: 200,
        msg: 'success',
        data: {
          list: [
            { id: '1', name: '编医卫IT初级', status: '启用', createTime: '2025-01-14 10:09:49' },
            { id: '2', name: '编医卫IT中级', status: '启用', createTime: '2025-01-14 10:09:49' },
            { id: '3', name: '编医卫IT高级', status: '启用', createTime: '2025-01-14 10:09:49' },
            { id: '4', name: '编内行政工勤', status: '启用', createTime: '2025-01-14 10:09:49' },
            { id: '5', name: '编外专业技术', status: '启用', createTime: '2025-01-14 10:09:49' },
            { id: '6', name: '编内工程', status: '启用', createTime: '2025-01-14 10:09:49' },
          ],
          total: 6,
        },
      });
    },
    columns: level1Columns,
    showIndexColumn: false,
    bordered: true,
    showTableSetting: true,
    immediate: true,
    actionColumn: {
      width: 180,
      title: '操作',
      dataIndex: 'action',
      fixed: 'right',
    },
  });

  // 获取操作列配置
  function getTableActions(record: any): ActionItem[] {
    return [
      {
        label: '查看子指标',
        onClick: () => handleViewLevel2(record),
      },
      {
        label: '编辑',
        onClick: () => handleEdit(1, record),
      },
      {
        label: '删除',
        color: 'error',
        onClick: () => handleDelete(1, record),
      },
    ];
  }

  // 二级指标列定义
  const level2Columns = [
    {
      title: '指标名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
    },
    {
      title: '得分',
      dataIndex: 'score',
      key: 'score',
      width: 80,
      align: 'center',
    },
    {
      title: '默认得分/排序',
      dataIndex: 'defaultSort',
      key: 'defaultSort',
      width: 100,
      align: 'center',
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      align: 'center',
    },
  ];

  // 二级指标数据
  const level2Data = ref<any[]>([]);

  // 加载二级指标
  function loadLevel2Data(parentId: string) {
    // TODO: 替换为实际接口
    level2Data.value = [
      { id: '2-1', name: '专业理论知识', score: 20, defaultSort: 1 },
      { id: '2-2', name: '引进、吸收、应用新技术的能力', score: 20, defaultSort: 2 },
      { id: '2-3', name: '解决复杂疑难技术问题的能力', score: 20, defaultSort: 3 },
      { id: '2-4', name: '工作成就', score: 25, defaultSort: 4 },
      { id: '2-5', name: '发表学术论文（一篇）', score: 15, defaultSort: 5 },
    ];
  }


  // 三级指标列定义
  const level3Columns = [
    {
      title: '指标名称',
      dataIndex: 'name',
      width: 150,
    },
    {
      title: '得分',
      dataIndex: 'score',
      width: 100,
      align: 'center',
    },
    {
      title: '排序',
      dataIndex: 'sort',
      width: 80,
      align: 'center',
    },
    {
      title: '操作',
      key: 'action',
      width: 150,
      align: 'center',
    },
  ];

  // 三级指标数据
  const level3Data = ref<any[]>([]);

  // 加载三级指标
  function loadLevel3Data(parentId: string) {
    // TODO: 替换为实际接口
    level3Data.value = [
      { id: '3-1', name: '优', score: 20, sort: 1 },
      { id: '3-2', name: '良', score: 17, sort: 2 },
      { id: '3-3', name: '中', score: 13, sort: 3 },
      { id: '3-4', name: '差', score: 10, sort: 4 },
    ];
  }

  // 查看二级指标
  function handleViewLevel2(record: any) {
    currentLevel1.value = record;
    loadLevel2Data(record.id);
    openLevel2Modal();
  }

  // 查看三级指标
  function handleViewLevel3(record: any) {
    currentLevel2.value = record;
    loadLevel3Data(record.id);
    openLevel3Modal();
  }

  // 二级弹窗确定
  function handleLevel2ModalOk() {
    closeLevel2Modal();
  }

  // 三级弹窗确定
  function handleLevel3ModalOk() {
    closeLevel3Modal();
  }

  // 新增
  function handleAdd(level: number) {
    console.log(`新增 ${level} 级指标`);
    let parentId = '';
    if (level === 2) {
      parentId = currentLevel1.value?.id || '';
    } else if (level === 3) {
      parentId = currentLevel2.value?.id || '';
    }
    openFormModal(true, { level, parentId });
  }

  // 编辑
  function handleEdit(level: number, record: any) {
    console.log(`编辑 ${level} 级指标:`, record);
    let parentId = '';
    if (level === 2) {
      parentId = currentLevel1.value?.id || '';
    } else if (level === 3) {
      parentId = currentLevel2.value?.id || '';
    }
    openFormModal(true, { level, record, parentId });
  }

  // 删除
  function handleDelete(level: number, record: any) {
    const levelName = ['一', '二', '三'][level - 1];
    Modal.confirm({
      title: '确认删除',
      content: `确认删除${levelName}级指标「${record.name}」吗？`,
      okText: '确认',
      cancelText: '取消',
      okType: 'danger',
      onOk: async () => {
        try {
          console.log(`删除 ${level} 级指标:`, record);
          // TODO: 调用删除接口
          message.success('删除成功');
          
          // 刷新对应层级的数据
          if (level === 1) {
            reload();
          } else if (level === 2 && currentLevel1.value) {
            loadLevel2Data(currentLevel1.value.id);
          } else if (level === 3 && currentLevel2.value) {
            loadLevel3Data(currentLevel2.value.id);
          }
        } catch (error) {
          message.error('删除失败');
          console.error(error);
        }
      },
    });
  }

  // 表单提交成功回调
  function handleFormSuccess() {
    // 刷新对应层级的数据
    reload(); // 刷新一级指标
    if (currentLevel1.value) {
      loadLevel2Data(currentLevel1.value.id); // 刷新二级指标
    }
    if (currentLevel2.value) {
      loadLevel3Data(currentLevel2.value.id); // 刷新三级指标
    }
  }
</script>

<style lang="less" scoped>
  .modal-toolbar {
    margin-bottom: 16px;
  }
</style>
