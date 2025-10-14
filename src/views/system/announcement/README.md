# 公告管理模块

## 功能概述

公告管理模块是一个完整的企业级公告发布和管理系统，提供了公告的创建、编辑、发布、浏览记录统计等功能。

## 模块结构

```
src/views/system/announcement/
├── index.vue          # 主页面组件
├── Form.vue           # 新增/编辑表单组件
├── ViewRecord.vue     # 浏览记录弹窗组件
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
- ✅ **预览** - 公告内容预览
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

### 4. 浏览记录统计
- ✅ 浏览人数统计
- ✅ 浏览次数统计
- ✅ 平均浏览时长
- ✅ 详细浏览记录列表
- ✅ 用户信息、浏览时间、IP地址、浏览器等详情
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

### 4. Word文档导入
- 📄 支持.doc和.docx格式文档导入
- 🔄 自动转换Word格式为HTML（需要mammoth.js库）
- 📝 保持原有格式（粗体、斜体、列表、标题等）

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

### 启用真实Word导入
在`Form.vue`中取消注释mammoth相关代码：
```typescript
import mammoth from 'mammoth';

// 在handleWordFileChange函数中启用真实解析代码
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

- v1.1.0 (2025-08-10)
  - 📋 重构表单字段，完全按照设计图实现
  - 📄 新增Word文档导入功能
  - 🔧 优化表单布局和交互逻辑
  - ✅ 支持条件显示的动态字段
  - 🎨 美化UI界面和用户体验

- v1.0.0 (2025-08-10)
  - 初始版本发布
  - 完成基础功能开发
  - 集成优化的富文本编辑器
  - 添加Mock数据支持
