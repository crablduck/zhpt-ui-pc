<template>
  <BasicModal
    v-bind="$attrs"
    @register="registerModal"
    :title="modalTitle"
    width="1200px"
    :showOkBtn="!isDetail"
    :showCancelBtn="!isDetail"
    @ok="handleSubmit">
    <template #footer v-if="!isDetail">
      <a-space>
        <a-button @click="handleCancel">
          <template #icon><CloseOutlined /></template>
          取消
        </a-button>
        <a-button type="primary" @click="handleSave">
          <template #icon><SaveOutlined /></template>
          保存
        </a-button>
        <a-button type="primary" @click="handleSubmit">
          <template #icon><CheckOutlined /></template>
          提交
        </a-button>
      </a-space>
    </template>

    <div class="report-form-modal-content">
      <!-- 动态加载对应的表单组件 -->
      <component
        :is="currentFormComponent"
        ref="formRef"
        :record="currentRecord"
        :level="formLevel"
        :disabled="isDetail"
        @update:data="handleDataUpdate" />
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, nextTick } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';
  import { SaveOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons-vue';
  import { useUserStore } from '/@/store/modules/user';
  import MedicalTechForm from './MedicalTechForm.vue';
  import InstitutionStaffForm from './InstitutionStaffForm.vue';
  import ContractTechForm from './ContractTechForm.vue';
  import ContractStaffForm from './ContractStaffForm.vue';
  
  const userStore = useUserStore();

  const emit = defineEmits(['success', 'register']);

  const formRef = ref();
  const currentRecord = ref<any>({});
  const isDetail = ref(false);
  const formType = ref('');
  const formLevel = ref('');

  // 表单组件映射
  const formComponentMap = {
    // 卫技人员（初级、中级、高级）
    'medical-junior': MedicalTechForm,
    'medical-intermediate': MedicalTechForm,
    'medical-senior': MedicalTechForm,
    // 事业单位工作人员
    'institution': InstitutionStaffForm,
    // 合同制专技人员
    'contract-tech': ContractTechForm,
    // 合同制工作人员
    'contract-staff': ContractStaffForm,
  };

  // 标题映射
  const titleMap = {
    'medical-junior': '卫技人员年度业务考核登记表（初级）',
    'medical-intermediate': '卫技人员年度业务考核登记表（中级）',
    'medical-senior': '卫技人员年度业务考核登记表（高级）',
    'institution': '事业单位工作人员年度考核登记表',
    'contract-tech': '合同制专技人员年度业务考核表',
    'contract-staff': '合同制工作人员年度考核登记表',
  };

  // 当前表单组件
  const currentFormComponent = computed(() => {
    return formComponentMap[formType.value] || MedicalTechForm;
  });

  // 弹窗标题
  const modalTitle = computed(() => {
    const prefix = isDetail.value ? '查看' : currentRecord.value.id ? '编辑' : '新增';
    return `${prefix} - ${titleMap[formType.value] || '年度考核上报'}`;
  });

  const [registerModal, { setModalProps, closeModal }] = useModalInner(async (data) => {
    setModalProps({ confirmLoading: false });
    
    // 重置数据
    currentRecord.value = {};
    isDetail.value = data?.isDetail || false;
    
    // 确定表单类型
    // 根据 record 中的人员类型和技术职称判断使用哪个表单
    if (data?.record) {
      currentRecord.value = { ...data.record };
      formType.value = determineFormType(data.record);
      
      // 如果是卫技人员，需要确定等级
      if (formType.value.startsWith('medical-')) {
        formLevel.value = formType.value.split('-')[1]; // junior/intermediate/senior
      }
    } else {
      // 新增时，默认使用卫技人员初级表单（可根据实际需求调整）
      formType.value = data?.formType || 'medical-junior';
      formLevel.value = 'junior';
      
      // 新增时，自动填充当前登录用户的基本信息
      const userInfo = userStore.getUserInfo;
      currentRecord.value = {
        name: userInfo.userName || '',
        department: userInfo.organizeName || userInfo.departmentName || '',
        year: new Date().getFullYear(),
        // 可以根据实际情况添加更多字段
        position: userInfo.positionName || '',
        // title: userInfo.title || '',
      };
    }

    // 等待组件渲染后初始化数据
    await nextTick();
    if (formRef.value) {
      if (data?.record) {
        formRef.value.initData?.(data.record);
      } else {
        // 新增时，使用当前用户信息初始化
        formRef.value.initData?.(currentRecord.value);
      }
    }
  });

  // 根据记录判断表单类型
  function determineFormType(record: any): string {
    const { personnelType, personnelCategory, technicalTitle } = record;

    // 如果已经有 formType 字段，直接使用
    if (record.formType) {
      return record.formType;
    }

    // 根据人员性质和类别判断
    if (personnelType === '编内') {
      if (personnelCategory === '医疗' || personnelCategory === '护理' || personnelCategory === '医技') {
        // 卫技人员，根据职称判断等级
        if (technicalTitle?.includes('初级') || technicalTitle?.includes('专技十')) {
          return 'medical-junior';
        } else if (technicalTitle?.includes('中级') || technicalTitle?.includes('专技八') || technicalTitle?.includes('专技九')) {
          return 'medical-intermediate';
        } else if (technicalTitle?.includes('高级') || technicalTitle?.includes('副高') || technicalTitle?.includes('正高')) {
          return 'medical-senior';
        }
        return 'medical-junior'; // 默认初级
      } else {
        // 其他编内人员使用事业单位表单
        return 'institution';
      }
    } else if (personnelType === '编外') {
      if (personnelCategory === '医疗' || personnelCategory === '护理' || personnelCategory === '医技') {
        // 合同制专技人员
        return 'contract-tech';
      } else {
        // 合同制工作人员
        return 'contract-staff';
      }
    }

    // 默认返回卫技人员初级
    return 'medical-junior';
  }

  // 数据更新
  function handleDataUpdate(data: any) {
    // 可以在这里处理数据变化
    console.log('表单数据更新:', data);
  }

  // 取消
  function handleCancel() {
    closeModal();
  }

  // 保存
  async function handleSave() {
    try {
      const valid = await formRef.value?.validate();
      if (!valid) {
        return;
      }

      const formData = formRef.value?.getFormData();
      console.log('保存表单数据:', formData);

      setModalProps({ confirmLoading: true });

      // TODO: 调用保存接口
      // await saveApi(formData);

      message.success('保存成功');
      setModalProps({ confirmLoading: false });
    } catch (error: any) {
      console.error('保存失败:', error);
      message.error(error.message || '保存失败');
      setModalProps({ confirmLoading: false });
    }
  }

  // 提交
  async function handleSubmit() {
    try {
      const valid = await formRef.value?.validate();
      if (!valid) {
        return;
      }

      const formData = formRef.value?.getFormData();
      console.log('提交表单数据:', formData);

      setModalProps({ confirmLoading: true });

      // TODO: 调用提交接口
      // await submitApi(formData);

      message.success('提交成功');
      setModalProps({ confirmLoading: false });
      closeModal();
      emit('success');
    } catch (error: any) {
      console.error('提交失败:', error);
      message.error(error.message || '提交失败');
      setModalProps({ confirmLoading: false });
    }
  }
</script>

<style lang="less" scoped>
  .report-form-modal-content {
    max-height: 70vh;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 0 24px;
  }
</style>
