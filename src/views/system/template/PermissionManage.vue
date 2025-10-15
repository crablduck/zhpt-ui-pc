<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    :title="getTitle"
    :width="1000"
    @ok="handleSubmit"
  >
    <div class="permission-content">
      <div class="permission-header">
        <h3>{{ templateInfo.moduleName }} - {{ permissionType === 'operation' ? '操作权限' : '查阅权限' }}</h3>
        <p>模块代码：{{ templateInfo.moduleCode }}</p>
      </div>

      <div class="permission-tabs">
        <Tabs v-model:activeKey="activeTab" @change="handleTabChange">
          <TabPane key="user" tab="用户权限">
            <div class="tab-content">
              <div class="search-section">
                <Row :gutter="16">
                  <Col :span="8">
                    <Input
                      v-model:value="userSearchForm.keyword"
                      placeholder="请输入用户名或姓名"
                      @pressEnter="handleUserSearch"
                    >
                      <template #suffix>
                        <Icon icon="ant-design:search-outlined" @click="handleUserSearch" />
                      </template>
                    </Input>
                  </Col>
                  <Col :span="4">
                    <Button type="primary" @click="handleUserSearch">查询</Button>
                  </Col>
                  <Col :span="4">
                    <Button @click="handleUserReset">重置</Button>
                  </Col>
                </Row>
              </div>

              <div class="table-section">
                <BasicTable
                  @register="registerUserTable"
                  :rowSelection="userRowSelection"
                  :actionColumn="userActionColumn"
                />
              </div>
            </div>
          </TabPane>

          <TabPane key="role" tab="角色权限">
            <div class="tab-content">
              <div class="search-section">
                <Row :gutter="16">
                  <Col :span="8">
                    <Input
                      v-model:value="roleSearchForm.keyword"
                      placeholder="请输入角色名称"
                      @pressEnter="handleRoleSearch"
                    >
                      <template #suffix>
                        <Icon icon="ant-design:search-outlined" @click="handleRoleSearch" />
                      </template>
                    </Input>
                  </Col>
                  <Col :span="4">
                    <Button type="primary" @click="handleRoleSearch">查询</Button>
                  </Col>
                  <Col :span="4">
                    <Button @click="handleRoleReset">重置</Button>
                  </Col>
                </Row>
              </div>

              <div class="table-section">
                <BasicTable
                  @register="registerRoleTable"
                  :rowSelection="roleRowSelection"
                  :actionColumn="roleActionColumn"
                />
              </div>
            </div>
          </TabPane>

          <TabPane key="dept" tab="部门权限">
            <div class="tab-content">
              <div class="search-section">
                <Row :gutter="16">
                  <Col :span="8">
                    <Input
                      v-model:value="deptSearchForm.keyword"
                      placeholder="请输入部门名称"
                      @pressEnter="handleDeptSearch"
                    >
                      <template #suffix>
                        <Icon icon="ant-design:search-outlined" @click="handleDeptSearch" />
                      </template>
                    </Input>
                  </Col>
                  <Col :span="4">
                    <Button type="primary" @click="handleDeptSearch">查询</Button>
                  </Col>
                  <Col :span="4">
                    <Button @click="handleDeptReset">重置</Button>
                  </Col>
                </Row>
              </div>

              <div class="table-section">
                <BasicTable
                  @register="registerDeptTable"
                  :rowSelection="deptRowSelection"
                  :actionColumn="deptActionColumn"
                />
              </div>
            </div>
          </TabPane>
        </Tabs>
      </div>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
import { reactive, ref, computed, h } from 'vue';
import { BasicModal, useModalInner } from '/@/components/Modal';
import { BasicTable, useTable } from '/@/components/Table';
import { Tabs, TabPane, Row, Col, Input, Button, Tag, Popconfirm } from 'ant-design-vue';
import { Icon } from '/@/components/Icon';
import { useMessage } from '/@/hooks/web/useMessage';
import { 
  getUserPermissionListApi, 
  getRolePermissionListApi, 
  getDeptPermissionListApi,
  saveUserPermissionApi,
  saveRolePermissionApi,
  saveDeptPermissionApi,
  deleteUserPermissionApi,
  deleteRolePermissionApi,
  deleteDeptPermissionApi,
} from '/@/api/system/template';

defineOptions({ name: 'TemplatePermissionManage' });

const emit = defineEmits(['success', 'register']);
const { createMessage } = useMessage();

const activeTab = ref('user');
const permissionType = ref('operation');
const templateInfo = reactive({
  id: '',
  moduleCode: '',
  moduleName: '',
});

// 用户权限相关
const userSearchForm = reactive({
  keyword: '',
});

const [registerUserTable, { reload: reloadUserTable }] = useTable({
  api: getUserPermissionListApi,
  searchInfo: userSearchForm,
  columns: [
    {
      title: '用户名',
      dataIndex: 'username',
      width: 120,
    },
    {
      title: '姓名',
      dataIndex: 'realName',
      width: 120,
    },
    {
      title: '部门',
      dataIndex: 'deptName',
      width: 150,
    },
    {
      title: '权限状态',
      dataIndex: 'hasPermission',
      width: 100,
      customRender: ({ record }) => {
        return h(Tag, { color: record.hasPermission ? 'green' : 'red' }, () => 
          record.hasPermission ? '已授权' : '未授权'
        );
      },
    },
  ],
  useSearchForm: false,
  showTableSetting: false,
  bordered: true,
});

const userRowSelection = {
  type: 'checkbox',
};

const userActionColumn = {
  width: 100,
  title: '操作',
  dataIndex: 'action',
  customRender: ({ record }) => {
    if (record.hasPermission) {
      return h(
        Popconfirm,
        {
          title: '确定要取消授权吗？',
          onConfirm: () => handleRemoveUserPermission(record),
        },
        {
          default: () => h(
            Button,
            {
              type: 'link',
              size: 'small',
              danger: true,
            },
            () => '取消授权'
          ),
        }
      );
    } else {
      return h(
        Button,
        {
          type: 'link',
          size: 'small',
          onClick: () => handleAddUserPermission(record),
        },
        () => '授权'
      );
    }
  },
};

// 角色权限相关
const roleSearchForm = reactive({
  keyword: '',
});

const [registerRoleTable, { reload: reloadRoleTable }] = useTable({
  api: getRolePermissionListApi,
  searchInfo: roleSearchForm,
  columns: [
    {
      title: '角色名称',
      dataIndex: 'roleName',
      width: 150,
    },
    {
      title: '角色编码',
      dataIndex: 'roleCode',
      width: 120,
    },
    {
      title: '权限状态',
      dataIndex: 'hasPermission',
      width: 100,
      customRender: ({ record }) => {
        return h(Tag, { color: record.hasPermission ? 'green' : 'red' }, () => 
          record.hasPermission ? '已授权' : '未授权'
        );
      },
    },
  ],
  useSearchForm: false,
  showTableSetting: false,
  bordered: true,
});

const roleRowSelection = {
  type: 'checkbox',
};

const roleActionColumn = {
  width: 100,
  title: '操作',
  dataIndex: 'action',
  customRender: ({ record }) => {
    if (record.hasPermission) {
      return h(
        Popconfirm,
        {
          title: '确定要取消授权吗？',
          onConfirm: () => handleRemoveRolePermission(record),
        },
        {
          default: () => h(
            Button,
            {
              type: 'link',
              size: 'small',
              danger: true,
            },
            () => '取消授权'
          ),
        }
      );
    } else {
      return h(
        Button,
        {
          type: 'link',
          size: 'small',
          onClick: () => handleAddRolePermission(record),
        },
        () => '授权'
      );
    }
  },
};

// 部门权限相关
const deptSearchForm = reactive({
  keyword: '',
});

const [registerDeptTable, { reload: reloadDeptTable }] = useTable({
  api: getDeptPermissionListApi,
  searchInfo: deptSearchForm,
  columns: [
    {
      title: '部门名称',
      dataIndex: 'deptName',
      width: 150,
    },
    {
      title: '部门编码',
      dataIndex: 'deptCode',
      width: 120,
    },
    {
      title: '权限状态',
      dataIndex: 'hasPermission',
      width: 100,
      customRender: ({ record }) => {
        return h(Tag, { color: record.hasPermission ? 'green' : 'red' }, () => 
          record.hasPermission ? '已授权' : '未授权'
        );
      },
    },
  ],
  useSearchForm: false,
  showTableSetting: false,
  bordered: true,
});

const deptRowSelection = {
  type: 'checkbox',
};

const deptActionColumn = {
  width: 100,
  title: '操作',
  dataIndex: 'action',
  customRender: ({ record }) => {
    if (record.hasPermission) {
      return h(
        Popconfirm,
        {
          title: '确定要取消授权吗？',
          onConfirm: () => handleRemoveDeptPermission(record),
        },
        {
          default: () => h(
            Button,
            {
              type: 'link',
              size: 'small',
              danger: true,
            },
            () => '取消授权'
          ),
        }
      );
    } else {
      return h(
        Button,
        {
          type: 'link',
          size: 'small',
          onClick: () => handleAddDeptPermission(record),
        },
        () => '授权'
      );
    }
  },
};

const [registerModal, { setModalProps, closeModal, openModal }] = useModalInner(async (data) => {
  setModalProps({ confirmLoading: false });
  
  Object.assign(templateInfo, data.record);
  permissionType.value = data.type || 'operation';
  
  // 加载权限数据
  reloadUserTable();
  reloadRoleTable();
  reloadDeptTable();
});

// 暴露openModal方法给父组件
defineExpose({
  openModal,
});

const getTitle = computed(() => `${templateInfo.moduleName} - ${permissionType.value === 'operation' ? '操作权限' : '查阅权限'}管理`);

// Tab切换
function handleTabChange(key) {
  activeTab.value = key;
}

// 用户权限操作
function handleUserSearch() {
  reloadUserTable();
}

function handleUserReset() {
  userSearchForm.keyword = '';
  reloadUserTable();
}

async function handleAddUserPermission(record) {
  try {
    await saveUserPermissionApi({
      templateId: templateInfo.id,
      userId: record.id,
      permissionType: permissionType.value,
    });
    createMessage.success('授权成功');
    reloadUserTable();
  } catch (error) {
    createMessage.error('授权失败');
  }
}

async function handleRemoveUserPermission(record) {
  try {
    await deleteUserPermissionApi({
      templateId: templateInfo.id,
      userId: record.id,
      permissionType: permissionType.value,
    });
    createMessage.success('取消授权成功');
    reloadUserTable();
  } catch (error) {
    createMessage.error('取消授权失败');
  }
}

// 角色权限操作
function handleRoleSearch() {
  reloadRoleTable();
}

function handleRoleReset() {
  roleSearchForm.keyword = '';
  reloadRoleTable();
}

async function handleAddRolePermission(record) {
  try {
    await saveRolePermissionApi({
      templateId: templateInfo.id,
      roleId: record.id,
      permissionType: permissionType.value,
    });
    createMessage.success('授权成功');
    reloadRoleTable();
  } catch (error) {
    createMessage.error('授权失败');
  }
}

async function handleRemoveRolePermission(record) {
  try {
    await deleteRolePermissionApi({
      templateId: templateInfo.id,
      roleId: record.id,
      permissionType: permissionType.value,
    });
    createMessage.success('取消授权成功');
    reloadRoleTable();
  } catch (error) {
    createMessage.error('取消授权失败');
  }
}

// 部门权限操作
function handleDeptSearch() {
  reloadDeptTable();
}

function handleDeptReset() {
  deptSearchForm.keyword = '';
  reloadDeptTable();
}

async function handleAddDeptPermission(record) {
  try {
    await saveDeptPermissionApi({
      templateId: templateInfo.id,
      deptId: record.id,
      permissionType: permissionType.value,
    });
    createMessage.success('授权成功');
    reloadDeptTable();
  } catch (error) {
    createMessage.error('授权失败');
  }
}

async function handleRemoveDeptPermission(record) {
  try {
    await deleteDeptPermissionApi({
      templateId: templateInfo.id,
      deptId: record.id,
      permissionType: permissionType.value,
    });
    createMessage.success('取消授权成功');
    reloadDeptTable();
  } catch (error) {
    createMessage.error('取消授权失败');
  }
}

async function handleSubmit() {
  closeModal();
  emit('success');
}
</script>

<style lang="less" scoped>
.permission-content {
  .permission-header {
    margin-bottom: 20px;
    padding-bottom: 16px;
    border-bottom: 1px solid #f0f0f0;

    h3 {
      margin: 0 0 8px 0;
      font-size: 16px;
      font-weight: 600;
    }

    p {
      margin: 0;
      color: #666;
    }
  }

  .permission-tabs {
    .tab-content {
      .search-section {
        margin-bottom: 16px;
        padding: 16px;
        background: #fafafa;
        border-radius: 6px;
      }

      .table-section {
        min-height: 400px;
      }
    }
  }
}
</style>
