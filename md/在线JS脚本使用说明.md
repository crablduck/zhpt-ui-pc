# 在线 JS 脚本使用说明

本文档介绍系统中按钮事件配置的 JS 脚本编写方法，包括 `onlineUtils` 工具类的使用。

## 目录

- [onlineUtils 工具类](#onlineutils-工具类)
  - [getUserInfo - 获取用户信息](#getuserinfo---获取用户信息)
  - [getDeviceInfo - 获取设备信息](#getdeviceinfo---获取设备信息)
  - [request - 请求接口](#request---请求接口)
  - [route - 路由跳转](#route---路由跳转)
  - [toast - 消息提示](#toast---消息提示)
- [表单脚本上下文](#表单脚本上下文)
- [按钮事件脚本上下文](#按钮事件脚本上下文)
- [常用示例](#常用示例)

---

## onlineUtils 工具类

`onlineUtils` 是系统提供的在线 JS 工具类，包含常用的方法。

### getUserInfo - 获取用户信息

获取当前登录用户的信息。

**返回值：**
```typescript
{
  userId: string;        // 用户ID
  userName: string;      // 用户名
  realName: string;      // 真实姓名
  avatar: string;        // 头像
  organizeId: string;    // 组织ID
  organizeName: string;  // 组织名称
  departmentId: string;  // 部门ID
  departmentName: string;// 部门名称
  positionId: string;    // 职位ID
  positionName: string;  // 职位名称
  roleId: string;        // 角色ID
  roleName: string;      // 角色名称
  token: string;         // 登录令牌
  // ... 其他字段
}
```

**示例：**
```javascript
const userInfo = onlineUtils.getUserInfo();
console.log('当前用户:', userInfo.realName);
console.log('所属部门:', userInfo.departmentName);
```

---

### getDeviceInfo - 获取设备信息

获取当前设备/平台信息。

**返回值：**
```typescript
{
  vueVersion: '3';  // Vue版本
  origin: 'pc';     // 来源平台 (pc/app)
}
```

**示例：**
```javascript
const deviceInfo = onlineUtils.getDeviceInfo();
if (deviceInfo.origin === 'pc') {
  console.log('当前是PC端');
}
```

---

### request - 请求接口

发起 HTTP 请求，支持 GET、POST 等方法，支持文件下载。

**参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| url | string | 是 | 请求地址 |
| method | string | 否 | 请求方法，默认 'get' |
| data | object | 否 | 请求参数/数据 |
| headers | object | 否 | 请求头 |
| options | object | 否 | 额外配置，如 `{ responseType: 'blob' }` |

**返回值：** Promise

#### 基础请求示例

```javascript
// GET 请求
onlineUtils.request('/api/user/list', 'get', { pageSize: 10 })
  .then(res => {
    console.log('请求成功:', res);
  })
  .catch(err => {
    console.error('请求失败:', err);
  });

// POST 请求
onlineUtils.request('/api/user/create', 'post', {
  name: '张三',
  age: 25
}).then(res => {
  onlineUtils.toast('创建成功', 'success');
});

// 带自定义请求头
onlineUtils.request('/api/data', 'get', {}, {
  'X-Custom-Header': 'value'
});
```

#### 文件下载示例

```javascript
// 下载文件 (需要第5个参数 options)
onlineUtils.request('/api/file/download', 'get', { id: '123' }, {}, { responseType: 'blob' })
  .then(response => {
    const blob = response.data;
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '文件名.xlsx';
    link.click();
    window.URL.revokeObjectURL(url);
  });

// 从响应头获取文件名的下载
onlineUtils.request('/api/export', 'post', { ids: ['1', '2'] }, {}, { responseType: 'blob' })
  .then(response => {
    const blob = response.data;
    // 尝试从响应头获取文件名
    const contentDisposition = response.headers?.['content-disposition'];
    let fileName = '导出文件.xlsx';
    if (contentDisposition) {
      const match = contentDisposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (match) {
        fileName = decodeURIComponent(match[1].replace(/['"]/g, ''));
      }
    }
    // 创建下载
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.click();
    window.URL.revokeObjectURL(url);
  });
```

---

### route - 路由跳转

跳转到指定页面路由。

**参数：**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| url | string | 是 | 路由地址 |

**示例：**
```javascript
// 跳转到用户列表页
onlineUtils.route('/permission/user');

// 带参数跳转
onlineUtils.route('/detail?id=123');
```

---

### toast - 消息提示

显示消息提示框。

**参数：**
| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|--------|------|
| message | string/number | 是 | - | 提示内容 |
| type | string | 否 | 'info' | 提示类型：success/error/warning/info |
| duration | number | 否 | 3000 | 显示时长(毫秒) |

**示例：**
```javascript
// 成功提示
onlineUtils.toast('操作成功', 'success');

// 错误提示
onlineUtils.toast('操作失败', 'error');

// 警告提示，显示5秒
onlineUtils.toast('请注意', 'warning', 5000);

// 普通信息提示
onlineUtils.toast('这是一条消息');
```

---

## 表单脚本上下文

在表单的各类事件脚本中，可以使用以下上下文变量和方法：

| 变量/方法 | 说明 |
|-----------|------|
| `formData` | 当前表单数据对象 |
| `setFormData(prop, value)` | 设置表单某个字段的值 |
| `setShowOrHide(prop, visible)` | 设置字段显示/隐藏 |
| `setRequired(prop, required)` | 设置字段是否必填 |
| `setDisabled(prop, disabled)` | 设置字段是否禁用 |
| `onlineUtils` | 在线工具类 |
| `message` | 消息提示对象 |

### 表单加载事件 (onLoad)

```javascript
({ formData, setFormData, setShowOrHide, setRequired, setDisabled, onlineUtils }) => {
  // 根据条件隐藏字段
  if (formData.type === '1') {
    setShowOrHide('extraField', false);
  }
  
  // 设置默认值
  const userInfo = onlineUtils.getUserInfo();
  setFormData('creatorName', userInfo.realName);
  setFormData('departmentName', userInfo.departmentName);
}
```

### 表单提交前事件 (beforeSubmit)

```javascript
({ formData, setFormData, setShowOrHide, setRequired, setDisabled, onlineUtils }) => {
  return new Promise((resolve, reject) => {
    // 自定义校验
    if (formData.amount > 10000 && !formData.approver) {
      onlineUtils.toast('金额超过10000需要填写审批人', 'warning');
      reject();
      return;
    }
    
    // 校验通过，继续提交
    resolve();
  });
}
```

### 表单提交后事件 (afterSubmit)

```javascript
({ formData, setFormData, setShowOrHide, setRequired, setDisabled, onlineUtils, zhptData }) => {
  // zhptData 是接口返回的数据
  console.log('提交成功，返回数据:', zhptData);
  onlineUtils.toast('提交成功', 'success');
  
  // 跳转到列表页
  onlineUtils.route('/list');
}
```

### 字段变更事件 (change)

```javascript
({ data, rowIndex, formData, setFormData, setShowOrHide, setRequired, setDisabled, onlineUtils }) => {
  // data 是当前字段的值
  // rowIndex 在子表中可用，表示当前行索引
  
  // 联动设置其他字段
  if (data === 'special') {
    setRequired('remark', true);
    setShowOrHide('extraInfo', true);
  } else {
    setRequired('remark', false);
    setShowOrHide('extraInfo', false);
  }
}
```

---

## 按钮事件脚本上下文

在列表/表单的按钮点击事件中，可以使用以下上下文变量：

| 变量/方法 | 说明 |
|-----------|------|
| `row` / `data` | 当前行数据 |
| `rowIndex` / `index` | 当前行索引 |
| `onlineUtils` | 在线工具类 |
| `refresh` / `reload` | 刷新列表方法 |
| `message` | 消息提示对象 |

### 按钮点击事件示例

```javascript
// 简单的接口调用
onlineUtils.request('/api/item/approve', 'post', { id: row.id })
  .then(res => {
    onlineUtils.toast('审批成功', 'success');
    refresh(); // 刷新列表
  });
```

### 按钮启用条件 (enableFunc)

```javascript
// 返回 true 表示按钮可用，false 表示禁用
({ row, rowIndex, onlineUtils }) => {
  // 只有状态为待审批时才能点击
  return row.status === 'pending';
}
```

---

## 常用示例

### 1. 根据用户角色控制字段

```javascript
({ formData, setFormData, setShowOrHide, setDisabled, onlineUtils }) => {
  const userInfo = onlineUtils.getUserInfo();
  
  // 管理员可以编辑所有字段
  if (userInfo.roleName.includes('管理员')) {
    setDisabled('amount', false);
    setShowOrHide('adminField', true);
  } else {
    setDisabled('amount', true);
    setShowOrHide('adminField', false);
  }
}
```

### 2. 调用接口获取数据并填充表单

```javascript
({ formData, setFormData, onlineUtils }) => {
  if (formData.userId) {
    onlineUtils.request('/api/user/detail', 'get', { id: formData.userId })
      .then(res => {
        setFormData('userName', res.data.name);
        setFormData('userPhone', res.data.phone);
        setFormData('userEmail', res.data.email);
      });
  }
}
```

### 3. 批量导出选中数据

```javascript
// 按钮点击事件
const ids = selectedRows.map(r => r.id);
if (!ids.length) {
  onlineUtils.toast('请先选择数据', 'warning');
  return;
}

onlineUtils.request('/api/export', 'post', { ids }, {}, { responseType: 'blob' })
  .then(response => {
    const blob = response.data;
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = '导出数据.xlsx';
    link.click();
    window.URL.revokeObjectURL(url);
    onlineUtils.toast('导出成功', 'success');
  })
  .catch(() => {
    onlineUtils.toast('导出失败', 'error');
  });
```

### 4. 确认后执行操作

```javascript
// 需要配合 message 对象使用
if (confirm('确定要删除吗？')) {
  onlineUtils.request('/api/item/delete', 'post', { id: row.id })
    .then(() => {
      onlineUtils.toast('删除成功', 'success');
      refresh();
    });
}
```

### 5. 金额联动计算

```javascript
({ data, formData, setFormData, onlineUtils }) => {
  // 单价变更时，重新计算总价
  const quantity = formData.quantity || 0;
  const price = data || 0;
  const total = quantity * price;
  setFormData('totalAmount', total.toFixed(2));
}
```

---

## 注意事项

1. **异步操作**：`onlineUtils.request` 返回 Promise，需要使用 `.then()` 或 `async/await` 处理结果
2. **错误处理**：建议使用 `.catch()` 捕获请求错误，避免脚本中断
3. **文件下载**：下载文件时必须传入第5个参数 `{ responseType: 'blob' }`
4. **上下文变量**：不同场景下可用的上下文变量不同，请参考对应章节
5. **调试**：可以使用 `console.log()` 在浏览器控制台查看调试信息
