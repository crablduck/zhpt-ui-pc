<template>
  <div class="zhpt-content-wrapper">
    <div class="zhpt-content-wrapper-center">
      <div class="zhpt-content-wrapper-content">
        <div class="attendance-report-container">
          <!-- 左侧表格区域 -->
          <div class="left-table-container">
            <BasicTable @register="registerTable">
              <template #tableTitle>
                <a-button type="primary" preIcon="icon-zhpt icon-zhpt-btn-add" @click="handleAdd">
                  {{ t('common.addText') }}
                </a-button>
              </template>
            </BasicTable>
          </div>

          <!-- 右侧详情区域（暂时不显示） -->
          <div class="right-detail-container" v-if="selectedRecord">
            <!-- 右侧内容待后续开发 -->
          </div>
        </div>
      </div>
    </div>

    <!-- 初始化表单弹窗 -->
    <BasicModal @register="registerInitModal" title="选择考勤组和日期" :width="600" @ok="handleInitSubmit" :maskClosable="false" :closable="false">
      <BasicForm @register="registerInitForm" />
    </BasicModal>
  </div>
</template>

<script lang="ts" setup>
  import { ref, onMounted } from 'vue';
  import { BasicTable, useTable, BasicColumn } from '/@/components/Table';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useTabs } from '/@/hooks/web/useTabs';
  import { getAttendanceList, getMemberList } from '/@/api/hr/attendance';

  defineOptions({ name: 'permission-attendance-report' });

  const { createMessage } = useMessage();
  const { t } = useI18n();
  const { setTitle } = useTabs();

  // 选中的记录
  const selectedRecord = ref<any>(null);

  // 考勤组列表缓存
  const groupList = ref<any[]>([]);

  // 初始化表单弹窗
  const [registerInitModal, { setModalProps, openModal, closeModal }] = useModalInner();
  const [registerInitForm, { getFieldsValue, validate }] = useForm({
    labelWidth: 120,
    schemas: getInitFormSchemas(),
    showActionButtonGroup: false,
    baseColProps: { span: 24 },
  });

  // 初始化表单配置
  function getInitFormSchemas(): FormSchema[] {
    return [
      {
        field: 'groupId',
        label: '考勤组',
        component: 'ApiSelect',
        componentProps: {
          api: async () => {
            try {
              const res = await getAttendanceList();
              if (res.data && res.data.list) {
                groupList.value = res.data.list;
                return res.data.list.map((item: any) => ({
                  label: item.groupName,
                  value: item.id,
                }));
              }
              return [];
            } catch (error) {
              console.error('获取考勤组列表失败:', error);
              return [];
            }
          },
          placeholder: '请选择考勤组',
        },
        required: true,
      },
      {
        field: 'attendanceDate',
        label: '考勤日期',
        component: 'DatePicker',
        componentProps: {
          picker: 'month',
          format: 'YYYY-MM',
          valueFormat: 'YYYY-MM',
          placeholder: '请选择考勤年月',
        },
        required: true,
      },
    ];
  }

  // 处理初始化表单提交
  async function handleInitSubmit() {
    try {
      const values = await validate();
      if (!values) return;

      const { groupId, attendanceDate } = values;

      // 从缓存中找到对应的考勤组信息
      const selectedGroup = groupList.value.find((item: any) => item.id === groupId);
      if (!selectedGroup) {
        createMessage.error('未找到选中的考勤组信息');
        return;
      }

      const groupName = selectedGroup.groupName;
      const finalGroupId = selectedGroup.id;

      console.log('选中的考勤组信息:', {
        groupName,
        groupId: finalGroupId,
        attendanceDate,
      });

      setModalProps({ confirmLoading: true });

      // 调用接口获取成员列表
      try {
        const res = await getMemberList(finalGroupId);
        console.log('获取成员列表返回:', res);
        // 接口返回数据待确认，先打印出来
        createMessage.success('初始化成功！');
        closeModal();
      } catch (error) {
        console.error('获取成员列表失败:', error);
        createMessage.error('获取成员列表失败，请重试');
      }
    } catch (error) {
      console.error('提交失败:', error);
    } finally {
      setModalProps({ confirmLoading: false });
    }
  }

  // 表格列配置（暂时写死）
  const columns: BasicColumn[] = [
    {
      title: '序号',
      dataIndex: 'index',
      width: 80,
      align: 'center',
      customRender: ({ index }) => index + 1,
    },
    {
      title: '姓名',
      dataIndex: 'name',
      width: 120,
      align: 'center',
    },
    {
      title: '质控',
      dataIndex: 'quality',
      width: 100,
      align: 'center',
    },
    {
      title: '工作量',
      dataIndex: 'workload',
      width: 100,
      align: 'center',
    },
    {
      title: '人员类别',
      dataIndex: 'category',
      width: 120,
      align: 'center',
    },
    {
      title: '出勤情况',
      dataIndex: 'attendanceStatus',
      width: 120,
      align: 'center',
    },
    {
      title: '出勤天数',
      dataIndex: 'attendanceDays',
      width: 120,
      align: 'center',
    },
    {
      title: '请假情况',
      dataIndex: 'leaveStatus',
      width: 150,
      align: 'center',
    },
    {
      title: '出勤情况2',
      dataIndex: 'attendanceStatus2',
      width: 120,
      align: 'center',
    },
    {
      title: '备注',
      dataIndex: 'remark',
      ellipsis: true,
    },
  ];

  // 表格配置（暂时写死数据）
  const [registerTable, { reload }] = useTable({
    api: async () => {
      // 暂时返回空数据
      return {
        list: [],
        pagination: {
          currentPage: 1,
          pageSize: 10,
          total: 0,
        },
      };
    },
    columns,
    useSearchForm: false,
    rowSelection: {
      type: 'radio',
      onChange: (keys: string[], rows: any[]) => {
        if (rows && rows.length > 0) {
          selectedRecord.value = rows[0];
        } else {
          selectedRecord.value = null;
        }
      },
    },
    actionColumn: false,
  });

  // 新增按钮（暂时写死）
  function handleAdd() {
    createMessage.info('新增功能待开发');
  }

  // 组件挂载时设置标题并打开初始化弹窗
  onMounted(() => {
    setTitle('考勤上报');
    // 延迟打开弹窗，确保组件已渲染
    setTimeout(() => {
      openModal();
    }, 100);
  });
</script>

<style lang="less" scoped>
  .zhpt-content-wrapper {
    overflow: hidden;
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .zhpt-content-wrapper-center {
    flex: 1;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .zhpt-content-wrapper-content {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    min-height: 0;
  }

  .attendance-report-container {
    flex: 1;
    display: flex;
    gap: 16px;
    min-height: 0;
    overflow: hidden;
  }

  .left-table-container {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .right-detail-container {
    width: 400px;
    flex-shrink: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border-left: 1px solid #e8e8e8;
    padding-left: 16px;
  }
</style>
