# 公告管理模块

## 功能概述

公告管理模块是一个完整的企业级公告发布和管理系统，提供了公告的创建、编辑、发布、浏览记录统计等功能。

## 模块结构

```
src/views/system/announcement/
├── index.vue          # 主页面组件
├── Form.vue           # 新增/编辑表单组件
├── Preview.vue        # 预览弹窗组件
├── Feedback.vue       # 反馈弹窗组件
├── ViewRecord.vue     # 浏览记录弹窗组件
├── TopManage.vue      # 置顶管理弹窗组件
└── README.md          # 说明文档

src/api/system/
├── announcement.ts    # API接口定义
```

## 主要功能

### 1. 公告列表管理
- ✅ 支持多条件搜索（公告类型、发起时间、标题、发布处室、发布人、是否置顶、是否需要反馈、公告状态）
- ✅ 表格展示公告信息
- ✅ 支持批量选择和操作
- ✅ 分页显示

### 2. 公告操作
- ✅ **发布公告** - 新增公告
- ✅ **设为漂浮公告** - 批量设置漂浮显示
- ✅ **跟踪反馈** - 批量设置反馈跟踪
- ✅ **置顶/取消置顶** - 单个公告置顶操作
  - 开启置顶：弹出管理弹窗，设置置顶期限
  - 取消置顶：直接取消，无需弹窗
- ✅ **预览** - 公告内容预览，支持查看完整内容和打印
- ✅ **编辑** - 编辑公告内容
- ✅ **删除** - 删除公告

### 3. 公告表单
- ✅ 支持富文本编辑器（已集成优化的TinyMCE）
- ✅ 公告类型选择
- ✅ 发布时间设置
- ✅ 失效时间设置
- ✅ 置顶开关
- ✅ 反馈开关
- ✅ 优先级设置
- ✅ 目标用户选择
- ✅ 附件上传
- ✅ 标签管理
- ✅ 摘要编辑

### 4. 公告预览
- ✅ 完整的公告内容展示
- ✅ 元数据信息展示（发布人、发布处室、浏览次数、发布时间、截止期限）
- ✅ 富文本内容渲染（支持图片、表格、样式）
- ✅ 上一篇/下一篇公告快速跳转
- ✅ 全屏查看功能
- ✅ 反馈功能（支持反馈信息填写、附件上传）
- ✅ 打印功能（自动格式化打印页面）

### 5. 浏览记录统计
- ✅ 按用户分组的汇总列表
- ✅ 显示每个用户的查看次数
- ✅ 点击次数下钻查看该用户的详细浏览记录
- ✅ 详细记录包含：查看时间、浏览时长、IP地址、浏览器、操作系统
- ✅ 在当前表格中直接下钻，无需弹窗
- ✅ 面包屑导航，支持返回上一层
- ✅ 导出功能（接口预留）

## 技术特性

### 1. 代码风格
- 采用项目统一的代码风格和组件规范
- 使用TypeScript类型定义
- 遵循Vue3 Composition API最佳实践

### 2. 组件使用
- `BasicTable` - 表格组件，支持搜索、分页、选择
- `BasicForm` - 表单组件，支持各种表单控件
- `BasicPopup` - 弹窗组件，用于表单展示
- `BasicModal` - 模态框组件，用于浏览记录展示
- `Tinymce` - 富文本编辑器（已优化Word粘贴）

### 3. Mock数据
- 完整的Mock数据支持，便于前端开发和测试
- 真实接口预留，只需替换API调用即可

### 4. Word文档导入（使用TinyMCE API）
- 📄 支持.doc和.docx格式文档导入
- 🔄 通过TinyMCE API直接插入内容到编辑器
- 📝 保持原有格式（粗体、斜体、列表、标题等）
- ✅ 插入到光标当前位置，不覆盖已有内容
- 🎯 真实使用TinyMCE的`execCommand`方法

## 使用方式

### 1. 路由配置
将公告管理添加到系统菜单路由中：
```typescript
{
  path: '/system/announcement',
  name: 'SystemAnnouncement',
  component: () => import('/@/views/system/announcement/index.vue'),
  meta: {
    title: '公告管理',
    icon: 'announcement'
  }
}
```

### 2. 替换为真实接口
在 `src/api/system/announcement.ts` 中：
```typescript
// 将Mock函数替换为真实API调用
export const getAnnouncementListApi = getAnnouncementList; // 替换 mockGetAnnouncementList
export const getAnnouncementInfoApi = getAnnouncementInfo; // 替换 mockGetAnnouncementInfo
export const getViewRecordsApi = getViewRecords; // 替换 mockGetViewRecords
```

### 3. 自定义配置
- 在表单组件中调整字段配置
- 在主页面组件中调整表格列显示
- 根据业务需求调整搜索条件

## API接口说明

### 请求接口
- `GET /api/system/Announcement/List` - 获取公告列表
- `POST /api/system/Announcement` - 创建公告
- `PUT /api/system/Announcement/:id` - 更新公告
- `GET /api/system/Announcement/:id` - 获取公告详情
- `DELETE /api/system/Announcement/:id` - 删除公告
- `PUT /api/system/Announcement/:id/Actions/SetTop` - 置顶设置
- `PUT /api/system/Announcement/Actions/SetFloating` - 设置漂浮
- `POST /api/system/Announcement/Actions/TrackFeedback` - 跟踪反馈
- `GET /api/system/Announcement/:id/ViewRecords` - 获取浏览记录

### 数据结构
详见 `src/api/system/announcement.ts` 中的Mock数据结构。

## Word导入功能实现

### 安装依赖
要启用真实的Word导入功能，需要安装mammoth.js库：
```bash
npm install mammoth
# 或
pnpm add mammoth
```

### 实现原理
1. **获取编辑器实例**：通过监听Editor组件的`onInited`事件获取TinyMCE实例
```typescript
componentProps: () => ({
  onInited: (editor) => {
    editorInstance.value = editor;
  }
})
```

2. **使用TinyMCE API插入内容**：
```typescript
editorInstance.value.execCommand('mceInsertContent', false, htmlContent);
```

### 启用真实Word导入
在`Form.vue`的`handleWordFileChange`函数中取消注释mammoth相关代码：
```typescript
import mammoth from 'mammoth';

const reader = new FileReader();
reader.onload = function(loadEvent) {
  const arrayBuffer = loadEvent.target?.result as ArrayBuffer;
  mammoth.convertToHtml({ arrayBuffer: arrayBuffer })
    .then(function(result) {
      // 使用TinyMCE API插入内容
      editorInstance.value.execCommand('mceInsertContent', false, result.html);
    });
};
reader.readAsArrayBuffer(file);
```

### Word导入特性
- ✅ 支持.docx和.doc格式
- ✅ 保持文本格式（粗体、斜体、下划线等）
- ✅ 保持段落结构和标题层级
- ✅ 支持列表（有序和无序）
- ✅ 保持表格结构
- ⚠️ 图片需要额外处理（可配置图片上传）

## 扩展功能

### 可扩展的功能点
1. **公告审批流程** - 集成工作流引擎
2. **消息推送** - 集成消息中心
3. **定时发布** - 添加定时任务
4. **数据统计** - 添加图表分析
5. **模板管理** - 公告模板功能
6. **多媒体支持** - 视频、音频内容
7. **Word导入增强** - 支持图片、表格等复杂格式

## 注意事项

1. **权限控制**: 需要根据实际需求添加操作权限验证
2. **数据验证**: 表单提交时需要完善数据验证规则  
3. **文件上传**: 附件上传需要配置文件服务器
4. **性能优化**: 大数据量时需要考虑虚拟滚动等优化方案
5. **移动端适配**: 如需移动端展示，需要添加响应式布局

## 更新日志

- v1.6.0 (2025-10-14)
  - 📌 **新增置顶管理功能**
  - ⚙️ 开启置顶时弹出管理弹窗，可设置置顶期限
  - ❌ 取消置顶时直接操作，无需弹窗确认
  - 📅 支持设置置顶期限，默认7天
  - 🎯 优化置顶操作流程，提升用户体验

- v1.5.1 (2025-10-14)
  - 🔄 **优化浏览记录下钻方式**
  - 📊 改用表格切换方式，在当前表格中直接下钻
  - 🧭 添加面包屑导航，支持快速返回上一层
  - 🎯 提升用户体验，无需打开额外弹窗

- v1.5.0 (2025-10-14)
  - 📊 **重构浏览记录功能**
  - 🔍 实现两层下钻展示：用户汇总 → 用户详细记录
  - 📈 优化浏览记录展示，按用户分组汇总
  - 🎯 点击查看次数可下钻查看该用户的所有浏览详情

- v1.4.0 (2025-10-14)
  - 💬 **新增反馈功能**
  - ⬅️ **新增上一篇公告跳转功能**
  - 🖥️ 预览弹窗支持全屏显示
  - 📝 反馈弹窗支持填写反馈信息和上传附件
  - 🔄 完善上一篇/下一篇导航功能
  - 🎨 优化预览界面样式，严格按照设计稿实现

- v1.3.0 (2025-10-14)
  - 🎉 **新增公告预览功能**
  - 📄 支持查看公告完整内容和元数据信息
  - 🖨️ 支持一键打印功能（自动格式化打印页面）
  - ➡️ 支持下一篇公告快速跳转
  - 🎨 美化预览界面，优化用户体验
  - 🔧 修正Word导入的表格宽度问题（添加HTML后处理）

- v1.2.0 (2025-08-10)
  - 🔥 **使用TinyMCE API实现真正的Word导入功能**
  - ✅ 修正所有组件类型（Radio、Select等）使用项目标准
  - ✅ 修正组件选项格式（id/fullName）
  - 🎯 Word内容直接插入到编辑器光标位置

- v1.1.0 (2025-08-10)
  - 📋 重构表单字段，完全按照设计图实现
  - 📄 新增Word文档导入功能框架
  - 🔧 优化表单布局和交互逻辑
  - ✅ 支持条件显示的动态字段
  - 🎨 美化UI界面和用户体验

- v1.0.0 (2025-08-10)
  - 初始版本发布
  - 完成基础功能开发
  - 集成优化的富文本编辑器
  - 添加Mock数据支持
