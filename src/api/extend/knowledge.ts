import { defHttp } from '/@/utils/http/axios';

enum Api {
  Prefix = '/api/pub/knowledge',
}

// 知识库接口参数类型定义
export interface KnowledgeListParams {
  keyword?: string;
  pageSize?: number;
  currentPage?: number;
  parentId?: string;
  docType?: string;
  objType?: string;
  deptId?: string;
  publishDept?: string;
  publishUser?: string;
  createStartDate?: string;
  createEndDate?: string;
  updateStartDate?: string;
  updateEndDate?: string;
}

// 创建文件夹参数类型定义
export interface CreateFolderParams {
  fileName: string;
  description?: string;
  enabled: string;
  wartermark: string;
  viewCfg: string;
  downloadCfg: string;
  folderAdminUserIds: string[];
  docEditAuthIds: string[];
  docViewAuthIds: string[];
  docEditAuthType: string;
  docViewAuthType: string;
  deptId: string;
  parentId: string;
  // 文档类型(DEPT-科室资料库,TOPIC-专题信息库,PRIVATE-个人知识库)
  docType: string;
  // 对象类型，文件夹固定为FOLDER
  objType: string;
}

// 获取知识库文件列表
export function getKnowledgeList(params: KnowledgeListParams) {
  return defHttp.get({ url: Api.Prefix, data: params });
}

// 获取知识库文件树形结构
export function getKnowledgeTree(parentId: string, deptId: string, docType?: string) {
  return defHttp.get({
    url: `${Api.Prefix}/tree/${parentId}`,
    data: {
      pageSize: 100,
      currentPage: 1,
      deptId: deptId,
      docType: docType, // 文档类型(DEPT-科室资料库,TOPIC-专题信息库,PRIVATE-个人知识库)
    },
  });
}

// 创建文件夹
export function createFolder(params: CreateFolderParams) {
  return defHttp.post({ url: Api.Prefix, data: params });
}

// 上传文件接口
export function uploadFile(file: File) {
  const formData = new FormData();
  formData.append('file', file);

  return defHttp.post(
    {
      url: '/api/common/upload/',
      data: formData,
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    },
    {
      isTransformResponse: false,
    },
  );
}

// 创建文件记录接口参数类型定义
export interface CreateFileParams {
  fileName: string;
  docType: string;
  objType: string;
  relationId: string;
  deptId: string;
  parentId: string;
  path: string;
  fileType: string;
}

// 创建文件记录
export function createFile(params: CreateFileParams) {
  return defHttp.post({ url: Api.Prefix, data: params });
}

// 获取文件夹详情
export function getFolderDetail(id: string) {
  return defHttp.get({ url: `${Api.Prefix}/${id}` });
}

// 获取文件详情
export function getFileDetail(id: string) {
  return defHttp.get({ url: `${Api.Prefix}/${id}` });
}

// 更新文件参数类型定义
export interface UpdateFileParams {
  fileName: string;
  description?: string;
  enabled: string;
  collaborative: string;
  collaborativeAuthType: string;
  collaborativeAuthIds: string[];
  docType: string; // 文档类型(DEPT-科室资料库,TOPIC-专题信息库,PRIVATE-个人知识库)
  objType: string; // 对象类型
}

// 更新文件
export function updateFile(id: string, params: UpdateFileParams) {
  return defHttp.put({ url: `${Api.Prefix}/${id}`, data: params });
}

// 更新文件夹参数类型定义
export interface UpdateFolderParams {
  id: string;
  fileName: string;
  description?: string;
  enabled: string;
  wartermark: string;
  viewCfg: string;
  downloadCfg: string;
  folderAdminUserIds: string[];
  docEditAuthIds: string[];
  docViewAuthIds: string[];
  docEditAuthType: string;
  docViewAuthType: string;
  deptId: string;
  parentId: string;
  // 文档类型(DEPT-科室资料库,TOPIC-专题信息库,PRIVATE-个人知识库)
  docType: string;
  // 对象类型，文件夹固定为FOLDER
  objType: string;
  // 知识库限制设置
  folderMaxSize?: number;
  attachMaxSize?: number;
  // TODO: 日后要改为选择框
  attachUploadType?: string;
}

// 更新文件夹
export function updateFolder(params: UpdateFolderParams) {
  return defHttp.put({ url: `${Api.Prefix}/${params.id}`, data: params });
}

// 删除知识库项目（文件夹或文件）
export function deleteKnowledgeItem(id: string) {
  return defHttp.delete({ url: `${Api.Prefix}/${id}` });
}

// 删除文档
export function deleteDocument(relationId: string) {
  return defHttp.delete({ url: '/api/pub/knowledgeDoc/' + relationId });
}

// 迁移/复制知识库项目（文件夹或文件）
export function moveKnowledgeItem(sourceId: string, targetId: string, opt: 'MOVE' | 'COPY', targetDeptId?: string) {
  const params: any = { opt };
  if (targetDeptId) {
    params.targetDeptId = targetDeptId;
  }
  return defHttp.post({ url: `${Api.Prefix}/move/${sourceId}/${targetId}`, params });
}

// 创建文档参数类型定义
export interface CreateDocumentParams {
  title: string;
  isTop: string;
  attachFileId: string;
  attachDownload: string;
  content: string;
  deptId: string;
  parentId: string;
  docType: string;
  objType: string;
  publishUser: string;
  publishUserId: string;
  publishDept: string;
  publishDeptId: string;
  // 上传附件的完整信息
  originalName?: string;
  fileName?: string;
  fileSize?: number;
  filePath?: string;
  filetype?: string;
}

// 创建文档
export function createDocument(params: CreateDocumentParams) {
  return defHttp.post({ url: '/api/pub/knowledgeDoc', data: params });
}

// 更新文档参数类型定义
export interface UpdateDocumentParams {
  title: string;
  isTop: string;
  attachFileId: string;
  attachFileName?: string;
  attachDownload: string;
  content: string;
  publishUser?: string;
  publishUserId?: string;
  publishDept?: string;
  publishDeptId?: string;
  // 上传附件的完整信息（如果有新上传）
  originalName?: string;
  fileName?: string;
  fileSize?: number;
  filePath?: string;
  filetype?: string;
}

// 获取文档详情
export function getDocumentDetail(relationId: string) {
  return defHttp.get({ url: '/api/pub/knowledgeDoc/' + relationId });
}

// 更新文档
export function updateDocument(relationId: string, params: UpdateDocumentParams) {
  return defHttp.put({ url: '/api/pub/knowledgeDoc/' + relationId, data: params });
}

// 收藏/取消收藏知识库项目（支持多选，多个ID用逗号分隔）
export function collectKnowledgeItem(ids: string | string[]) {
  const idStr = Array.isArray(ids) ? ids.join(',') : ids;
  return defHttp.get({ url: `${Api.Prefix}/collect/${idStr}` });
}

// 分享知识库项目（支持多选，多个ID用逗号分隔）
export function shareKnowledgeItem(ids: string | string[], data: { shareType: string; shareIds?: string[] }) {
  const idStr = Array.isArray(ids) ? ids.join(',') : ids;
  return defHttp.post({ url: `${Api.Prefix}/share/${idStr}`, data });
}

// 记录知识库浏览日志
export function recordKnowledgeView(id: string) {
  return defHttp.put({ url: `${Api.Prefix}/view-log/${id}` });
}

// 下载知识库文件
export function downloadKnowledgeFile(fileId: string) {
  return defHttp.get(
    {
      url: `/api/common/upload/${fileId}`,
      responseType: 'blob',
    },
    {
      isTransformResponse: false,
    },
  );
}
