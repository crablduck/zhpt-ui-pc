import { defHttp } from '/@/utils/http/axios';
import { getToken } from '/@/utils/auth';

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
  // 文档类型(DEPT-科室资料库,TOPIC-专题信息库)
  docType: string;
  // 对象类型，文件夹固定为FOLDER
  objType: string;
}

// 获取知识库文件列表
export function getKnowledgeList(params: KnowledgeListParams) {
  return defHttp.get({ url: Api.Prefix, data: params });
}

// 获取知识库文件树形结构
export function getKnowledgeTree(parentId: string, deptId: string) {
  return defHttp.get({
    url: `${Api.Prefix}/tree/${parentId}`,
    data: {
      pageSize: 100,
      currentPage: 1,
      deptId: deptId,
    },
  });
}

// 创建文件夹
export function createFolder(params: CreateFolderParams) {
  return defHttp.post({ url: Api.Prefix, data: params });
}

// 上传文件接口
export function uploadFile(file: File) {
  return defHttp.uploadFile(
    {
      url: '/dev/api/common/upload',
      headers: {
        Authorization: getToken() as string,
      },
    },
    {
      file: file,
      name: 'file',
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
  // 文档类型(DEPT-科室资料库,TOPIC-专题信息库)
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
