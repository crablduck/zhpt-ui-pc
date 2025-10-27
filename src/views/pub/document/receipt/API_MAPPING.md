# 收文管理模块接口对接与字段映射文档

## 一、API接口地址映射

### 1. 接口地址更新
所有接口地址已从Mock地址更新为真实后端接口地址：

| 功能 | 接口地址 | 方法 | 说明 |
|------|---------|------|------|
| 分页查询收文列表 | `/api/oa/doc/receive/list` | GET | 支持多条件筛选和排序 |
| 获取收文详情 | `/api/oa/doc/receive/{id}` | GET | 根据ID获取收文详细信息 |
| 创建收文 | `/api/oa/doc/receive` | POST | 创建新收文 |
| 更新收文 | `/api/oa/doc/receive/{id}` | PUT | 更新收文信息 |
| 删除收文 | `/api/oa/doc/receive/{id}` | DELETE | 删除指定收文 |
| 提交审批 | `/api/oa/doc/receive/{id}/submit` | POST | 提交收文进行审批 |
| 撤回审批 | `/api/oa/doc/receive/{id}/revoke` | POST | 撤回收文审批 |
| 接收流程状态 | `/api/oa/doc/receive/updateFlowStatus` | POST | 流程引擎回调接口 |

## 二、字段映射关系

### 2.1 后端 → 前端 字段映射

| 后端字段 | 前端字段 | 字段说明 | 类型 |
|---------|---------|---------|------|
| `id` | `id` | 主键ID | string |
| `docNumber` | `docNo` | 收文编号 | string |
| `docTitle` | `title` | 公文标题 | string |
| `docUrgent` | `urgency` | 紧急程度 | string |
| `docSecurity` | `securityLevel` | 秘级 | string |
| `docFromcompany` | `senderUnit` | 来文单位 | string |
| `docFromcompanyContract` | `senderUnitContact` | 来文单位联系人 | string |
| `docNo` | `docUnit` | 文字号 | string |
| `docType` | `docType` | 公文类型 | string |
| `docReceivetime` | `receiveDate` | 收文时间 | string |
| `docUser` | `registrar` | 登记人 | string |
| `docDept` | `registrarDept` | 登记部门 | string |
| `docTime` | `registTime` | 登记时间 | string |
| `docDuetime` | `handleDeadline` | 办理期限 | string |
| `docPeugeot` | `docIdentifier` | 文件标识 | string |
| `zbDept` | `mainDepartment` | 主办科室 | string |
| `xbDept` | `assistDepartment` | 协办科室 | string |
| `dutyDept` | `dutyDept` | 责任科室 | string |
| `docClass` | `docCategory` | 公文分类 | string |
| `docPrintnum` | `docCopies` | 打印份数 | string |
| `docTotalnum` | `pageCount` | 总页数 | string |
| `mainDoc` | `content` | 公文正文 | string |
| `attachment` | `attachment` | 公文附件 | string |
| `bakStatus` | `isArchived` | 存档状态 | number |
| `docKeepperiod` | `retentionPeriod` | 保管期限 | string |
| `ArchiveYear` | `archiveDegree` | 归档年度 | string |
| `docCatagory` | `category` | 所属分类 | string |
| `fondsId` | `archiveNo` | 全宗号 | string |
| `docArchiveDirectory` | `archivePath` | 存档目录 | string |
| `bjStatus` | `bjStatus` | 办结状态 | number |
| `accomplishTiming` | `accomplishTiming` | 完成时限 | string |
| `docKeyword` | `keyword` | 主题词 | string |
| `docSendto` | `sendto` | 主送 | string |
| `flowStatus` | `flowStatus` | 流程状态 | number |
| `docStatus` | `docStatus` | 文档状态 | number |
| `docStatusName` | `taskStatus` | 任务状态（展示） | string |

### 2.2 枚举值映射

#### 流程状态 (flowStatus)
| 数值 | 说明 |
|------|------|
| 0 | 草稿 |
| 1 | 提交 |
| 2 | 审核 |
| 3 | 不通过 |
| 4 | 通过 |

#### 文档状态 (docStatus)
| 数值 | 说明 |
|------|------|
| 0 | 新增（默认） |
| 1 | 提交 |
| 2 | 部分处理 |
| 3 | 退回 |
| 4 | 作废 |
| 5 | 结束 |
| 6 | 归档 |

#### 存档状态 (bakStatus/isArchived)
| 数值 | 说明 |
|------|------|
| 1 | 要存档 |
| 2 | 不存档 |

#### 办结状态 (bjStatus)
| 数值 | 说明 |
|------|------|
| 1 | 完结 |
| 2 | 未完结 |

### 2.3 字典数据映射（从字典接口获取）

以下字段的选项值从数据字典接口动态获取：

#### 紧急程度 (docUrgent/urgency)
- **字典编码：** `OADocUrgent`
- **接口：** `getDictionaryDataSelector('OADocUrgent')`
- **示例值：** 一般、平急、加急、特急、特提

#### 秘级 (docSecurity/securityLevel)
- **字典编码：** `OaDocSecurity`
- **接口：** `getDictionaryDataSelector('OaDocSecurity')`
- **示例值：** 无、秘密、机密、绝密、特密

#### 公文类型 (docType)
- **字典编码：** `OaDocType`
- **接口：** `getDictionaryDataSelector('OaDocType')`
- **示例值：** 命令、决定、公告、通告、通知、通报、议案、报告、请示、批复、意见、函、会议纪要

> 📌 **注意：** 字典数据返回格式为 `{ id, fullName }`, 其中：
> - `id`：字典项ID（作为表单提交的值）
> - `fullName`：字典项显示名称（作为下拉选项的标签）

## 三、数据转换函数

### 3.1 后端数据转前端数据
```typescript
function transformBackendToFrontend(data: DocReceiveListVO): ReceiptItem
```
在API响应时自动调用，将后端字段转换为前端使用的字段。

### 3.2 前端数据转后端数据
```typescript
function transformFrontendToBackend(data: Partial<ReceiptItem>): DocReceiveCrForm
```
在提交创建/更新请求前自动调用，将前端字段转换为后端所需的字段。

## 四、页面组件更新

### 4.1 表单组件 (Form.vue)
✅ 更新所有字段标签和字段名
✅ 更新下拉选项值（紧急程度、秘级、公文类型等）
✅ 添加新字段：来文单位联系人、登记部门、责任科室等
✅ 调整字段顺序和布局

### 4.2 列表页 (index.vue)
✅ 更新表格列配置（4个Tab页）
✅ 更新搜索表单字段
✅ 添加提交审批功能
✅ 添加撤回审批功能
✅ 根据流程状态控制操作按钮显示

### 4.3 查看页 (View.vue)
✅ 更新所有展示字段
✅ 添加新字段展示
✅ 更新枚举值渲染逻辑

## 五、功能特性

### 5.1 权限控制
- **草稿状态 (flowStatus=0)**：可编辑、可删除、可提交审批
- **已提交状态 (flowStatus=1,2)**：可撤回、可查看流程信息
- **已完成状态 (flowStatus=3,4)**：仅可查看

### 5.2 Tab页功能
1. **收文管理**：显示所有收文记录
2. **待办列表**：显示需要处理的收文（流程状态为待办）
3. **已办列表**：显示已处理完成的收文
4. **我的发起**：显示当前用户发起的收文

### 5.3 操作功能
- ✅ 收文登记（手工登记、智能登记、扫描登记）
- ✅ 查看收文详情
- ✅ 编辑收文信息
- ✅ 删除收文记录
- ✅ 提交审批
- ✅ 撤回审批
- ✅ 查看流程信息
- ✅ 批量归档

## 六、待完成事项

### 6.1 部门选择器对接
需要接入真实的部门树选择器API：
- 登记部门 (`registrarDept`)
- 主办科室 (`mainDepartment`)
- 协办科室 (`assistDepartment`)
- 责任科室 (`dutyDept`)

### 6.2 字典数据对接 ✅
已完成对接的字典数据：
- ✅ 紧急程度 (`urgency`) - 字典编码：`OADocUrgent`
- ✅ 秘级 (`securityLevel`) - 字典编码：`OaDocSecurity`
- ✅ 公文类型 (`docType`) - 字典编码：`OaDocType`

待对接的字典数据：
- 保管期限 (`retentionPeriod`) - 需要字典编码
- 公文分类 (`docCategory`) - 需要字典编码

### 6.3 分类选择器对接
需要接入分类树选择器API：
- 所属分类 (`category`)
- 存档目录 (`archivePath`)

### 6.4 文件上传接口对接 ✅
已完成对接，使用通用文件上传接口：
- ✅ 公文正文上传 (`content`) - 接口：`/api/common/upload/`
- ✅ 公文附件上传 (`attachment`) - 接口：`/api/common/upload/`
- 支持格式：正文支持 ofd/pdf/doc/docx，附件支持所有格式

### 6.5 智能登记功能
待实现智能识别功能：
- 上传word/pdf/ofd文件
- 后端智能识别文件内容
- 自动填充表单字段

### 6.6 扫描登记功能
待实现扫描登记功能：
- 调用拍照或扫描功能
- 转换为PDF格式
- OCR识别文字
- 自动填充表单

## 七、注意事项

1. **USE_MOCK 配置**：已设置为 `false`，使用真实接口
2. **字段命名**：严格按照接口文档字段命名，确保前后端一致
3. **枚举值**：所有枚举值使用中文或数字，与后端保持一致
4. **日期格式**：统一使用 `YYYY-MM-DD HH:mm:ss` 格式
5. **错误处理**：所有API调用都添加了try-catch错误处理
6. **消息提示**：操作成功/失败都有相应的消息提示

## 八、更新时间

- 创建时间：2025-10-26
- 最后更新：2025-10-26
- 更新人：Wxxx

