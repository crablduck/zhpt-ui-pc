<template>
  <BasicPopup v-bind="$attrs" @register="registerPopup" :title="getTitle" showOkBtn @ok="handleSubmit">
    <a-alert :message="getDefaultPassword" type="warning" showIcon class="!mx-20px" />
    <BasicForm @register="registerForm" class="!px-30px" />
  </BasicPopup>
</template>
<script lang="ts" setup>
  import { createUser, updateUser, getUserInfo } from '/@/api/permission/user';
  import { getPositionByOrganize } from '/@/api/permission/position';
  import { getRoleByOrganize } from '/@/api/permission/role';
  import { getAllDepartmentTree } from '/@/api/permission/organize';
  import { ref, unref, computed } from 'vue';
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { BasicForm, useForm, FormSchema } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useBaseStore } from '/@/store/modules/base';
  import formValidate from '/@/utils/formValidate';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useAppStore } from '/@/store/modules/app';
  const appStore = useAppStore();

  const emit = defineEmits(['register', 'reload']);
  const { createMessage } = useMessage();
  const { t } = useI18n();
  const baseStore = useBaseStore();
  const schemas: FormSchema[] = [
    {
      field: 'groupTitleField1',
      label: '',
      component: 'GroupTitle',
      componentProps: { content: '账户信息' },
      colProps: { sm: 24, span: 24 },
    },
    {
      field: 'account',
      label: '账户',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 50 },
      rules: [
        { required: true, trigger: 'blur', message: '必填' },
        { validator: formValidate('fullName', '不能含有特殊符号'), trigger: 'blur' },
      ],
    },
    {
      field: 'staffNumber',
      label: '工号',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 50 },
      rules: [
        { required: true, trigger: 'blur', message: '必填' }
      ],
    },
    {
      field: 'realName',
      label: '姓名',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 50 },
      rules: [
        { required: true, trigger: 'blur', message: '必填' },
        { validator: formValidate('fullName', '不能含有特殊符号'), trigger: 'blur' },
      ],
    },
    {
      field: 'realNamePym',
      label: '拼音码',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 50 }
    },
    {
      field: 'gender',
      label: '性别',
      component: 'Select',
      componentProps: { placeholder: '请选择', fieldNames: { value: 'enCode' }, showSearch: true },
      rules: [{ required: true, trigger: 'blur', message: '必填' }],
    },
    {
      field: 'managerId',
      label: '直属主管',
      component: 'UserSelect',
      componentProps: { placeholder: '请选择' },
    },
    {
      field: 'email',
      label: '电子邮箱',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 50 },
    },
    {
      field: 'organizeIdTree',
      label: '所属组织',
      component: 'OrganizeSelect',
      componentProps: { placeholder: '请选择', multiple: true, auth: true, onChange: onOrgChange },
      rules: [{ required: true, trigger: 'blur', message: '必填', type: 'array' }],
    },
    {
      field: 'hrMainDept',
      label: '主科室',
      component: 'Select',
      componentProps: { placeholder: '请先选择所属组织', showSearch: true, fieldNames: { label: 'fullName', value: 'id' } },
    },
    {
      field: 'positionId',
      label: '岗位',
      component: 'Select',
      componentProps: { placeholder: '请选择', multiple: true, showSearch: true, fieldNames: { options: 'children' }, onDropdownVisibleChange },
    },
    {
      field: 'ranks',
      label: '职级',
      component: 'Select',
      componentProps: { placeholder: '请选择', showSearch: true, fieldNames: { value: 'enCode' } },
      show: false
    },
    {
      field: 'roleId',
      label: '角色',
      component: 'Select',
      componentProps: { placeholder: '请选择', multiple: true, showSearch: true, fieldNames: { options: 'children' }, onDropdownVisibleChange },
    },
    {
      field: 'sortCode',
      label: '排序',
      defaultValue: 0,
      component: 'InputNumber',
      componentProps: {
        min: 0,
        max: 999999,
      },
    },
    {
      field: 'enabledMark',
      label: '状态',
      defaultValue: 1,
      component: 'Select',
      componentProps: {
        placeholder: '请选择',
        options: [
          { fullName: '启用', id: 1 },
          { fullName: '锁定', id: 2 },
          { fullName: '禁用', id: 0 },
        ],
      },
    },
    {
      field: 'description',
      label: '说明',
      component: 'Textarea',
      colProps: { sm: 24, span: 24 },
      componentProps: { placeholder: '请输入', maxlength: 300 },
    },
    {
      field: 'groupTitleField2',
      label: '',
      component: 'GroupTitle',
      componentProps: { content: '个人资料' },
      colProps: { sm: 24, span: 24 },
    },
    {
      field: 'headIcon',
      label: '头像',
      component: 'UploadImgSingle',
      componentProps: { tipText: '上传头像', type: 'userAvatar' },
      colProps: { sm: 24, span: 24 },
    },
    {
      field: 'nation',
      label: '民族',
      component: 'Select',
      componentProps: { placeholder: '请选择', showSearch: true, fieldNames: { value: 'enCode' } },
    },
    {
      field: 'nativePlace',
      label: '籍贯',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 50 },
    },
    {
      field: 'certificatesType',
      label: '证件类型',
      component: 'Select',
      componentProps: { placeholder: '请选择', showSearch: true, fieldNames: { value: 'enCode' } },
    },
    {
      field: 'entryDate',
      label: '入职时间',
      component: 'DatePicker',
      componentProps: { placeholder: '请选择' },
    },
    {
      field: 'certificatesNumber',
      label: '证件号码',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 50 },
    },
    {
      field: 'education',
      label: '文化程度',
      component: 'Select',
      componentProps: { placeholder: '请选择', showSearch: true, fieldNames: { value: 'enCode' } },
    },
    {
      field: 'birthday',
      label: '出生年月',
      component: 'DatePicker',
      componentProps: { placeholder: '请选择' },
    },
    {
      field: 'telePhone',
      label: '办公电话',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 20 },
    },
    {
      field: 'landline',
      label: '办公座机',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 50 },
    },
    {
      field: 'mobilePhone',
      label: '手机号码',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 20 },
    },
    {
      field: 'urgentContacts',
      label: '紧急联系',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 50 },
    },
    {
      field: 'urgentTelePhone',
      label: '紧急电话',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 50 },
    },
    {
      field: 'bankCardNo',
      label: '工资号',
      component: 'Input',
      componentProps: { placeholder: '请输入', maxlength: 50 },
    },
    {
      field: 'userPosition',
      label: '职务',
      component: 'Select',
      componentProps: { placeholder: '请选择', showSearch: true, fieldNames: { value: 'enCode' } },
    },
    {
      field: 'userTitle',
      label: '职称',
      component: 'Select',
      componentProps: { placeholder: '请选择', showSearch: true, fieldNames: { value: 'enCode' } },
    },
    {
      field: 'dutyType',
      label: '岗位类别',
      component: 'Select',
      componentProps: { placeholder: '请选择', showSearch: true, fieldNames: { value: 'enCode' } },
    },
    {
      field: 'postalAddress',
      label: '通讯地址',
      component: 'Textarea',
      colProps: { sm: 24, span: 24 },
      componentProps: { placeholder: '请输入', maxlength: 300 },
    },
  ];
  const [registerForm, { setFieldsValue, resetFields, validate, updateSchema }] = useForm({
    baseColProps: { sm: 12, xs: 24 },
    schemas: schemas,
  });
  const [registerPopup, { closePopup, changeLoading, changeOkLoading }] = usePopupInner(init);
  const id = ref('');
  const organizeIdTree = ref<any[]>([]);

  const getSysConfig = computed(() => appStore.getSysConfigInfo);
  const getTitle = computed(() => (!unref(id) ? t('common.addText') : t('common.editText')));
  const getDefaultPassword = computed(() => '新用户默认初始密码是' + unref(getSysConfig).newUserDefaultPassword || '0000');

  function init(data) {
    changeLoading(true);
    resetFields();
    id.value = data.id;
    updateSchema({ field: 'account', componentProps: { readonly: !!unref(id) } });
    getOptions();
    if (id.value) {
      getUserInfo(id.value).then(res => {
        const data = {
          ...res.data,
          roleId: res.data.roleId ? res.data.roleId.split(',') : [],
          positionId: res.data.positionId ? res.data.positionId.split(',') : [],
        };
        organizeIdTree.value = res.data.organizeIdTree || [];
        if (res.data.organizeIdTree?.length) {
          getOptionsByOrgIds(res.data.organizeIdTree);
          updateMainDeptOptions(res.data.organizeIdTree);
        }
        setFieldsValue(data);
        changeLoading(false);
      });
    } else {
      organizeIdTree.value = data.organizeIdTree?.length ? [data.organizeIdTree] : [];
      if (organizeIdTree.value?.length) {
        getOptionsByOrgIds(organizeIdTree.value);
        updateMainDeptOptions(organizeIdTree.value);
      }
      setFieldsValue({ organizeIdTree: organizeIdTree.value });
      updateSchema({ field: 'positionId', componentProps: { options: [] } });
      updateSchema({ field: 'roleId', componentProps: { options: [] } });
      updateSchema({ field: 'hrMainDept', componentProps: { options: [] } });
      changeLoading(false);
    }
  }
  async function getOptions() {
    const sexRes = await baseStore.getDictionaryData('sex');
    updateSchema({ field: 'gender', componentProps: { options: sexRes } });
    const nationRes = await baseStore.getDictionaryData('Nation');
    updateSchema({ field: 'nation', componentProps: { options: nationRes } });
    const educationRes = await baseStore.getDictionaryData('Education');
    updateSchema({ field: 'education', componentProps: { options: educationRes } });
    const certificateTypeRes = await baseStore.getDictionaryData('certificateType');
    updateSchema({ field: 'certificatesType', componentProps: { options: certificateTypeRes } });
    const rank = await baseStore.getDictionaryData('Rank');
    updateSchema({ field: 'ranks', componentProps: { options: rank } });

    const userPositionRes = await baseStore.getDictionaryData('600029');
    updateSchema({ field: 'userPosition', componentProps: { options: userPositionRes } });
    const userTitleRes = await baseStore.getDictionaryData('600005');
    updateSchema({ field: 'userTitle', componentProps: { options: userTitleRes } });
    const dutyTypeRes = await baseStore.getDictionaryData('600004');
    updateSchema({ field: 'dutyType', componentProps: { options: dutyTypeRes } });
  }
  function onDropdownVisibleChange(open) {
    if (!open) return;
    if (!organizeIdTree.value || !organizeIdTree.value.length) createMessage.warning('请先选择所属组织');
  }
  function onOrgChange(val) {
    setFieldsValue({ positionId: [], roleId: [], hrMainDept: undefined });
    organizeIdTree.value = val || [];
    if (!val || !val.length) {
      updateSchema({ field: 'hrMainDept', componentProps: { options: [] } });
      return;
    }
    getOptionsByOrgIds(val);
    updateMainDeptOptions(val);
  }
  function getOptionsByOrgIds(organizeIdTree) {
    const organizeIds = organizeIdTree.map(o => o[o.length - 1]);
    getPositionByOrganize(organizeIds).then(res => {
      const list = res.data.list.filter(o => o.children && Array.isArray(o.children) && o.children.length);
      updateSchema({ field: 'positionId', componentProps: { options: list } });
    });
    getRoleByOrganize(organizeIds).then(res => {
      const list = res.data.list.filter(o => o.children && Array.isArray(o.children) && o.children.length);
      updateSchema({ field: 'roleId', componentProps: { options: list } });
    });
  }
  // 递归收集所有组织节点（包括父节点和子节点）
  function collectAllNodes(nodes: any[], result: any[] = []) {
    if (!nodes || !Array.isArray(nodes)) return result;
    
    nodes.forEach(node => {
      // 添加当前节点
      result.push({
        id: node.id,
        fullName: node.fullName
      });
      // 如果有子节点，递归处理子节点
      if (node.children && node.children.length > 0) {
        collectAllNodes(node.children, result);
      }
    });
    
    return result;
  }
  
  async function updateMainDeptOptions(organizeIdTree) {
    try {
      console.log('updateMainDeptOptions - organizeIdTree:', organizeIdTree);
      
      // 获取所有组织树形结构
      const res = await getAllDepartmentTree();
      console.log('updateMainDeptOptions - getAllDepartmentTree result:', res);
      
      if (!res.data?.list || !Array.isArray(res.data.list)) {
        console.warn('getAllDepartmentTree 返回数据无效');
        updateSchema({ field: 'hrMainDept', componentProps: { options: [] } });
        return;
      }
      
      // 递归收集所有节点（包括父节点和子节点）
      const allNodes = collectAllNodes(res.data.list);
      console.log('updateMainDeptOptions - allNodes count:', allNodes.length);
      
      // 为每条路径取最底层节点（路径的最后一个节点）
      const options: any[] = [];
      organizeIdTree.forEach(path => {
        // 取路径的最后一个节点ID
        const lastNodeId = path[path.length - 1];
        // 从所有节点中找到对应的节点
        const node = allNodes.find(n => n.id === lastNodeId);
        if (node && !options.find(o => o.id === node.id)) {
          options.push(node);
        }
      });
      
      console.log('updateMainDeptOptions - path last nodes:', options);
      
      // 更新主科室选项
      updateSchema({ 
        field: 'hrMainDept', 
        componentProps: { 
          options: options,
          placeholder: options.length > 0 ? '请选择主科室' : '请先选择所属组织'
        } 
      });
    } catch (error) {
      console.error('获取主科室选项失败:', error);
      updateSchema({ field: 'hrMainDept', componentProps: { options: [] } });
    }
  }
  async function handleSubmit() {
    const values = await validate();
    if (!values) return;
    changeOkLoading(true);
    const organizeIds = values.organizeIdTree.map(o => o[o.length - 1]);
    const query = {
      ...values,
      id: id.value,
      organizeId: organizeIds.join(),
      positionId: values.positionId && values.positionId.length ? values.positionId.join() : '',
      roleId: values.roleId && values.roleId.length ? values.roleId.join() : '',
    };
    const formMethod = id.value ? updateUser : createUser;
    formMethod(query)
      .then(res => {
        createMessage.success(res.msg);
        changeOkLoading(false);
        closePopup();
        emit('reload');
      })
      .catch(() => {
        changeOkLoading(false);
      });
  }
</script>
