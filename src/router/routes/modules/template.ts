// 模板管理路由配置
export default {
  path: '/system/template',
  name: 'TemplateManagement',
  component: () => import('/@/views/system/template/index.vue'),
  meta: {
    title: '模板管理',
    icon: 'ant-design:file-text-outlined',
  },
};
