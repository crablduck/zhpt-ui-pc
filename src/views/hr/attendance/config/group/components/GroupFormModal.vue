<template>
  <BasicModal @register="registerModal" :title="isEdit ? '编辑考勤组' : '新建考勤组'" :width="800" @ok="handleSubmit">
    <BasicForm @register="registerForm" />
  </BasicModal>

  <!-- 科室选择弹窗 -->
  <OrganizeMultiSelectModal ref="organizeModalRef" @select="handleOrganizeSelect" />

  <!-- 人员选择弹窗 -->
  <AdvancedUsersSelectModal @register="registerUsersSelect" @select="handleUserSelect" />
</template>

<script lang="ts" setup>
  import { ref, computed, h } from 'vue';
  import { Input } from 'ant-design-vue';
  import { BasicModal, useModal, useModalInner } from '/@/components/Modal';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { createGroup, updateGroup, getGroupDetail, CreateGroupParams } from '/@/api/hr/attendance';
  import { getUserInfoList } from '/@/api/permission/user';
  import OrganizeMultiSelectModal from '/@/views/permission/changeManage/components/OrganizeMultiSelectModal.vue';
  import AdvancedUsersSelectModal from '/@/views/system/knowledge/components/AdvancedUsersSelectModal.vue';

  const emit = defineEmits(['success']);

  const { createMessage } = useMessage();
  const [registerModal, { setModalProps, closeModal }] = useModalInner(init);
  const [registerUsersSelect, { openModal: openUsersSelectModal }] = useModal();

  const isEdit = ref(false);
  const currentGroupId = ref<string>('');
  const organizeModalRef = ref();
  const currentSelectType = ref<'report' | 'leader'>('report');

  const formSchemas: FormSchema[] = [
    {
      field: 'groupName',
      label: '考勤组名称',
      component: 'Input',
      componentProps: {
        placeholder: '请输入考勤组名称',
      },
      required: true,
    },
    {
      field: 'deptList',
      label: '对应人事科室',
      component: 'Input',
      render: ({ model }) => {
        const deptList = model.deptList || [];
        const displayText = deptList.length > 0 ? deptList.map((d: any) => d.deptName).join('、') : '';
        return h(Input, {
          value: displayText,
          placeholder: '请选择科室',
          readonly: true,
          allowClear: true,
          suffixIcon: 'ant-design:search-outlined',
          onClick: () => {
            const currentDeptList = getFieldsValue()?.deptList || [];
            organizeModalRef.value?.open(currentDeptList);
          },
          onClear: () => {
            setFieldsValue({ deptList: [] });
          },
        });
      },
      required: true,
    },
    {
      field: 'reportList',
      label: '考勤员',
      component: 'Input',
      render: ({ model }) => {
        const reportList = model.reportList || [];
        const displayText = reportList.length > 0 ? reportList.map((u: any) => u.userName).join('、') : '';
        return h(Input, {
          value: displayText,
          placeholder: '请选择考勤员',
          readonly: true,
          allowClear: true,
          suffixIcon: 'ant-design:user-outlined',
          onClick: () => {
            currentSelectType.value = 'report';
            const currentReportList = getFieldsValue()?.reportList || [];
            const preSelectedIds = currentReportList.map((u: any) => u.userId);
            openUsersSelectModal(true, { preSelectedIds });
          },
          onClear: () => {
            setFieldsValue({ reportList: [] });
          },
        });
      },
      required: true,
    },
    {
      field: 'leaderList',
      label: '审核员',
      component: 'Input',
      render: ({ model }) => {
        const leaderList = model.leaderList || [];
        const displayText = leaderList.length > 0 ? leaderList.map((u: any) => u.userName).join('、') : '';
        return h(Input, {
          value: displayText,
          placeholder: '请选择审核员',
          readonly: true,
          allowClear: true,
          suffixIcon: 'ant-design:user-outlined',
          onClick: () => {
            currentSelectType.value = 'leader';
            const currentLeaderList = getFieldsValue()?.leaderList || [];
            const preSelectedIds = currentLeaderList.map((u: any) => u.userId);
            openUsersSelectModal(true, { preSelectedIds });
          },
          onClear: () => {
            setFieldsValue({ leaderList: [] });
          },
        });
      },
      required: true,
    },
    {
      field: 'enable',
      label: '是否有效',
      component: 'Radio',
      componentProps: {
        options: [
          { fullName: '启用', id: 1 },
          { fullName: '禁用', id: 0 },
        ],
      },
      required: true,
    },
    {
      field: 'isNursing',
      label: '是否护理',
      component: 'Radio',
      componentProps: {
        options: [
          { fullName: '是', id: 1 },
          { fullName: '否', id: 0 },
        ],
      },
      required: true,
    },
    {
      field: 'hospitalArea',
      label: '所属院区',
      component: 'Radio',
      componentProps: {
        options: [
          { fullName: '分院', id: '分院' },
          { fullName: '东院', id: '东院' },
        ],
      },
      required: true,
    },
    {
      field: 'remark',
      label: '备注',
      component: 'Textarea',
      componentProps: {
        placeholder: '请输入备注',
        rows: 4,
        maxLength: 500,
        showCount: true,
      },
    },
  ];

  const [registerForm, { getFieldsValue, setFieldsValue, resetFields, validate }] = useForm({
    labelWidth: 120,
    schemas: formSchemas,
    showActionButtonGroup: false,
    baseColProps: { span: 24 },
  });

  // 处理科室选择
  function handleOrganizeSelect(organizes: any[]) {
    const deptList = organizes.map(org => ({
      deptId: org.id,
      deptName: org.fullName,
    }));
    setFieldsValue({ deptList });
  }

  // 处理人员选择
  function handleUserSelect(users: any[]) {
    const userList = users.map(user => ({
      userId: user.id,
      userName: user.fullName,
    }));
    if (currentSelectType.value === 'report') {
      setFieldsValue({ reportList: userList });
    } else {
      setFieldsValue({ leaderList: userList });
    }
  }

  // 初始化
  async function init(data?: { id?: string }) {
    isEdit.value = !!data?.id;
    currentGroupId.value = data?.id || '';

    // 重置表单
    await resetFields();

    if (isEdit.value && currentGroupId.value) {
      // 编辑模式，加载详情
      setModalProps({ confirmLoading: true });
      try {
        const res = await getGroupDetail(currentGroupId.value);
        const detail = res.data;

        // 处理科室回填
        let deptList: Array<{ deptId: string; deptName: string }> = [];
        if (detail.deptList && Array.isArray(detail.deptList)) {
          deptList = detail.deptList;
        } else if (detail.deptIds && Array.isArray(detail.deptIds)) {
          // 如果接口返回的是ID数组，需要调用接口获取详情
          // 这里假设接口返回的是完整的 deptList，如果不是需要额外处理
          deptList = detail.deptIds.map((id: string) => ({ deptId: id, deptName: '' }));
        }

        // 处理考勤员回填 - 需要调用接口获取用户信息
        let reportList: Array<{ userId: string; userName: string }> = [];
        if (detail.reportList && Array.isArray(detail.reportList)) {
          reportList = detail.reportList;
        } else if (detail.reportIds && Array.isArray(detail.reportIds)) {
          try {
            const userRes = await getUserInfoList(detail.reportIds);
            if (userRes.data && userRes.data.list) {
              reportList = userRes.data.list.map((user: any) => ({
                userId: user.id,
                userName: user.fullName || user.realName,
              }));
            }
          } catch (error) {
            console.error('加载考勤员信息失败:', error);
          }
        }

        // 处理审核员回填 - 需要调用接口获取用户信息
        let leaderList: Array<{ userId: string; userName: string }> = [];
        if (detail.leaderList && Array.isArray(detail.leaderList)) {
          leaderList = detail.leaderList;
        } else if (detail.leaderIds && Array.isArray(detail.leaderIds)) {
          try {
            const userRes = await getUserInfoList(detail.leaderIds);
            if (userRes.data && userRes.data.list) {
              leaderList = userRes.data.list.map((user: any) => ({
                userId: user.id,
                userName: user.fullName || user.realName,
              }));
            }
          } catch (error) {
            console.error('加载审核员信息失败:', error);
          }
        }

        // 设置表单值
        setFieldsValue({
          groupName: detail.groupName || '',
          deptList,
          reportList,
          leaderList,
          enable: detail.enable !== undefined ? Number(detail.enable) : 1,
          isNursing: detail.isNursing !== undefined ? Number(detail.isNursing) : 0,
          hospitalArea: detail.hospitalArea || '分院',
          remark: detail.remark || '',
        });
      } catch (error) {
        console.error('加载考勤组详情失败:', error);
        createMessage.error('加载考勤组详情失败');
      } finally {
        setModalProps({ confirmLoading: false });
      }
    } else {
      // 新建模式，设置默认值
      setFieldsValue({
        enable: 1,
        isNursing: 0,
        hospitalArea: '分院',
        deptList: [],
        reportList: [],
        leaderList: [],
        remark: '',
      });
    }
  }

  // 提交表单
  async function handleSubmit() {
    try {
      const values = await validate();
      if (!values) return;

      const params: CreateGroupParams = {
        groupName: values.groupName,
        deptList: values.deptList || [],
        reportList: values.reportList || [],
        leaderList: values.leaderList || [],
        enable: Number(values.enable),
        isNursing: Number(values.isNursing),
        hospitalArea: values.hospitalArea,
        remark: values.remark || '',
      };

      setModalProps({ confirmLoading: true });

      if (isEdit.value) {
        await updateGroup(currentGroupId.value, params);
        createMessage.success('编辑成功！');
      } else {
        await createGroup(params);
        createMessage.success('创建成功！');
      }

      closeModal();
      emit('success');
    } catch (error) {
      console.error('提交失败:', error);
      createMessage.error(isEdit.value ? '编辑失败，请重试' : '创建失败，请重试');
    } finally {
      setModalProps({ confirmLoading: false });
    }
  }
</script>
