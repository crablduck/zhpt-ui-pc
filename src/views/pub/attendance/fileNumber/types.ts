// 文件字设置相关类型定义

export interface FileNumberRecord {
  id: string; // 主键ID
  keyName: string; // 文件字名称
  docClassType: string; // 应用范围：1表示行政,2表示党委,3表示纪委
  status: number | string; // 是否有效：0-禁用, 1-启用
  userYear: string; // 是否使用年度
  flowSeq: string; // 流水号(表示从第几开始)
  flowSeqDigit: string; // 流水号位数
  flowFormat: string; // 流水号格式
  maxYear: string; // 当前最高年度
  maxSeq: string; // 当前最大流水号
  deptId: string; // 科室ID
  deptName: string; // 科室名称
  agencyUnit: string; // 机关单位
  keySort: string; // 排序序号
  meetingSummary: string; // 是否会议纪要
  creatorUserId: string; // 创建人ID
  creatorTime: string; // 创建时间
  lastModifyUserId: string; // 最后修改人ID
  lastModifyTime: string; // 最后修改时间
}

export interface FileNumberFormData {
  id?: string; // 主键ID
  keyName: string; // 文件字名称
  docClassType: string; // 应用范围：1表示行政,2表示党委,3表示纪委
  deptId: string; // 使用部门ID
  status: number; // 是否有效：0-禁用, 1-启用
  userYear: string; // 是否使用年度
  flowSeq: string; // 流水号(表示从第几开始)
  flowSeqDigit: string; // 流水号位数
  flowFormat: string; // 流水号格式
  maxYear?: string; // 当前最高年度
  maxSeq?: string; // 当前最大流水号
  deptName?: string; // 科室名称
  agencyUnit?: string; // 机关单位
  keySort?: string; // 排序序号
  meetingSummary?: string; // 是否会议纪要
}

export interface SearchFormData {
  keyword?: string; // 关键词搜索
  id?: string; // 主键ID
  keyName?: string; // 文件字名称
  docClassType?: string; // 应用范围
  status?: number; // 是否有效
  creatorUserId?: string; // 创建人ID
  creatorUserName?: string; // 创建人
  lastModifyUserId?: string; // 最后修改人ID
  lastModifyUserName?: string; // 最后修改人
  startTime?: string; // 开始时间
  endTime?: string; // 结束时间
  currentPage?: number; // 当前页
  pageSize?: number; // 页面大小
  sort?: string; // 排序字段
  sidx?: string; // 排序方向
}

/**
 * 应用范围字典编码
 */
export const DOC_CLASS_TYPE_DICT_CODE = 'OaDocClassType';

/**
 * 是否有效字典编码
 */
export const ENABLE_OR_DISABLE_DICT_CODE = 'enableOrDisable';