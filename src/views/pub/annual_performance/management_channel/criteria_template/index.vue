<template>
  <div class="criteria-template-container">
    <!-- 左侧：一级指标 -->
    <div class="column-panel left-panel">
      <div class="panel-header">
        <div class="toolbar">
          <a-space>
            <a-button type="link" size="small" @click="handleAdd(1)">
              <template #icon><PlusCircleOutlined /></template>
              新增
            </a-button>
            <a-button type="link" size="small" @click="handleEdit(1, currentLevel1)" :disabled="!currentLevel1">
              <template #icon><EditOutlined /></template>
              编辑
            </a-button>
            <a-button type="link" size="small" danger @click="handleDelete(1, currentLevel1)" :disabled="!currentLevel1">
              <template #icon><MinusCircleOutlined /></template>
              删除
            </a-button>
            <a-button type="link" size="small" @click="reloadLevel1" style="color: #52c41a">
              <template #icon><ReloadOutlined /></template>
              刷新
            </a-button>
          </a-space>
        </div>
      </div>
      <div class="panel-content">
        <a-table
          :columns="level1Columns"
          :data-source="level1Data"
          :pagination="false"
          size="small"
          row-key="id"
          :row-selection="{ type: 'radio', selectedRowKeys: selectedLevel1Keys, onChange: onLevel1SelectChange }"
          :custom-row="customLevel1Row"
          :row-class-name="(record) => record.id === currentLevel1?.id ? 'selected-row' : ''"
          :scroll="{ y: 'calc(100vh - 220px)', x: false }"
          bordered>
        </a-table>
      </div>
    </div>

    <!-- 中间：二级指标 -->
    <div class="column-panel center-panel">
      <div class="panel-header">
        <div class="toolbar">
          <a-space>
            <a-button type="link" size="small" @click="handleAdd(2)" :disabled="!currentLevel1">
              <template #icon><PlusCircleOutlined /></template>
              新增
            </a-button>
            <a-button type="link" size="small" @click="handleEdit(2, currentLevel2)" :disabled="!currentLevel2">
              <template #icon><EditOutlined /></template>
              编辑
            </a-button>
            <a-button type="link" size="small" danger @click="handleDelete(2, currentLevel2)" :disabled="!currentLevel2">
              <template #icon><MinusCircleOutlined /></template>
              删除
            </a-button>
            <a-button type="link" size="small" @click="reloadLevel2" :disabled="!currentLevel1" style="color: #52c41a">
              <template #icon><ReloadOutlined /></template>
              刷新
            </a-button>
          </a-space>
        </div>
      </div>
      <div class="panel-content">
        <a-table
          :columns="level2Columns"
          :data-source="level2Data"
          :pagination="false"
          size="small"
          row-key="id"
          :row-selection="{ type: 'radio', selectedRowKeys: selectedLevel2Keys, onChange: onLevel2SelectChange }"
          :custom-row="customLevel2Row"
          :row-class-name="(record) => record.id === currentLevel2?.id ? 'selected-row' : ''"
          :scroll="{ y: 'calc(100vh - 220px)' }"
          bordered>
        </a-table>
      </div>
    </div>

    <!-- 右侧：三级指标 -->
    <div class="column-panel right-panel">
      <div class="panel-header">
        <div class="toolbar">
          <a-space>
            <a-button type="link" size="small" @click="handleAdd(3)" :disabled="!currentLevel2">
              <template #icon><PlusCircleOutlined /></template>
              新增
            </a-button>
            <a-button type="link" size="small" @click="handleEdit(3, currentLevel3)" :disabled="!currentLevel3">
              <template #icon><EditOutlined /></template>
              编辑
            </a-button>
            <a-button type="link" size="small" danger @click="handleDelete(3, currentLevel3)" :disabled="!currentLevel3">
              <template #icon><MinusCircleOutlined /></template>
              删除
            </a-button>
            <a-button type="link" size="small" @click="reloadLevel3" :disabled="!currentLevel2" style="color: #52c41a">
              <template #icon><ReloadOutlined /></template>
              刷新
            </a-button>
          </a-space>
        </div>
      </div>
      <div class="panel-content">
        <a-table
          :columns="level3Columns"
          :data-source="level3Data"
          :pagination="false"
          size="small"
          row-key="id"
          :row-selection="{ type: 'radio', selectedRowKeys: selectedLevel3Keys, onChange: onLevel3SelectChange }"
          :custom-row="customLevel3Row"
          :row-class-name="(record) => record.id === currentLevel3?.id ? 'selected-row' : ''"
          :scroll="{ y: 'calc(100vh - 220px)' }"
          bordered>
        </a-table>
      </div>
    </div>

    <!-- 表单弹窗 -->
    <CriteriaFormModal @register="registerFormModal" @success="handleFormSuccess" />
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted, computed } from 'vue';
  import { message, Modal } from 'ant-design-vue';
  import { PlusCircleOutlined, EditOutlined, MinusCircleOutlined, ReloadOutlined } from '@ant-design/icons-vue';
  import { useModal } from '/@/components/Modal';
  import { useRoute } from 'vue-router';
  import CriteriaFormModal from './components/CriteriaFormModal.vue';
  import {
    getTemplateList,
    deleteTemplate,
    getQuotasDetailList,
    deleteQuotasDetail,
  } from '/@/api/hr/quotasTemplate';

  defineOptions({ name: 'CriteriaTemplateIndex' });

  const route = useRoute();

  // Modal 注册
  const [registerFormModal, { openModal: openFormModal }] = useModal();

  // 选中状态
  const selectedLevel1Keys = ref<string[]>([]);
  const selectedLevel2Keys = ref<string[]>([]);
  const selectedLevel3Keys = ref<string[]>([]);

  const currentLevel1 = ref<any>(null);
  const currentLevel2 = ref<any>(null);
  const currentLevel3 = ref<any>(null);

  // 数据源
  const level1Data = ref<any[]>([]);
  const level2Data = ref<any[]>([]);
  const level3Data = ref<any[]>([]);

  // 列定义
  const level1Columns = [
    { title: '指标名称', dataIndex: 'templateName', key: 'templateName', ellipsis: true },
    { title: '状态', dataIndex: 'status', key: 'status', width: 80, align: 'center' },
  ];

  const level2Columns = [
    { title: '指标名称', dataIndex: 'title', key: 'title' },
    { title: '得分', dataIndex: 'score', key: 'score', width: 60, align: 'center' },
    { title: '默认得分', dataIndex: 'defaultScore', key: 'defaultScore', width: 80, align: 'center' },
    { title: '排序', dataIndex: 'sortSeq', key: 'sortSeq', width: 60, align: 'center' },
  ];

  const level3Columns = [
    { title: '指标名称', dataIndex: 'title', key: 'title' },
    { title: '得分', dataIndex: 'score', key: 'score', width: 60, align: 'center' },
    { title: '排序', dataIndex: 'sortSeq', key: 'sortSeq', width: 60, align: 'center' },
  ];

  // 加载模板列表（一级）
  async function loadLevel1Data() {
    try {
      const res = await getTemplateList();
      level1Data.value = res.data || [];
      // 默认选中第一条
      if (level1Data.value.length > 0 && !currentLevel1.value) {
        selectLevel1(level1Data.value[0]);
      }
    } catch (error) {
      console.error('加载模板列表失败:', error);
      message.error('加载模板列表失败');
    }
  }

  // 加载模板下的一级指标（二级）
  async function loadLevel2Data(templateId: string) {
    try {
      // 使用getQuotasDetailList，parentId为templateId
      const res = await getQuotasDetailList(templateId, templateId);
      level2Data.value = res.data || [];
    } catch (error) {
      console.error('加载一级指标失败:', error);
      level2Data.value = [];
    }
    // 清空下级选中
    currentLevel2.value = null;
    selectedLevel2Keys.value = [];
    level3Data.value = [];
    currentLevel3.value = null;
    selectedLevel3Keys.value = [];
  }

  // 加载二级指标（三级）
  async function loadLevel3Data(parentId: string) {
    try {
      // 使用getQuotasDetailList，templateId为当前模板，parentId为二级指标ID
      const templateId = currentLevel1.value?.id;
      const res = await getQuotasDetailList(templateId, parentId);
      level3Data.value = res.data || [];
    } catch (error) {
      console.error('加载二级指标失败:', error);
      level3Data.value = [];
    }
    // 清空下级选中
    currentLevel3.value = null;
    selectedLevel3Keys.value = [];
  }

  // 选中一级指标
  function selectLevel1(record: any) {
    if (currentLevel1.value?.id === record.id) return;
    currentLevel1.value = record;
    selectedLevel1Keys.value = [record.id];
    loadLevel2Data(record.id);
  }

  // 选中二级指标
  function selectLevel2(record: any) {
    if (currentLevel2.value?.id === record.id) return;
    currentLevel2.value = record;
    selectedLevel2Keys.value = [record.id];
    loadLevel3Data(record.id);
  }

  // 选中三级指标
  function selectLevel3(record: any) {
    if (currentLevel3.value?.id === record.id) return;
    currentLevel3.value = record;
    selectedLevel3Keys.value = [record.id];
  }

  // 刷新方法
  const reloadLevel1 = () => {
    currentLevel1.value = null;
    selectedLevel1Keys.value = [];
    loadLevel1Data();
  };
  const reloadLevel2 = () => {
    if (currentLevel1.value) loadLevel2Data(currentLevel1.value.id);
  };
  const reloadLevel3 = () => {
    if (currentLevel2.value) loadLevel3Data(currentLevel2.value.id);
  };

  // 选择变更事件
  const onLevel1SelectChange = (keys: string[]) => {
    const record = level1Data.value.find(item => item.id === keys[0]);
    if (record) selectLevel1(record);
  };
  const onLevel2SelectChange = (keys: string[]) => {
    const record = level2Data.value.find(item => item.id === keys[0]);
    if (record) selectLevel2(record);
  };
  const onLevel3SelectChange = (keys: string[]) => {
    const record = level3Data.value.find(item => item.id === keys[0]);
    if (record) selectLevel3(record);
  };

  // 自定义行点击
  const customLevel1Row = (record: any) => {
    return {
      onClick: () => selectLevel1(record),
    };
  };
  const customLevel2Row = (record: any) => {
    return {
      onClick: () => selectLevel2(record),
    };
  };
  const customLevel3Row = (record: any) => {
    return {
      onClick: () => selectLevel3(record),
    };
  };

  // 新增
  function handleAdd(level: number) {
    let parentId = '';
    let templateId = '';
    if (level === 1) {
      // 一级：新增模板
      openFormModal(true, { level, isTemplate: true });
      return;
    } else if (level === 2) {
      // 二级：添加模板下的一级指标，parentId为templateId
      templateId = currentLevel1.value?.id;
      parentId = templateId;
    } else if (level === 3) {
      // 三级：添加二级指标，parentId为当前二级指标
      parentId = currentLevel2.value?.id;
      templateId = currentLevel1.value?.id;
    }
    openFormModal(true, { level, parentId, templateId });
  }

  // 编辑
  function handleEdit(level: number, record: any) {
    if (!record) return;
    if (level === 1) {
      // 编辑模板
      openFormModal(true, { level, record, isTemplate: true });
      return;
    }
    let parentId = '';
    let templateId = '';
    if (level === 2) {
      // 二级：一级指标，parentId就是templateId
      templateId = currentLevel1.value?.id;
      parentId = record.parentId || templateId;
    } else if (level === 3) {
      // 三级：二级指标
      parentId = record.parentId || currentLevel2.value?.id;
      templateId = currentLevel1.value?.id;
    }
    openFormModal(true, { level, record, parentId, templateId });
  }

  // 删除
  function handleDelete(level: number, record: any) {
    if (!record) return;
    const levelName = ['模板', '一级指标', '二级指标'][level - 1];
    const name = level === 1 ? record.templateName : record.title;
    Modal.confirm({
      title: '确认删除',
      content: `确认删除${levelName}「${name}」吗？`,
      okText: '确认',
      cancelText: '取消',
      okType: 'danger',
      onOk: async () => {
        try {
          if (level === 1) {
            // 删除模板
            await deleteTemplate(record.id);
          } else {
            // 删除指标
            await deleteQuotasDetail(record.id);
          }
          message.success('删除成功');
          // 刷新
          if (level === 1) reloadLevel1();
          else if (level === 2) reloadLevel2();
          else if (level === 3) reloadLevel3();
        } catch (error) {
          console.error('删除失败:', error);
          message.error('删除失败');
        }
      },
    });
  }

  // 表单成功回调
  function handleFormSuccess({ level }: { level: number }) {
    if (level === 1) reloadLevel1();
    else if (level === 2) reloadLevel2();
    else if (level === 3) reloadLevel3();
  }

  onMounted(() => {
    loadLevel1Data();
  });
</script>

<style lang="less" scoped>
  .criteria-template-container {
    display: flex;
    height: 100%;
    padding: 16px;
    gap: 16px;
    background-color: #f0f2f5;
    overflow: hidden;

    .column-panel {
      flex: 1;
      display: flex;
      flex-direction: column;
      background: #fff;
      border-radius: 4px;
      box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
      overflow: hidden;
      min-width: 0; // 防止flex子项溢出

      .panel-header {
        padding: 8px 12px;
        border-bottom: 1px solid #f0f0f0;
        background: #fafafa;
        
        .toolbar {
          :deep(.ant-btn) {
            padding: 0 4px;
            height: 24px;
            font-size: 14px;
            
            .anticon {
              margin-right: 4px;
            }
          }
        }
      }

      .panel-content {
        flex: 1;
        overflow: hidden;
        
        :deep(.ant-table-wrapper) {
          height: 100%;
          
          .ant-spin-nested-loading {
            height: 100%;
            
            .ant-spin-container {
              height: 100%;
              display: flex;
              flex-direction: column;
              
              .ant-table {
                flex: 1;
                overflow: hidden;
                
                .ant-table-container {
                  height: 100%;
                  display: flex;
                  flex-direction: column;
                  
                  .ant-table-header {
                    flex: 0 0 auto;
                    overflow: hidden !important; // 防止头部出现滚动条
                    
                    table {
                      border-radius: 0; // 移除头部圆角
                    }
                  }
                  
                  .ant-table-body {
                    flex: 1;
                    overflow-y: auto !important;
                  }
                }
              }
            }
          }
        }

        // 选中行样式
        :deep(.ant-table-row.selected-row) {
          > td {
            background-color: #e6f7ff !important;
          }
        }
        
        :deep(.ant-table-row-selected) {
          > td {
            background-color: #e6f7ff !important;
          }
        }
        
        // 鼠标悬停样式
        :deep(.ant-table-tbody > tr:hover:not(.selected-row):not(.ant-table-row-selected) > td) {
          background-color: #fafafa;
        }
        
        // 点击行的光标样式
        :deep(.ant-table-tbody > tr) {
          cursor: pointer;
        }
        
        // 隐藏单选框列（如果不需要显示）
        :deep(.ant-table-selection-column) {
          padding-left: 8px;
          padding-right: 8px;
        }
      }
    }
    
    // 调整列宽比例
    .left-panel {
      flex: 0 0 300px;
    }
    
    .center-panel {
      flex: 3;
    }
    
    .right-panel {
      flex: 2;
    }
  }
</style>
