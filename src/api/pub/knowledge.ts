import { defHttp } from '/@/utils/http/axios';

export enum Api {
  GetDocArchiveTree = '/api/pub/knowledge/doc-archive/tree',
  GetKnowledgeList = '/api/pub/knowledge',
}

export interface TreeNode {
  id: string;
  code: string;
  text: string;
  title: string;
  parentId: string;
  checkstate: number;
  showcheck: boolean;
  isexpand: boolean;
  complete: boolean;
  img: string;
  cssClass: string;
  hasChildren: boolean;
  ht: Record<string, any>;
  click: boolean;
  childNodes: TreeNode[];
}

export interface KnowledgeListParams {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  parentId?: string;
  docType?: string; // DEPT/TOPIC
  objType?: string; // FOLDER,FILE,DOC
  deptId?: string;
  publishDept?: string;
  publishUser?: string;
  createStartDate?: string;
  createEndDate?: string;
  updateStartDate?: string;
  updateEndDate?: string;
}

export interface KnowledgeItem {
  id: string;
  fileName: string; // 文件名
  objType: string; // FOLDER/FILE/DOC
  docType?: string;
  fileType?: string;
  fileTypeName?: string;
  fileSize?: number | null;
  parentId?: string;
  deptId?: string | null;
  description?: string | null;
  enabled?: string;
  viewTotal?: string;
  lastModifyTime?: string | null;
  lastModifyUser?: string | null;
  lastModifyUserId?: string | null;
  [key: string]: any;
}

export interface KnowledgeListResult {
  list: KnowledgeItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  } | null;
}

/**
 * 获取文档归档树
 * @param type 公文类型 DISPATCH/RECEIVE
 */
export function getDocArchiveTree(type: 'DISPATCH' | 'RECEIVE') {
  return defHttp.get<{ data: TreeNode[] }>({
    url: `${Api.GetDocArchiveTree}/${type}`,
  });
}

/**
 * 获取知识库列表
 */
export function getKnowledgeList(params: KnowledgeListParams) {
  return defHttp.get<{ data: KnowledgeListResult }>({
    url: Api.GetKnowledgeList,
    params,
  });
}

