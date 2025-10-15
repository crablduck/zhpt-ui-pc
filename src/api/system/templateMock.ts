// 模板管理模拟数据
export const mockTemplateList = [
  {
    id: '1',
    moduleCode: '01',
    moduleName: '通知公告',
    hasValidityPeriod: true,
    hasSms: true,
    canModifyPublishTime: true,
    hasPushMessage: true,
    hasWorkflow: false,
    workflowName: '',
  },
  {
    id: '2',
    moduleCode: '02',
    moduleName: '院内新闻',
    hasValidityPeriod: true,
    hasSms: false,
    canModifyPublishTime: true,
    hasPushMessage: true,
    hasWorkflow: false,
    workflowName: '',
  },
  {
    id: '3',
    moduleCode: '03',
    moduleName: '党务公开',
    hasValidityPeriod: false,
    hasSms: false,
    canModifyPublishTime: true,
    hasPushMessage: true,
    hasWorkflow: true,
    workflowName: '审批流程',
  },
];

// 用户权限模拟数据
export const mockUserPermissionList = [
  {
    id: '1',
    username: 'admin',
    realName: '管理员',
    deptName: '信息中心',
    hasPermission: true,
  },
  {
    id: '2',
    username: 'zhangsan',
    realName: '张三',
    deptName: '人事部',
    hasPermission: false,
  },
  {
    id: '3',
    username: 'lisi',
    realName: '李四',
    deptName: '财务部',
    hasPermission: true,
  },
];

// 角色权限模拟数据
export const mockRolePermissionList = [
  {
    id: '1',
    roleName: '系统管理员',
    roleCode: 'admin',
    hasPermission: true,
  },
  {
    id: '2',
    roleName: '部门管理员',
    roleCode: 'dept_admin',
    hasPermission: false,
  },
  {
    id: '3',
    roleName: '普通用户',
    roleCode: 'user',
    hasPermission: true,
  },
];

// 部门权限模拟数据
export const mockDeptPermissionList = [
  {
    id: '1',
    deptName: '信息中心',
    deptCode: 'IT',
    hasPermission: true,
  },
  {
    id: '2',
    deptName: '人事部',
    deptCode: 'HR',
    hasPermission: false,
  },
  {
    id: '3',
    deptName: '财务部',
    deptCode: 'FINANCE',
    hasPermission: true,
  },
];
