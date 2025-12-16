import type { AppRouteRecordRaw } from '/@/router/types';
import { t } from '/@/hooks/web/useI18n';
import { REDIRECT_NAME, LAYOUT, EXCEPTION_COMPONENT, PAGE_NOT_FOUND_NAME } from '/@/router/constant';

// 404 on a page
export const PAGE_NOT_FOUND_ROUTE: AppRouteRecordRaw = {
  path: '/:path(.*)*',
  name: PAGE_NOT_FOUND_NAME,
  component: LAYOUT,
  meta: {
    title: 'ErrorPage',
    hideBreadcrumb: true,
    hideMenu: true,
  },
  children: [
    {
      path: '/:path(.*)*',
      name: 'PageNotFoundChild',
      component: EXCEPTION_COMPONENT,
      meta: {
        title: '',
        hideBreadcrumb: true,
        hideMenu: true,
      },
    },
  ],
};

export const REDIRECT_ROUTE: AppRouteRecordRaw = {
  path: '/redirect',
  component: LAYOUT,
  name: 'RedirectTo',
  meta: {
    title: REDIRECT_NAME,
    hideBreadcrumb: true,
    hideMenu: true,
  },
  children: [
    {
      path: '/redirect/:path(.*)/:_redirect_type(.*)/:_origin_params(.*)?',
      name: REDIRECT_NAME,
      component: () => import('/@/views/basic/redirect/index.vue'),
      meta: {
        title: REDIRECT_NAME,
        hideBreadcrumb: true,
      },
    },
  ],
};

export const ERROR_LOG_ROUTE: AppRouteRecordRaw = {
  path: '/error-log',
  name: 'ErrorLog',
  component: LAYOUT,
  redirect: '/error-log/list',
  meta: {
    title: 'ErrorLog',
    hideBreadcrumb: true,
    hideChildrenInMenu: true,
  },
  children: [
    {
      path: 'list',
      name: 'ErrorLogList',
      component: () => import('/@/views/basic/error-log/index.vue'),
      meta: {
        title: t('routes.basic.errorLogList'),
        hideBreadcrumb: true,
        currentActiveMenu: '/error-log',
      },
    },
  ],
};
export const COMMON_ROUTE: AppRouteRecordRaw = {
  path: '/common-route',
  name: 'commonRoute',
  component: LAYOUT,
  redirect: '/home',
  meta: {
    title: 'commonRoute',
    hideBreadcrumb: true,
    hideChildrenInMenu: true,
  },
  children: [
    {
      path: '/home',
      component: () => import('/@/views/basic/home/index.vue'),
      name: 'home',
      meta: {
        title: 'routes.basic.home',
        defaultTitle: '首页',
        icon: 'icon-zhpt icon-zhpt-nav-home',
        affix: true,
      },
    },
    {
      path: '/messageRecord',
      component: () => import('/@/views/basic/messageRecord/index.vue'),
      name: 'messageRecord',
      meta: {
        title: 'routes.basic.messageRecord',
        defaultTitle: '站内消息',
        icon: 'icon-zhpt icon-zhpt-sysNotice',
      },
    },
    {
      path: '/profile',
      component: () => import('/@/views/basic/profile/index.vue'),
      name: 'profile',
      meta: {
        title: 'routes.basic.profile',
        defaultTitle: '个人信息',
        icon: 'icon-zhpt icon-zhpt-user',
      },
    },
    {
      path: '/externalLink',
      component: () => import('/@/views/common/externalLink/index.vue'),
      name: 'externalLink',
      meta: {
        title: 'routes.basic.externalLink',
        defaultTitle: '链接',
        icon: 'icon-zhpt icon-zhpt-generator-link',
      },
    },
    {
      path: '/workFlowDetail',
      component: () => import('/@/views/workFlow/workFlowDetail/index.vue'),
      name: 'workFlowDetail',
      meta: {
        title: 'routes.basic.workFlowDetail',
        defaultTitle: '流程详情',
        icon: 'icon-zhpt icon-zhpt-workFlow',
      },
    },
    {
      path: '/emailDetail',
      component: () => import('/@/views/extend/email/DetailPage.vue'),
      name: 'emailDetail',
      meta: {
        title: 'routes.basic.emailDetail',
        defaultTitle: '查看邮件',
        icon: 'icon-zhpt icon-zhpt-emailExample',
      },
    },
    {
      path: '/previewModel',
      component: () => import('/@/views/common/dynamicModel/index.vue'),
      name: 'previewModel',
      meta: {
        title: 'routes.basic.previewModel',
        defaultTitle: '功能预览',
        icon: 'icon-zhpt icon-zhpt-btn-preview',
      },
    },
    {
      path: '/system/knowledge',
      component: () => import('/@/views/system/knowledge/index.vue'),
      name: 'systemKnowledge',
      meta: {
        title: 'routes.system.knowledge',
        defaultTitle: '知识库',
        icon: 'icon-zhpt icon-zhpt-knowledge',
      },
    },
    {
      path: '/pub/mail',
      component: () => import('/@/views/pub/mail/index.vue'),
      name: 'pubMail',
      meta: {
        title: 'routes.pub.mail',
        defaultTitle: '电子邮箱',
        icon: 'icon-zhpt icon-zhpt-emailExample',
      },
    },
    {
      path: '/pub/mail/attachment',
      component: () => import('/@/views/pub/mail/AttachmentManage.vue'),
      name: 'pubMailAttachment',
      meta: {
        title: 'routes.pub.mailAttachment',
        defaultTitle: '附件管理',
        icon: 'icon-zhpt icon-zhpt-btn-download',
      },
    },
    {
      path: '/permission/deptAttach',
      component: () => import('/@/views/permission/deptAttach/index.vue'),
      name: 'permissionDeptAttach',
      meta: {
        title: 'routes.permission.deptAttach',
        defaultTitle: '科室附件管理',
        icon: 'icon-zhpt icon-zhpt-btn-download',
      },
    },
    {
      path: '/permission/changeManage',
      component: () => import('/@/views/permission/changeManage/index.vue'),
      name: 'permissionChangeManage',
      meta: {
        title: 'routes.permission.changeManage',
        defaultTitle: '科室变更管理',
        icon: 'icon-zhpt icon-zhpt-btn-edit',
      },
    },
    {
      path: '/permission/attendanceReport',
      component: () => import('/@/views/permission/attendanceReport/index.vue'),
      name: 'permissionAttendanceReport',
      meta: {
        title: 'routes.permission.attendanceReport',
        defaultTitle: '考勤上报',
        icon: 'icon-zhpt icon-zhpt-btn-edit',
      },
    },
    {
      path: '/permission/attendanceMonthly',
      component: () => import('/@/views/permission/attendanceMonthly/index.vue'),
      name: 'permissionAttendanceMonthly',
      meta: {
        title: 'routes.permission.attendanceMonthly',
        defaultTitle: '考勤月报',
        icon: 'icon-zhpt icon-zhpt-btn-edit',
      },
    },
    {
      path: '/hr/attendance/config/group',
      component: () => import('/@/views/hr/attendance/config/group/index.vue'),
      name: 'hrAttendanceGroupConfig',
      meta: {
        title: 'routes.hr.attendanceGroupConfig',
        defaultTitle: '考勤组配置',
        icon: 'icon-zhpt icon-zhpt-btn-edit',
      },
    },
    {
      path: '/hr/attendance/config/time',
      component: () => import('/@/views/hr/attendance/config/time/index.vue'),
      name: 'hrAttendanceTimeConfig',
      meta: {
        title: 'routes.hr.attendanceTimeConfig',
        defaultTitle: '考勤期限配置',
        icon: 'icon-zhpt icon-zhpt-btn-edit',
      },
    },
    {
      path: '/pub/attendance/yearLeave',
      component: () => import('/@/views/pub/attendance/year/index.vue'),
      name: 'pubAttendanceYearLeave',
      meta: {
        title: 'routes.pub.attendance-yearLeave',
        defaultTitle: '职工休假管理',
        icon: 'icon-zhpt icon-zhpt-btn-edit',
      },
    },
  ],
};
