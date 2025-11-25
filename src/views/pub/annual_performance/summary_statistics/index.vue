<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-content">
      <BasicTable @register="registerTable">
        <template #toolbar>
          <a-button type="primary" @click="handleExport">
            导出
          </a-button>
        </template>
      </BasicTable>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { BasicTable, useTable, BasicColumn } from '/@/components/Table';
  import { FormSchema } from '/@/components/Form';
  import { message } from 'ant-design-vue';

  defineOptions({ name: 'SummaryStatisticsIndex' });

  // 搜索表单配置
  const yearOptions = [
    { fullName: '2025', id: 2025 },
    { fullName: '2024', id: 2024 },
    { fullName: '2023', id: 2023 },
  ];

  const genderOptions = [
    { fullName: '男', id: '男' },
    { fullName: '女', id: '女' },
  ];

  const departmentOptions = [
    { fullName: '见习', id: '见习' },
    { fullName: '九级职员', id: '九级职员' },
    { fullName: '医师', id: '医师' },
  ];

  const assessmentLevelOptions = [
    { fullName: '不定等次', id: '不定等次' },
    { fullName: '不参加考核', id: '不参加考核' },
    { fullName: '优秀', id: '优秀' },
    { fullName: '合格', id: '合格' },
    { fullName: '基本合格', id: '基本合格' },
    { fullName: '不合格', id: '不合格' },
  ];

  const searchSchemas: FormSchema[] = [
    {
      field: 'year',
      label: '年份',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: yearOptions,
        fieldNames: { label: 'fullName', value: 'id' },
        placeholder: '请选择年份',
      },
      defaultValue: yearOptions[0]?.id,
    },
    {
      field: 'employeeNo',
      label: '工号',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入工号',
      },
    },
    {
      field: 'name',
      label: '姓名',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入姓名',
      },
    },
    {
      field: 'gender',
      label: '性别',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: genderOptions,
        fieldNames: { label: 'fullName', value: 'id' },
        placeholder: '请选择性别',
        allowClear: true,
      },
    },
    {
      field: 'department',
      label: '科室',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: departmentOptions,
        fieldNames: { label: 'fullName', value: 'id' },
        placeholder: '请选择科室',
        allowClear: true,
      },
    },
    {
      field: 'position',
      label: '职务（职称）',
      component: 'Input',
      colProps: { span: 6 },
      componentProps: {
        placeholder: '请输入职务（职称）',
      },
    },
    {
      field: 'assessmentLevel',
      label: '考核档次',
      component: 'Select',
      colProps: { span: 6 },
      componentProps: {
        options: assessmentLevelOptions,
        fieldNames: { label: 'fullName', value: 'id' },
        placeholder: '请选择考核档次',
        allowClear: true,
      },
    },
  ];

  // 表格列定义
  const columns: BasicColumn[] = [
    {
      title: '序号',
      dataIndex: 'index',
      width: 80,
      align: 'center',
      customRender: ({ index }) => index + 1,
    },
    {
      title: '工号',
      dataIndex: 'employeeNo',
      width: 100,
      align: 'center',
    },
    {
      title: '姓名',
      dataIndex: 'name',
      width: 100,
      align: 'center',
    },
    {
      title: '性别',
      dataIndex: 'gender',
      width: 80,
      align: 'center',
    },
    {
      title: '科室',
      dataIndex: 'department',
      width: 150,
      align: 'center',
    },
    {
      title: '职务（职称）',
      dataIndex: 'position',
      width: 150,
      align: 'center',
    },
    {
      title: '考核档次',
      dataIndex: 'assessmentLevel',
      width: 120,
      align: 'center',
    },
    {
      title: '说明',
      dataIndex: 'remark',
      width: 250,
      align: 'left',
    },
  ];

  // 注册表格
  const [registerTable] = useTable({
    api: async (params) => {
      console.log('查询参数:', params);
      // TODO: 替换为实际接口
      return Promise.resolve({
        code: 200,
        msg: 'success',
        data: {
          list: [
            {
              id: '1',
              employeeNo: '2025',
              name: 'XXX',
              gender: '男',
              department: 'XXX',
              position: '见习',
              assessmentLevel: '不定等次',
              remark: '入职不满一年，不定等次',
            },
            {
              id: '2',
              employeeNo: '2025',
              name: 'XXX',
              gender: '女',
              department: 'XXX',
              position: '九级职员',
              assessmentLevel: '不参加考核',
              remark: 'XXX原因，不参加考核',
            },
            {
              id: '3',
              employeeNo: '2025',
              name: 'XXX',
              gender: '女',
              department: 'XXX',
              position: '医师',
              assessmentLevel: '优秀',
              remark: '年度表现优秀',
            },
          ],
          total: 3,
        },
      });
    },
    columns,
    useSearchForm: true,
    formConfig: {
      labelWidth: 80,
      schemas: searchSchemas,
      autoSubmitOnEnter: true,
      resetButtonOptions: {
        text: '重置',
      },
      submitButtonOptions: {
        text: '查询',
      },
    },
    showIndexColumn: false,
    bordered: true,
    showTableSetting: true,
    pagination: {
      pageSize: 10,
      current: 1,
    },
    immediate: true,
  });

  // 导出
  function handleExport() {
    console.log('导出数据');
    message.success('导出功能待实现');
  }
</script>

<style lang="less" scoped>
  // 使用全局样式
</style>
