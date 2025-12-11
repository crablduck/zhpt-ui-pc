<template>
  <BasicModal v-bind="$attrs" @register="registerModal" :title="getTitle" @ok="handleSubmit">
    <BasicForm @register="registerForm">
      <template #parentId>
        <zhptOrganizeSelect v-model:value="organizeIdTree" placeholder="请选择" auth @change="onOrganizeChange" :currOrgId="id || '0'" />
      </template>
    </BasicForm>
  </BasicModal>
</template>
<script lang="ts" setup>
  import { createDepartment, updateDepartment, getDepartmentInfo } from '/@/api/permission/organize';
  import { ref, unref, computed } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { BasicForm, useForm } from '/@/components/Form';
  import { useMessage } from '/@/hooks/web/useMessage';
  import { useOrganizeStore } from '/@/store/modules/organize';
  import formValidate from '/@/utils/formValidate';
  import { useI18n } from '/@/hooks/web/useI18n';
  import { useBaseStore } from '/@/store/modules/base';

  const baseStore = useBaseStore();
  const id = ref('');

  const emit = defineEmits(['register', 'reload']);
  const [registerForm, { setFieldsValue, resetFields, validate, clearValidate, updateSchema }] = useForm({
    schemas: [
      {
        field: 'parentId',
        label: '所属组织',
        component: 'TreeSelect',
        slot: 'parentId',
        rules: [{ required: true, trigger: 'change', message: '必填' }],
      },
      {
        field: 'fullName',
        label: '科室名称',
        component: 'Input',
        dynamicDisabled: () => !!id.value,
        componentProps: { placeholder: '请输入', maxlength: 50 },
        rules: [
          { required: true, trigger: 'blur', message: '必填' },
          { validator: formValidate('fullName', '不能含有特殊符号'), trigger: 'blur' },
        ],
      },
      {
        field: 'deptPym',
        label: '拼音码',
        component: 'Input',
        componentProps: { placeholder: '请输入', maxlength: 50 },
      },
      {
        field: 'enCode',
        label: '科室编码',
        component: 'Input',
        componentProps: { placeholder: '请输入', maxlength: 50 },
        rules: [
          { required: true, trigger: 'blur', message: '必填' },
          { validator: formValidate('enCode', '只能输入英文、数字和小数点且小数点不能放在首尾'), trigger: 'blur' },
        ],
      },
      {
        field: 'hisCode',
        label: 'his编码',
        component: 'Input',
        componentProps: { placeholder: '请输入', maxlength: 50 },
      },
      {
        field: 'managerId',
        label: '科室主管',
        component: 'UserSelect',
        componentProps: { placeholder: '请选择' },
      },
      {
        field: 'deptPro',
        label: '科室属性',
        component: 'Select',
        componentProps: { placeholder: '请选择', showSearch: true },
      },
      {
        field: 'arrangeGroup',
        label: '是否排班组',
        defaultValue: '0',
        component: 'Select',
        componentProps: {
          placeholder: '请选择',
          options: [
            { fullName: '是', id: '1' },
            { fullName: '否', id: '0' },
          ],
        },
      },
      {
        field: 'attendanceGroup',
        label: '是否考勤组',
        defaultValue: '0',
        component: 'Select',
        componentProps: {
          placeholder: '请选择',
          options: [
            { fullName: '是', id: '1' },
            { fullName: '否', id: '0' },
          ],
        },
      },
      {
        field: 'sortCode',
        label: '排序',
        defaultValue: 0,
        component: 'InputNumber',
        componentProps: { min: 0, max: 999999 },
      },
      {
        field: 'description',
        label: '说明',
        component: 'Textarea',
        componentProps: { placeholder: '请输入' },
      },
    ],
  });
  const [registerModal, { closeModal, changeLoading, changeOkLoading }] = useModalInner(init);
  const organizeIdTree = ref([]);
  const { createMessage } = useMessage();
  const { t } = useI18n();
  const organizeStore = useOrganizeStore();

  const getTitle = computed(() => (!unref(id) ? t('common.addText') : t('common.editText')));

  function init(data) {
    resetFields();
    id.value = data.id;
    organizeIdTree.value = [];
    getOptions();
    if (id.value) {
      changeLoading(true);
      getDepartmentInfo(id.value).then(res => {
        organizeIdTree.value = res.data.organizeIdTree || [];
        setFieldsValue(res.data);
        changeLoading(false);
      });
    }
  }
  async function getOptions() {
    const deptProRes = await baseStore.getDictionaryData('600003');
    updateSchema({ field: 'deptPro', componentProps: { options: deptProRes } });
  }
  function onOrganizeChange(val) {
    setFieldsValue({ parentId: !val || !val.length ? '' : val[val.length - 1] });
    if (!val || !val.length) return;
    clearValidate('parentId');
  }
  async function handleSubmit() {
    const values = await validate();
    if (!values) return;
    changeOkLoading(true);
    const query = {
      enabledMark: 1,
      ...values,
      id: id.value,
      organizeIdTree: organizeIdTree.value,
    };
    const formMethod = id.value ? updateDepartment : createDepartment;
    formMethod(query)
      .then(res => {
        createMessage.success(res.msg);
        changeOkLoading(false);
        organizeStore.resetState();
        closeModal();
        setTimeout(() => {
          emit('reload');
        }, 300);
      })
      .catch(() => {
        changeOkLoading(false);
      });
  }
</script>
