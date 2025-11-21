import { defHttp } from '/@/utils/http/axios';

export enum Api {
  GetGroupList = '/hr/attendance/config/group/list',
  GetGroupDetail = '/hr/attendance/config/group',
  CreateGroup = '/hr/attendance/config/group',
  UpdateGroup = '/hr/attendance/config/group',
  GetMemberList = '/hr/attendance/config/group/member',
  AddMember = '/hr/attendance/config/group/member',
  DeleteMember = '/hr/attendance/config/group/member',
  GetTimeConfig = '/hr/attendance/config/time',
  UpdateTimeConfig = '/hr/attendance/config/time',
}

export interface GroupListParams {
  groupName?: string;
  pageSize?: number;
  currentPage?: number;
  sort?: string;
  sidx?: string;
  [key: string]: any;
}

export interface GroupItem {
  id?: string;
  groupName?: string;
  deptStr?: string;
  reportStr?: string;
  leaderStr?: string;
  isNursing?: number | string;
  enable?: number | string;
  hospitalArea?: string;
  deptList?: Array<{ deptId: string; deptName: string }>;
  reportList?: Array<{ userId: string; userName: string }>;
  leaderList?: Array<{ userId: string; userName: string }>;
  [key: string]: any;
}

export interface CreateGroupParams {
  groupName: string;
  deptList: Array<{ deptId: string; deptName: string }>;
  reportList: Array<{ userId: string; userName: string }>;
  leaderList: Array<{ userId: string; userName: string }>;
  enable: number | string;
  isNursing: number | string;
  hospitalArea: string;
  remark?: string;
}

export interface GroupListResult {
  list: GroupItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  } | null;
}

/**
 * 获取考勤组列表
 */
export function getGroupList(params: GroupListParams) {
  return defHttp.get<{ data: GroupListResult }>({
    url: Api.GetGroupList,
    params,
  });
}

/**
 * 获取考勤组详情
 */
export function getGroupDetail(groupId: string) {
  return defHttp.get<{ data: GroupItem }>({
    url: `${Api.GetGroupDetail}/${groupId}`,
  });
}

/**
 * 创建考勤组
 */
export function createGroup(params: CreateGroupParams) {
  return defHttp.post({
    url: Api.CreateGroup,
    data: params,
  });
}

/**
 * 更新考勤组
 */
export function updateGroup(groupId: string, params: CreateGroupParams) {
  return defHttp.put({
    url: `${Api.UpdateGroup}/${groupId}`,
    data: params,
  });
}

/**
 * 删除考勤组
 */
export function deleteGroup(groupId: string) {
  return defHttp.delete({
    url: `${Api.GetGroupDetail}/${groupId}`,
  });
}

export interface MemberItem {
  id?: string;
  userId?: string;
  userName?: string;
  deptName?: string;
  [key: string]: any;
}

export interface MemberListResult {
  list: MemberItem[];
  pagination: {
    currentPage: number;
    pageSize: number;
    total: number;
  } | null;
}

export interface AddMemberParams {
  userId: string;
  userName: string;
  deptId?: string;
  deptName?: string;
}

/**
 * 获取考勤组成员列表
 */
export function getMemberList(groupId: string, params?: any) {
  return defHttp.get<{ data: MemberListResult }>({
    url: `${Api.GetMemberList}/${groupId}`,
    params,
  });
}

/**
 * 添加考勤组成员
 */
export function addMember(groupId: string, members: AddMemberParams[]) {
  return defHttp.post({
    url: `${Api.AddMember}/${groupId}`,
    data: members,
  });
}

/**
 * 删除考勤组成员
 */
export function deleteMember(memberId: string) {
  return defHttp.delete({
    url: `${Api.DeleteMember}/${memberId}`,
  });
}

export interface TimeConfigParams {
  enable: number;
  startTimeType: number;
  startTimeDay: number;
  endTimeType: number;
  endTimeDay: number;
}

export interface TimeConfig {
  enable?: number;
  startTimeType?: number;
  startTimeDay?: number;
  endTimeType?: number;
  endTimeDay?: number;
}

/**
 * 获取考勤期限配置
 */
export function getTimeConfig() {
  return defHttp.get<{ data: TimeConfig }>({
    url: Api.GetTimeConfig,
  });
}

/**
 * 更新考勤期限配置
 */
export function updateTimeConfig(params: TimeConfigParams) {
  return defHttp.put({
    url: Api.UpdateTimeConfig,
    data: params,
  });
}
