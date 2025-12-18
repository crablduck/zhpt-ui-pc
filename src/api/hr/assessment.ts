import { defHttp } from '/@/utils/http/axios';

export enum Api {
  GetPageList = '/api/hr/assessment/config/getPageList',
  GetDetail = '/api/hr/assessment/config',
  Create = '/api/hr/assessment/config',
  Update = '/api/hr/assessment/config',
  Delete = '/api/hr/assessment/config',
  // 配额配置相关
  ConfigItemGetListWithLastYear = '/api/hr/assessment/config-item/getListWithLastYear',
  ConfigItemBatchSave = '/api/hr/assessment/config-item/batchSave',
  // 考评科室相关
  DeptpoolGetPageList = '/api/hr/assessment/deptpool/getPageList',
  DeptpoolGetDetail = '/api/hr/assessment/deptpool/getDetail',
  DeptpoolCreate = '/api/hr/assessment/deptpool/create',
  DeptpoolUpdate = '/api/hr/assessment/deptpool/update',
  DeptpoolDelete = '/api/hr/assessment/deptpool/delete',
  DeptpoolSmartAnalysis = '/api/hr/assessment/deptpool/smartAnalysis',
  DeptpoolBatchAdjust = '/api/hr/assessment/deptpool/batchAdjust',
  DeptpoolIgnoreAnalysis = '/api/hr/assessment/deptpool/ignoreAnalysis',
  // 年度考核主表（个人上报）
  AssessmentMainPage = '/api/hr/assessment/main/page',
  AssessmentMainDetail = '/api/hr/assessment/main/detail',
  AssessmentMainSimple = '/api/hr/assessment/main',
  AssessmentMainSave = '/api/hr/assessment/main/save',
  AssessmentMainDelete = '/api/hr/assessment/main/delete',
  AssessmentMainWithdraw = '/api/hr/assessment/main/withdraw',
  AssessmentMainExcludeUser = '/api/hr/assessment/main/excludeUser',
  AssessmentMainDeptPoolPersonList = '/api/hr/assessment/main/deptPoolPersonList',
  // 科室审核相关
  AuditGetPageList = '/api/hr/assessment/audit/getPageList',
  AuditGetPersonPageList = '/api/hr/assessment/audit/getPersonPageList',
  AuditGetPersonAllInfo = '/api/hr/assessment/audit/getPersonAllInfo',
  AuditGetListByAssessment = '/api/hr/assessment/audit/getListByAssessment',
  AuditGetOne = '/api/hr/assessment/audit/one',
  AuditDeptDetail = '/api/hr/assessment/audit/dept-detail',
  AuditGetDeptPreson = '/api/hr/assessment/audit/getDeptPreson',
  AuditCreate = '/api/hr/assessment/audit/create',
  AuditSubmit = '/api/hr/assessment/audit/submit',
  AuditReturn = '/api/hr/assessment/audit/return',
  AuditReturnDept = '/api/hr/assessment/audit/return/dept',
  AuditUpdatePersonScore = '/api/hr/assessment/audit/updatePersonScore',
  // 配额模板相关
  GetQuotasTemplateTreeByPersonInfo = '/api/hr/assessment/quotas-template/getTemplateTreeByPersonInfo',
  // 年度考核上报状态相关
  GetCurrentYearReportStatus = '/api/hr/assessment/config/getCurrentYearReportStatus',
}

export interface AssessmentConfigQuery {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  configId?: string;
  assessmentYear?: string;
  startTime?: string;
  endTime?: string;
  isCurrent?: number;
}

export interface AssessmentConfigListItem {
  id: string;
  assessmentYear: number;
  startTime: string;
  endTime: string;
  status: number;
  statusName: string;
  modifyTime: string;
  modifyUser: string;
  modifyUserName: string;
}

export interface AssessmentConfigDetail {
  id: string;
  assessmentYear: number;
  startTime: string;
  endTime: string;
  remark?: string;
  isCurrent: number;
  status: number;
  statusName: string;
  createTime: string;
  createUser: string;
  createUserName: string;
  modifyTime: string;
  modifyUser: string;
  modifyUserName: string;
}

export interface AssessmentConfigForm {
  id?: string;
  assessmentYear: string;
  startTime?: number;
  endTime?: number;
  auditDate?: number;
  status?: number;
}

export interface PageListResult {
  list: AssessmentConfigListItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

/**
 * 获取年度考核配置分页列表
 */
export function getAssessmentConfigPageList(params: AssessmentConfigQuery) {
  return defHttp.get<{ data: PageListResult }>({
    url: Api.GetPageList,
    params: params,
  });
}

/**
 * 获取年度考核配置详情
 */
export function getAssessmentConfigDetail(id: string) {
  return defHttp.get<{ data: AssessmentConfigDetail }>({
    url: `${Api.GetDetail}/${id}`,
  });
}

/**
 * 创建年度考核配置
 */
export function createAssessmentConfig(params: AssessmentConfigForm) {
  return defHttp.post({
    url: Api.Create,
    data: params,
  });
}

/**
 * 更新年度考核配置
 */
export function updateAssessmentConfig(id: string, params: AssessmentConfigForm) {
  return defHttp.put({
    url: `${Api.Update}/${id}`,
    data: params,
  });
}

/**
 * 删除年度考核配置
 */
export function deleteAssessmentConfig(id: string) {
  return defHttp.delete({
    url: `${Api.Delete}/${id}`,
  });
}

/**
 * 获取配额配置列表（包含前一年数据）
 */
export function getAssessmentConfigItemListWithLastYear(params: any) {
  return defHttp.post({
    url: Api.ConfigItemGetListWithLastYear,
    data: params,
  });
}

/**
 * 批量保存配额配置（创建/更新）
 */
export function saveAssessmentConfigItems(params: any) {
  return defHttp.post({
    url: Api.ConfigItemBatchSave,
    data: params,
  });
}

// ==================== 考评科室相关 ====================

export interface AssessmentDeptpoolQuery {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  deptPoolId?: string;
  assessmentYear?: number;
  deptName?: string;
  deptId?: string;
  deptType?: number;
  hasCheckGroup?: number;
  participantName?: string;
}

export interface AssessmentDeptpoolListItem {
  id: string;
  assessmentYear: number;
  deptName: string;
  deptId: string;
  deptType: number;
  deptTypeName: string;
  hasCheckGroup: number;
  hasCheckGroupName: string;
  deptMemberCount: number;
  checkGroupMemberCount: number;
  participantCount: number;
  nonParticipantCount: number;
  undeterminedGradeCount: number;
  notParticipatingCount: number;
  createTime: string;
  createUser: string;
  createUserName: string;
  modifyTime: string;
  modifyUser: string;
  modifyUserName: string;
}

export interface DeptpoolPageListResult {
  list: AssessmentDeptpoolListItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

/**
 * 获取考评科室分页列表
 */
export function getAssessmentDeptpoolPageList(params: AssessmentDeptpoolQuery) {
  return defHttp.get<{ data: DeptpoolPageListResult }>({
    url: Api.DeptpoolGetPageList,
    params: params,
  });
}

/**
 * 获取考评科室详情
 */
export function getAssessmentDeptpoolDetail(assessmentYear: number, id: string) {
  return defHttp.get({
    url: `${Api.DeptpoolGetDetail}/${assessmentYear}/${id}`,
  });
}

/**
 * 创建考评科室
 */
export function createAssessmentDeptpool(params: any) {
  return defHttp.post({
    url: Api.DeptpoolCreate,
    data: params,
  });
}

/**
 * 更新考评科室
 */
export function updateAssessmentDeptpool(id: string, params: any) {
  return defHttp.put({
    url: `${Api.DeptpoolUpdate}/${id}`,
    data: params,
  });
}

/**
 * 删除考评科室
 */
export function deleteAssessmentDeptpool(id: string) {
  return defHttp.delete({
    url: `${Api.DeptpoolDelete}/${id}`,
  });
}

// 智能分析结果项
export interface SmartAnalysisItem {
  deptpoolUserId?: string;
  staffNumber: string;
  realName: string;
  suggestedMethod: string;
  currentMethod: string;
  analysisBasis: string;
}

/**
 * 获取考评人员智能分析结果
 */
export function getAssessmentDeptpoolSmartAnalysis(assessmentYear: number, deptPoolId: string) {
  return defHttp.get<{ data: SmartAnalysisItem[] }>({
    url: `${Api.DeptpoolSmartAnalysis}/${assessmentYear}/${deptPoolId}`,
  });
}

/**
 * 批量调整考评方式
 */
export function batchAdjustAssessmentDeptpool(assessmentYear: number, deptPoolId: string) {
  return defHttp.post({
    url: `${Api.DeptpoolBatchAdjust}/${assessmentYear}/${deptPoolId}`,
  });
}

/**
 * 忽略智能分析结果
 */
export function ignoreAnalysisAssessmentDeptpool(deptpoolUserId: string) {
  return defHttp.post({
    url: `${Api.DeptpoolIgnoreAnalysis}/${deptpoolUserId}`,
  });
}

// ==================== 年度考核主表（个人上报） ====================

// 对应文档 HrYearAssessmentMainQuery
export interface AssessmentMainQuery {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  id?: string;
  assessmentYear?: string;
  userId?: string;
  deptPoolId?: string;
  deptId?: string;
  deptName?: string;
  reportStatus?: number;
  flowStatus?: number;
}

export interface AssessmentMainPageResult {
  list: any[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

/**
 * 获取年度考核主表分页列表
 */
export function getAssessmentMainPageList(params: AssessmentMainQuery) {
  return defHttp.get<{ data: AssessmentMainPageResult }>({
    url: Api.AssessmentMainPage,
    params: params,
  });
}

/**
 * 获取考评管理人员分页列表
 */
export function getAuditPersonPageList(params: any) {
  return defHttp.get({
    url: Api.AuditGetPersonPageList,
    params: params,
  });
}

/**
 * 获取考评人员详情（包含所有信息）
 */
export function getAuditPersonAllInfo(assessmentYear: number, assessmentId: string) {
  return defHttp.get({
    url: `${Api.AuditGetPersonAllInfo}/${assessmentYear}/${assessmentId}`,
  });
}

/**
 * 根据 userId 获取年度考核上报详情（包含 paperList 等）
 */
export function getAssessmentMainDetailByUser(assessmentYear: number, userId: string) {
  return defHttp.get({
    url: `${Api.AssessmentMainDetail}/${assessmentYear}/${userId}`,
  });
}

/**
 * 根据 userId 获取年度考核简单信息
 */
export function getAssessmentMainSimpleByUser(userId: string) {
  return defHttp.get({
    url: `${Api.AssessmentMainSimple}/${userId}`,
  });
}

/**
 * 获取当前年度考核上报状态
 */
export function getCurrentYearReportStatus() {
  return defHttp.get<{
    data: {
      assessmentYear: string | number;
      startTime: string;
      endTime: string;
    };
  }>({
    url: Api.GetCurrentYearReportStatus,
  });
}

/**
 * 新增或更新年度考核（个人上报）
 */
export function saveAssessmentMain(data: any) {
  return defHttp.post({
    url: Api.AssessmentMainSave,
    data,
  });
}

/**
 * 删除年度考核
 */
export function deleteAssessmentMain(id: string) {
  return defHttp.delete({
    url: `${Api.AssessmentMainDelete}/${id}`,
  });
}

/**
 * 撤回年度考核
 */
export function withdrawAssessmentMain(id: string) {
  return defHttp.post({
    url: `${Api.AssessmentMainWithdraw}/${id}`,
  });
}

// 不考评人员设置表单
export interface ExcludeUserForm {
  assessmentYear: number | string;
  realName: string;
  userId: string;
  notJoinType: string;
  notJoinReason: string;
  assessmentId: string;
  deptPoolId: string;
}

/**
 * 设置不考评人员
 */
export function excludeUser(params: ExcludeUserForm) {
  return defHttp.post({
    url: Api.AssessmentMainExcludeUser,
    data: params,
  });
}

// 科室参评人员列表项
export interface DeptPoolPersonListItem {
  id?: string;
  userId?: string;
  deptPoolId?: string;
  deptName?: string;
  assessmentYear?: number;
  staffNumber?: string;
  realName?: string;
  userPro?: string;
  userProName?: string;
  userType?: string;
  userTypeName?: string;
  titlesLevel?: string;
  titlesLevelName?: string;
  reportStatus?: number;
  reportStatusName?: string;
  reportTime?: string;
  flowStatus?: number;
  flowStatusName?: string;
  assessmentStatusName?: string;
  scoreLevel?: string;
  scoreLevelName?: string;
}

// 科室参评人员列表查询参数
export interface DeptPoolPersonListQuery {
  deptPoolId: string;
  staffNumber?: string;
  realName?: string;
  reportStatus?: number;
  pageSize?: number;
  currentPage?: number;
}

// 科室参评人员列表响应
export interface DeptPoolPersonListResult {
  list: DeptPoolPersonListItem[];
  pagination?: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

/**
 * 获取科室参评人员列表
 */
export function getDeptPoolPersonList(deptPoolId: string, params?: Omit<DeptPoolPersonListQuery, 'deptPoolId'>) {
  return defHttp.get<{ data: DeptPoolPersonListResult }>({
    url: Api.AssessmentMainDeptPoolPersonList,
    params: {
      deptPoolId,
      ...params,
    },
  });
}

// ==================== 科室审核相关 ====================

// 审批记录查询参数
export interface AssessmentAuditQuery {
  keyword?: string;
  pageSize?: number;
  sort?: string;
  sidx?: string;
  currentPage?: number;
  auditRole?: string;
  auditUser?: string;
  auditStatus?: number;
  assessmentYear?: number;
  flowStatus?: number;
  deptPoolId?: string;
  assessmentId?: string;
}

// 审批记录列表项
export interface AssessmentAuditListItem {
  assessmentId: string;
  auditRole: string;
  auditUser: string;
  auditAction: string;
  auditComment: string;
  deptPoolId: string;
  deptPoolName: string;
  assessmentYear: number;
  auditStatus: number;
  deptUserNumber: number;
  userNumber: number;
  notJoinUserCount: number;
  notEqualUserCount: number;
  planExcellentUserCount: number;
  excellentUserCount: number;
  unqualifiedUserCount: number;
  reportUserCount: number;
  notReportUserCount: number;
  evaluateUserCount: number;
  notEvaluateUserCount: number;
}

// 审批记录分页结果
export interface AssessmentAuditPageResult {
  list: AssessmentAuditListItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  };
}

// 审批时间轴记录
export interface AssessmentAuditVO {
  id: string;
  assessmentId: string;
  auditRole: string;
  auditUser: string;
  auditAction: string;
  auditComment: string;
  auditStatus: number;
  sortSeq: number;
  auditTime: string;
  createTime: string;
  createUser: string;
}

// 指标得分
export interface QuotascoreItem {
  id?: string;
  assessmentId?: string;
  quotasId: string;
  quotasName?: string;
  score: number;
  remark?: string;
}

// 人员评分数据
export interface AssessmentMemberVO {
  assessmentId: string;
  userId: string;
  staffNumber: string;
  realName: string;
  assessmentType: number;
  assessmentTypeName: string;
  theoreticalKnowledgeScore?: number;
  newTechAbilityScore?: number;
  problemSolvingScore?: number;
  workPerformanceScore?: number;
  businessScore: number;
  addScore?: number;
  professionalScore?: number;
  scoreLevel: string;
  scoreLevelName?: string;
  note?: string;
  workSummary?: string;
  isScored?: boolean;
  flowStatus?: number;
  quotascoreList?: QuotascoreItem[];
}

// 科室审核详情
export interface AssessmentAuditDetailVO {
  id: string;
  deptPoolId?: string;
  deptName: string;
  reviewerName?: string;
  reviewerId?: string;
  assessmentYear: number;
  flowStatus?: number;
  flowStatusName?: string;
  // 编内统计
  joinNunber: number | null;
  excellentNumber: number | null;
  realExcellentNumber: number | null;
  // 编外统计
  outJoinNunber: number | null;
  outExcellentNumber: number | null;
  outRealExcellentNumber: number | null;
  // 人员数据（按 Tab 索引分组）
  detailUserListMap: Record<string, any[]>;
  // 旧字段（兼容）
  internalExcellentIndicators?: Record<string, number>;
  externalExcellentIndicators?: Record<string, number>;
  membersByType?: Record<string, AssessmentMemberVO[]>;
  auditHistory?: any[];
}

// 创建审批记录表单（保存）
export interface AuditCreateForm {
  Id?: string;
  deptName: string;
  assessmentYear: number;
  joinNunber: number | null;
  excellentNumber: number | null;
  realExcellentNumber: number | null;
  outJoinNunber: number | null;
  outExcellentNumber: number | null;
  outRealExcellentNumber: number | null;
  detailUserListMap: Record<string, any[]>;
}

// 提交审核表单
export interface AuditSubmitForm {
  Id?: string;
  deptName: string;
  assessmentYear: number;
  joinNunber: number | null;
  excellentNumber: number | null;
  realExcellentNumber: number | null;
  outJoinNunber: number | null;
  outExcellentNumber: number | null;
  outRealExcellentNumber: number | null;
  detailUserListMap: Record<string, any[]>;
  deptPoolId: string;
  auditRole: string;
  auditUser: string;
  auditComment: string;
}

// 回退审核表单
export interface AuditReturnForm {
  deptPoolId: string;
  assessmentYear: number;
  auditRole: string;
  auditUser: string;
  auditComment: string;
  returnType: string;
  assessmentId?: string;
  targetFlowStatus: number;
}

// 部门回退审核表单
export interface AuditReturnDeptForm {
  deptPoolId: string;
  assessmentYear: string;
  auditRole: string;
  auditUser: string;
  auditComment: string;
}

/**
 * 获取审批记录分页列表
 */
export function getAssessmentAuditPageList(params: AssessmentAuditQuery) {
  return defHttp.get<{ data: AssessmentAuditPageResult }>({
    url: Api.AuditGetPageList,
    params,
  });
}

/**
 * 根据考核ID获取审批时间轴
 */
export function getAssessmentAuditListByAssessment(assessmentId: string) {
  return defHttp.get<{ data: AssessmentAuditVO[] }>({
    url: `${Api.AuditGetListByAssessment}/${assessmentId}`,
  });
}

/**
 * 查询某科室审核信息（查看审批意见）
 */
export function getAssessmentAuditOne(deptPoolId: string, assessmentYear: number) {
  return defHttp.get<{ data: AssessmentAuditVO[] }>({
    url: `${Api.AuditGetOne}/${deptPoolId}/${assessmentYear}`,
  });
}

/**
 * 获取科室审核详情（按考核类型分组）
 */
export function getAssessmentAuditDeptDetail(deptPoolId: string, assessmentYear: number) {
  return defHttp.get<{ data: AssessmentAuditDetailVO }>({
    url: `${Api.AuditDeptDetail}/${deptPoolId}/${assessmentYear}`,
  });
}

// 科室人员列表项
export interface DeptPersonListItem {
  assessmentId?: string;
  userId?: string;
  staffNumber: string;
  realName: string;
  appointDutyName: string;
  professionalScore: number | null;
  professionalLevel: string | null;
  businessScore: number | null;
  totalScore: number | null;
  scoreLevel: number | null;
  note: string | null;
}

// 科室人员列表响应
export interface DeptPersonListResult {
  deptUserList: DeptPersonListItem[];
}

/**
 * 获取科室人员列表
 */
export function getAssessmentAuditDeptPreson(deptPoolId: string, assessmentYear: number) {
  return defHttp.get<{ data: DeptPersonListResult }>({
    url: `${Api.AuditGetDeptPreson}/${deptPoolId}/${assessmentYear}`,
  });
}

/**
 * 创建审批记录
 */
export function createAssessmentAudit(params: AuditCreateForm) {
  return defHttp.post({
    url: Api.AuditCreate,
    data: params,
  });
}

/**
 * 提交审核
 */
export function submitAssessmentAudit(params: AuditSubmitForm) {
  return defHttp.post({
    url: Api.AuditSubmit,
    data: params,
  });
}

/**
 * 回退审核
 */
export function returnAssessmentAudit(params: AuditReturnForm) {
  return defHttp.post({
    url: Api.AuditReturn,
    data: params,
  });
}

/**
 * 部门回退审核
 */
export function returnAssessmentAuditDept(params: AuditReturnDeptForm) {
  return defHttp.post({
    url: Api.AuditReturnDept,
    data: params,
  });
}

/**
 * 更新人员考评分数
 */
export function updatePersonScore(params: any) {
  return defHttp.post({
    url: Api.AuditUpdatePersonScore,
    data: params,
  });
}

// ==================== 配额模板相关 ====================

/**
 * 根据人员信息获取配额模板树
 */
export interface GetQuotasTemplateTreeByPersonInfoParams {
  userPro: number | string;
  userType: number | string;
  titlesLevel: number | string;
}

export function getQuotasTemplateTreeByPersonInfo(params: GetQuotasTemplateTreeByPersonInfoParams) {
  return defHttp.get({
    url: Api.GetQuotasTemplateTreeByPersonInfo,
    params: params,
  });
}
