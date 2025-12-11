# 非OA发文模块说明

## 一、概述

非OA发文模块用于管理不走工作流程的发文，支持直接登记和归档。该模块适用于外部来源的公文录入、历史公文补录等场景。

## 二、非OA发文与OA发文的区别

### 2.1 核心差异对比

| 特性 | OA发文 | 非OA发文 |
|------|--------|---------|
| **工作流程** | 需要走审批流程 | 不走流程，直接保存 |
| **编辑限制** | 受流程状态限制，部分字段只读 | 所有字段可编辑，无限制 |
| **表单字段** | 完整字段 | 完整字段（与OA一致） |
| **归档方式** | 相同的归档流程 | 相同的归档流程 |
| **API接口** | `dispatch.ts` | `dispatchNonOA.ts` |
| **数据标识** | `isNonOA: false` 或无此字段 | `isNonOA: true` |
| **操作入口** | 发文流程页面 → 起草公文 | 非OA发文页面 → 发文登记 |

### 2.2 流程对比

**OA发文流程：**
```
起草公文 → 提交审批 → 多级审核 → 审批通过 → 发布 → 归档
```

**非OA发文流程：**
```
发文登记 → 直接保存 → 归档
```

### 2.3 编辑权限对比

**OA发文编辑限制：**
- 草稿状态（status=0）：所有字段可编辑
- 审核中（status=1,2）：大部分字段只读
- 已通过（status=4）：所有字段只读
- 已退回（status=3）：部分字段可编辑

**非OA发文编辑权限：**
- 任何状态下所有字段均可编辑
- 无流程状态限制

## 三、表单复用方式

### 3.1 FormStandalone.vue 组件复用

非OA发文复用 `FormStandalone.vue` 组件，通过 `isNonOA` 属性区分模式：

```vue
<!-- 非OA发文页面调用 -->
<FormStandalone 
  @register="registerFormStandalone" 
  @success="reload" 
  :isNonOA="true" 
/>
```

### 3.2 isNonOA 属性说明

```typescript
// Props定义
const props = defineProps<{
  isNonOA?: boolean;  // 是否为非OA模式，默认false
}>();

// 内部状态
const isNonOAMode = ref(false);

// 初始化时设置
isNonOAMode.value = data.isNonOA || props.isNonOA || false;
```

### 3.3 模式差异处理

**标题显示：**
```typescript
const title = computed(() => {
  if (isNonOAMode.value) {
    if (mode.value === 'add') return '发文登记';
    if (mode.value === 'edit') return '编辑发文';
    return '查看发文';
  }
  return mode.value === 'view' ? '查看公文' : '编辑公文';
});
```

**数据加载：**
```typescript
async function loadData() {
  const res: any = isNonOAMode.value 
    ? await getNonOADispatchInfoApi(recordId.value)  // 非OA API
    : await getDispatchInfoApi(recordId.value);       // OA API
  // ...
}
```

**表单提交：**
```typescript
async function handleSubmit() {
  if (isNonOAMode.value) {
    // 非OA模式：直接保存，不启动工作流
    if (mode.value === 'add') {
      await createNonOADispatchApi(submitData);
    } else {
      await updateNonOADispatchApi(recordId.value, submitData);
    }
  } else {
    // OA模式：调用更新接口
    await updateDispatchApi(recordId.value, submitData);
  }
}
```

## 四、字段完整性

非OA发文表单保留与OA发文完全一致的字段集合：

### 4.1 基本信息字段

| 字段名 | 说明 | 类型 |
|--------|------|------|
| docNo | 文号 | 文本输入 |
| docUrgent | 缓急程度 | 下拉选择 |
| docSecurity | 密级 | 下拉选择 |
| openProperty | 公开属性 | 下拉选择 |
| outDoc | 发往 | 下拉选择 |
| docType | 文种 | 下拉选择 |
| docClass | 公文类型 | 下拉选择 |
| docDept | 拟稿部门 | 部门选择器 |
| docUserName | 拟稿人 | 只读显示 |
| docTime | 拟稿日期 | 日期选择 |
| docDuetime | 办理期限 | 日期选择 |

### 4.2 公文内容字段

| 字段名 | 说明 | 类型 |
|--------|------|------|
| templateId | 公文模板 | 下拉选择（新建时） |
| docTitle | 标题 | 文本输入 |
| docSendto | 主送 | 文本输入 |
| docCopyto | 抄送 | 文本输入 |
| approveDocUrl | 正文文件路径 | 福昕编辑器 |
| redheadDocUrl | 套红后正文路径 | 福昕编辑器 |
| attachment | 附件 | 文件管理器 |
| seeMaterials | 参阅文件 | 文件管理器 |

### 4.3 其他信息字段

| 字段名 | 说明 | 类型 |
|--------|------|------|
| linkPhone | 联系电话 | 文本输入 |
| docPrintnum | 打印份数 | 数字输入 |
| docTotalnum | 总页数 | 数字输入 |
| remark | 备注 | 多行文本 |

### 4.4 归档信息字段（只读）

| 字段名 | 说明 | 类型 |
|--------|------|------|
| bakStatus | 是否存档 | 单选（只读） |
| archivePeriodText | 保管期限 | 文本（只读） |
| archiveYear | 归档年度 | 文本（只读） |
| archiveCategoryText | 所属分类 | 文本（只读） |
| fileNumber | 件号 | 文本（只读） |
| categoryName | 存档目录 | 文本（只读） |

## 五、API接口说明

### 5.1 接口文件位置

```
src/api/pub/document/dispatchNonOA.ts
```

### 5.2 接口列表

| 方法名 | 说明 | HTTP方法 | URL |
|--------|------|---------|-----|
| getNonOADispatchListApi | 获取列表 | GET | /api/oa/doc/dispath/nonoa/list |
| getNonOADispatchInfoApi | 获取详情 | GET | /api/oa/doc/dispath/nonoa/{id} |
| createNonOADispatchApi | 创建 | POST | /api/oa/doc/dispath/nonoa |
| updateNonOADispatchApi | 更新 | PUT | /api/oa/doc/dispath/nonoa/{id} |
| deleteNonOADispatchApi | 删除 | DELETE | /api/oa/doc/dispath/nonoa/{id} |
| archiveNonOADispatchApi | 归档 | POST | /api/oa/doc/dispath/nonoa/archive |

### 5.3 创建接口特点

创建非OA发文时，自动添加 `isNonOA: true` 标识：

```typescript
export const createNonOADispatchApi = (data: Partial<NonOADispatchItem>) => {
  return defHttp.post<NonOADispatchItem>({ 
    url: Api.CreateNonOADispatch, 
    data: { ...data, isNonOA: true }  // 自动添加非OA标识
  });
};
```

### 5.4 归档接口参数

非OA归档参数与OA归档参数结构完全一致，确保归档流程统一：

```typescript
export const archiveNonOADispatchApi = (data: { 
  docId: string; 
  directoryName: string;
  archiveDocFrom: { 
    docArchiveDirectory: string;  // 归档目录ID
    docKeepperiod: string;        // 保管期限
    bakStatus: number             // 存档状态 (1:是, 2:否)
  } 
}) => {
  return defHttp.post({ 
    url: Api.ArchiveNonOADispatch, 
    data 
  });
};
```

## 六、使用场景

### 6.1 适用场景

1. **外部来源公文**：从外部系统导入或手工录入的公文
2. **历史公文补录**：补录历史遗留的公文记录
3. **简化流程需求**：不需要审批流程的内部通知等
4. **紧急公文处理**：需要快速发布的紧急公文

### 6.2 操作流程

```
1. 进入非OA发文页面
2. 点击"发文登记"按钮
3. 填写公文信息（所有字段可编辑）
4. 上传正文和附件
5. 点击"确定"保存
6. 如需归档，选择记录后点击"归档"按钮
```

## 七、注意事项

1. **数据隔离**：非OA发文数据与OA发文数据分开存储，通过 `isNonOA` 字段区分
2. **权限控制**：非OA发文页面需要单独配置菜单权限
3. **归档一致性**：非OA发文的归档流程与OA发文完全一致，归档后的文档统一管理
4. **表单复用**：修改 FormStandalone.vue 时需同时考虑OA和非OA两种模式的兼容性

---

**文档版本**：v1.0  
**最后更新**：2025-12-11  
**维护者**：wx
