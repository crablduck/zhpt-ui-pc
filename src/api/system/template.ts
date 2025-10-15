import { defHttp } from '/@/utils/http/axios';
import { 
  mockTemplateList, 
  mockUserPermissionList, 
  mockRolePermissionList, 
  mockDeptPermissionList 
} from './templateMock';

enum Api {
  TemplateList = '/api/system/template/list',
  TemplateDetail = '/api/system/template/detail',
  TemplateSave = '/api/system/template/save',
  TemplateDelete = '/api/system/template/delete',
  UserPermissionList = '/api/system/template/user-permission',
  RolePermissionList = '/api/system/template/role-permission',
  DeptPermissionList = '/api/system/template/dept-permission',
  SaveUserPermission = '/api/system/template/save-user-permission',
  SaveRolePermission = '/api/system/template/save-role-permission',
  SaveDeptPermission = '/api/system/template/save-dept-permission',
  DeleteUserPermission = '/api/system/template/delete-user-permission',
  DeleteRolePermission = '/api/system/template/delete-role-permission',
  DeleteDeptPermission = '/api/system/template/delete-dept-permission',
}

// 获取模板列表
export const getTemplateListApi = (params) => {
  // 模拟API调用
  return new Promise((resolve) => {
    setTimeout(() => {
      let filteredList = [...mockTemplateList];
      
      if (params.moduleCode) {
        filteredList = filteredList.filter(item => 
          item.moduleCode.includes(params.moduleCode)
        );
      }
      
      if (params.moduleName) {
        filteredList = filteredList.filter(item => 
          item.moduleName.includes(params.moduleName)
        );
      }
      
      resolve({
        data: filteredList,
        total: filteredList.length,
        success: true,
      });
    }, 300);
  });
};

// 获取模板详情
export const getTemplateDetailApi = (id: string) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const template = mockTemplateList.find(item => item.id === id);
      resolve({
        data: template,
        success: true,
      });
    }, 200);
  });
};

// 保存模板
export const saveTemplateApi = (data) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (data.id) {
        // 编辑
        const index = mockTemplateList.findIndex(item => item.id === data.id);
        if (index !== -1) {
          mockTemplateList[index] = { ...mockTemplateList[index], ...data };
        }
      } else {
        // 新建
        const newTemplate = {
          ...data,
          id: String(mockTemplateList.length + 1),
        };
        mockTemplateList.push(newTemplate);
      }
      resolve({
        data: null,
        success: true,
        msg: data.id ? '编辑成功' : '新建成功',
      });
    }, 500);
  });
};

// 删除模板
export const deleteTemplateApi = (id: string) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const index = mockTemplateList.findIndex(item => item.id === id);
      if (index !== -1) {
        mockTemplateList.splice(index, 1);
      }
      resolve({
        data: null,
        success: true,
        msg: '删除成功',
      });
    }, 300);
  });
};

// 获取用户权限列表
export const getUserPermissionListApi = (params) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      let filteredList = [...mockUserPermissionList];
      
      if (params.keyword) {
        filteredList = filteredList.filter(item => 
          item.username.includes(params.keyword) || 
          item.realName.includes(params.keyword)
        );
      }
      
      resolve({
        data: filteredList,
        total: filteredList.length,
        success: true,
      });
    }, 300);
  });
};

// 获取角色权限列表
export const getRolePermissionListApi = (params) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      let filteredList = [...mockRolePermissionList];
      
      if (params.keyword) {
        filteredList = filteredList.filter(item => 
          item.roleName.includes(params.keyword)
        );
      }
      
      resolve({
        data: filteredList,
        total: filteredList.length,
        success: true,
      });
    }, 300);
  });
};

// 获取部门权限列表
export const getDeptPermissionListApi = (params) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      let filteredList = [...mockDeptPermissionList];
      
      if (params.keyword) {
        filteredList = filteredList.filter(item => 
          item.deptName.includes(params.keyword)
        );
      }
      
      resolve({
        data: filteredList,
        total: filteredList.length,
        success: true,
      });
    }, 300);
  });
};

// 保存用户权限
export const saveUserPermissionApi = (data) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const user = mockUserPermissionList.find(item => item.id === data.userId);
      if (user) {
        user.hasPermission = true;
      }
      resolve({
        data: null,
        success: true,
        msg: '授权成功',
      });
    }, 300);
  });
};

// 保存角色权限
export const saveRolePermissionApi = (data) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const role = mockRolePermissionList.find(item => item.id === data.roleId);
      if (role) {
        role.hasPermission = true;
      }
      resolve({
        data: null,
        success: true,
        msg: '授权成功',
      });
    }, 300);
  });
};

// 保存部门权限
export const saveDeptPermissionApi = (data) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const dept = mockDeptPermissionList.find(item => item.id === data.deptId);
      if (dept) {
        dept.hasPermission = true;
      }
      resolve({
        data: null,
        success: true,
        msg: '授权成功',
      });
    }, 300);
  });
};

// 删除用户权限
export const deleteUserPermissionApi = (data) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const user = mockUserPermissionList.find(item => item.id === data.userId);
      if (user) {
        user.hasPermission = false;
      }
      resolve({
        data: null,
        success: true,
        msg: '取消授权成功',
      });
    }, 300);
  });
};

// 删除角色权限
export const deleteRolePermissionApi = (data) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const role = mockRolePermissionList.find(item => item.id === data.roleId);
      if (role) {
        role.hasPermission = false;
      }
      resolve({
        data: null,
        success: true,
        msg: '取消授权成功',
      });
    }, 300);
  });
};

// 删除部门权限
export const deleteDeptPermissionApi = (data) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const dept = mockDeptPermissionList.find(item => item.id === data.deptId);
      if (dept) {
        dept.hasPermission = false;
      }
      resolve({
        data: null,
        success: true,
        msg: '取消授权成功',
      });
    }, 300);
  });
};
