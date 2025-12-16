<template>
  <BasicModal v-bind="$attrs" @register="registerModal" :title="modalTitle" width="1200px" :showOkBtn="!isDetail" :showCancelBtn="!isDetail" @ok="handleSubmit">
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
      <component :is="currentFormComponent" ref="formRef" :record="currentRecord" :level="formLevel" :disabled="isDetail" @update:data="handleDataUpdate" />
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed, nextTick } from 'vue';
  import dayjs from 'dayjs';
  import { BasicModal, useModalInner } from '/@/components/Modal';
  import { message } from 'ant-design-vue';
  import { SaveOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons-vue';
  import { useUserStore } from '/@/store/modules/user';
  import { saveAssessmentMain, getAssessmentMainDetailByUser, getQuotasTemplateTreeByPersonInfo } from '/@/api/hr/assessment';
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
    institution: InstitutionStaffForm,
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
    institution: '事业单位工作人员年度考核登记表',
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

  const [registerModal, { setModalProps, closeModal }] = useModalInner(async data => {
    setModalProps({ confirmLoading: false });

    // 重置数据
    currentRecord.value = {};
    isDetail.value = data?.isDetail || false;

    // 编辑 / 详情模式：优先根据 userId 调用详情接口，获取完整数据
    if (data?.record) {
      const baseRecord = { ...data.record };
      console.log(
        '[ReportFormModal] 进入编辑/详情模式，初始 record:',
        JSON.parse(JSON.stringify(baseRecord)),
        'userPro:',
        baseRecord.userPro,
        'userType:',
        baseRecord.userType,
        'titlesLevel:',
        baseRecord.titlesLevel,
      );
      const fromDetail = data?.fromDetail;
      const userId = baseRecord.userId || baseRecord.id || '';

      let detail = baseRecord;
      // 如果不是列表页预先加载的详情，则在这里再调一次详情接口
      if (!fromDetail && userId) {
        try {
          const year = baseRecord.assessmentYear || new Date().getFullYear();
          const res = await getAssessmentMainDetailByUser(year, userId);
          if (res?.data) {
            detail = res.data;
          }
        } catch (error) {
          console.error('获取年度考核详情失败:', error);
        }
      }

      currentRecord.value = detail;
      console.log(
        '[ReportFormModal] 详情模式最终 detail:',
        JSON.parse(JSON.stringify(detail)),
        'userPro:',
        detail.userPro,
        'userType:',
        detail.userType,
        'titlesLevel:',
        detail.titlesLevel,
      );
      formType.value = determineFormType(detail);

      // 如果是卫技人员，需要确定等级
      if (formType.value.startsWith('medical-')) {
        formLevel.value = formType.value.split('-')[1]; // junior/intermediate/senior
      }

      await nextTick();
      formRef.value?.initData?.(detail);
    } else {
      // 新增时，从 index.vue 传入的 userDetail 获取完整用户信息
      const userDetail = data?.userDetail;
      const userInfo = userStore.getUserInfo;

      // 优先使用传入的用户详情，如果没有则使用 userStore 作为兜底
      const userData = userDetail || {
        userId: userInfo.userId || '',
        realName: userInfo.userName || '',
        deptName: userInfo.organizeName || userInfo.departmentName || '',
        deptId: userInfo.departmentId || '',
        assessmentYear: new Date().getFullYear(),
        appointDutyName: userInfo.positionName || '',
        // 从 userStore 可能无法获取这些字段，需要从 userDetail 获取
        userPro: userDetail?.userPro,
        userType: userDetail?.userType,
        appointTitles: userDetail?.appointTitles,
        titlesLevel: userDetail?.titlesLevel,
        gender: userDetail?.gender,
        birthDate: userDetail?.birthDate,
        political: userDetail?.political,
        lastDegree: userDetail?.lastDegree,
      };

      console.log(
        '[ReportFormModal] 新增模式初始 userData:',
        JSON.parse(JSON.stringify(userData)),
        'userPro:',
        userData.userPro,
        'userType:',
        userData.userType,
        'titlesLevel:',
        userData.titlesLevel,
      );

      currentRecord.value = userData;

      // 根据用户详情判断表单类型
      formType.value = determineFormType(userData);

      // 如果是卫技人员，需要确定等级
      if (formType.value.startsWith('medical-')) {
        formLevel.value = formType.value.split('-')[1]; // junior/intermediate/senior
      }

      await nextTick();
      // 新增时，使用完整的用户信息初始化
      formRef.value?.initData?.(currentRecord.value);
    }
  });

  // 根据记录判断表单类型
  function determineFormType(record: any): string {
    console.log(
      '[ReportFormModal] determineFormType 入参:',
      JSON.parse(JSON.stringify(record)),
      'userPro:',
      record?.userPro,
      'userType:',
      record?.userType,
      'titlesLevel:',
      record?.titlesLevel,
      'formType:',
      record?.formType,
    );

    // 如果已经有 formType 字段，直接使用
    if (record.formType) {
      console.log('[ReportFormModal] 使用已有 formType:', record.formType);
      return record.formType;
    }

    console.log('[ReportFormModal] 判断表单类型，输入数据:', {
      userPro: record.userPro,
      userType: record.userType,
      titlesLevel: record.titlesLevel,
      appointTitles: record.appointTitles,
      personnelType: record.personnelType,
      personnelCategory: record.personnelCategory,
    });

    // 人员性质 userPro：1-在编（编内），2-6 编外
    const userPro = record.userPro;
    const normUserPro = typeof userPro === 'string' ? parseInt(userPro, 10) : userPro;

    // 兼容老字段 personnelType
    const personnelType = record.personnelType;
    const isInner = personnelType === '编内' || normUserPro === 1;
    const isOuter = personnelType === '编外' || (normUserPro && normUserPro >= 2 && normUserPro <= 6);

    // 人员类别 userType：1-行政，2-工勤，3-工程，4-医疗，5-医技，6-护理，7-药学，8-检验，9-科研，10-其他专技
    const userType = record.userType;
    const numericUserType = typeof userType === 'string' ? parseInt(userType, 10) : userType;

    // 医疗专技类别：医疗(4)、医技(5)、护理(6)、药学(7)、检验(8)
    const medicalTypeCodes = [4, 5, 6, 7, 8];
    // 非医疗专技类别：行政(1)、工勤(2)、工程(3)、科研(9)、其他专技(10)
    const nonMedicalTypeCodes = [1, 2, 3, 9, 10];

    // 兼容老字段 personnelCategory
    const personnelCategory = record.personnelCategory as string | undefined;

    const isMedicalCategory =
      (numericUserType && medicalTypeCodes.includes(numericUserType)) ||
      personnelCategory === '医疗' ||
      personnelCategory === '护理' ||
      personnelCategory === '医技' ||
      personnelCategory === '药学' ||
      personnelCategory === '检验';

    const isNonMedicalCategory =
      (numericUserType && nonMedicalTypeCodes.includes(numericUserType)) ||
      (personnelCategory &&
        (personnelCategory.includes('行政') ||
          personnelCategory.includes('工勤') ||
          personnelCategory.includes('工程') ||
          personnelCategory.includes('科研') ||
          personnelCategory.includes('其他专技')));

    // 卫技人员：根据技术职级 titlesLevel 或职称名称精确区分初/中/高级
    let level: 'junior' | 'intermediate' | 'senior' = 'junior';
    const titlesLevelRaw = record.titlesLevel;
    const titlesLevelNum = Number(titlesLevelRaw || 0);
    const technicalTitle: string = record.technicalTitle || record.appointTitles || record.appointTitlesName || '';

    if (titlesLevelNum) {
      // 编内专技初级：专技11、12、13级
      if (titlesLevelNum >= 11 && titlesLevelNum <= 13) {
        level = 'junior';
      }
      // 编内专技中级：专技8、9、10级
      else if (titlesLevelNum >= 8 && titlesLevelNum <= 10) {
        level = 'intermediate';
      }
      // 编内专技高级：专技1-7级
      else if (titlesLevelNum >= 1 && titlesLevelNum <= 7) {
        level = 'senior';
      }
    } else if (technicalTitle) {
      const t = technicalTitle;
      // 初级：专技十一级、专技十二级、专技十三级、初级职称关键字
      if (t.includes('专技十一级') || t.includes('专技十二级') || t.includes('专技十三级') || t.includes('初级') || t.includes('助理') || t.includes('员级')) {
        level = 'junior';
      }
      // 中级：专技八级、专技九级、专技十级、中级职称关键字
      else if (t.includes('专技八级') || t.includes('专技九级') || t.includes('专技十级') || t.includes('中级') || t.includes('主治') || t.includes('主管')) {
        level = 'intermediate';
      }
      // 高级：专技一级~专技七级、正高/副高关键字
      else if (
        t.includes('专技一级') ||
        t.includes('专技二级') ||
        t.includes('专技三级') ||
        t.includes('专技四级') ||
        t.includes('专技五级') ||
        t.includes('专技六级') ||
        t.includes('专技七级') ||
        t.includes('正高') ||
        t.includes('副高') ||
        t.includes('主任') ||
        t.includes('教授') ||
        t.includes('研究员')
      ) {
        level = 'senior';
      }
    }

    // 根据人员性质和类别判断表单类型
    let formType = 'medical-junior'; // 默认值

    // 编内专技（医疗/护理/医技等）：卫技人员表：初级/中级/高级
    if (isInner && isMedicalCategory) {
      formType = `medical-${level}`;
    }
    // 编内行政/工勤/工程/科研/其他专技（非医疗专技）：事业单位工作人员表
    else if (isInner && isNonMedicalCategory) {
      formType = 'institution';
    }
    // 编外专技（医疗/护理/医技等）：合同制专技人员
    else if (isOuter && isMedicalCategory) {
      formType = 'contract-tech';
    }
    // 编外工勤/行政/其他专技（非医疗专技）：合同制工作人员
    else if (isOuter && isNonMedicalCategory) {
      formType = 'contract-staff';
    }
    // 如果无法明确判断，根据是否有职称信息决定
    else if (isInner) {
      // 编内默认为事业单位工作人员
      formType = 'institution';
    } else if (isOuter) {
      // 编外默认为合同制工作人员
      formType = 'contract-staff';
    }

    console.log('[ReportFormModal] 判断结果:', {
      isInner,
      isOuter,
      isMedicalCategory,
      isNonMedicalCategory,
      level,
      formType,
    });

    return formType;
  }

  // 数据更新
  function handleDataUpdate(data: any) {
    // 可以在这里处理数据变化
    console.log('表单数据更新:', data);
  }

  /**
   * 根据人员信息获取指标模板 ID（templateId）
   * 优先使用表单中的 userPro/userType/titlesLevel，其次使用 currentRecord 中的字段
   */
  async function getTemplateIdByPersonInfo(formData: any): Promise<string | undefined> {
    const userPro = formData?.userPro ?? currentRecord.value?.userPro;
    const userType = formData?.userType ?? currentRecord.value?.userType;
    const titlesLevel = formData?.titlesLevel ?? currentRecord.value?.titlesLevel;

    if (!userPro || !userType || !titlesLevel) {
      console.warn('[ReportFormModal] 获取模板ID失败，缺少人员信息:', { userPro, userType, titlesLevel });
      return undefined;
    }

    try {
      const res: any = await getQuotasTemplateTreeByPersonInfo({ userPro, userType, titlesLevel });
      const data = res?.data ?? res;
      // 优先使用 templateId，取不到再降级为 id
      const templateId = data?.templateId || data?.id;
      console.log('[ReportFormModal] 根据人员信息获取到模板ID:', templateId, '响应数据:', res);
      return templateId;
    } catch (error) {
      console.error('[ReportFormModal] 获取指标模板失败:', error);
      return undefined;
    }
  }

  /**
   * 根据当前表单类型和表单数据，构造年度考核主表保存所需的请求体
   * 字段名严格按照 年度考评.md 文档（HrYearAssessmentMainCrForm、HrYearAssessmentExtraVo），
   * 页面上 label 和子表单内部字段保持不变，只在这里做字段映射。
   */
  function buildMainPayload(formData: any, action: 'save' | 'submit') {
    const userInfo = userStore.getUserInfo || {};

    // 以当前记录为基础，保留后端返回的所有字段，避免覆盖未知字段
    const payload: any = {
      ...currentRecord.value,
    };

    console.log(
      '[ReportFormModal] buildMainPayload 当前 currentRecord:',
      JSON.parse(JSON.stringify(currentRecord.value)),
      'userPro:',
      currentRecord.value?.userPro,
      'userType:',
      currentRecord.value?.userType,
      'titlesLevel:',
      currentRecord.value?.titlesLevel,
    );
    console.log(
      '[ReportFormModal] buildMainPayload 表单 formData:',
      JSON.parse(JSON.stringify(formData)),
      'userPro:',
      formData?.userPro,
      'userType:',
      formData?.userType,
      'titlesLevel(若存在):',
      formData?.titlesLevel,
    );

    // 基本人员信息
    payload.userId = payload.userId || userInfo.userId || '';
    payload.realName = payload.realName || userInfo.userName || formData.name || '';
    payload.deptName = payload.deptName || userInfo.organizeName || userInfo.departmentName || formData.department || formData.unit || '';
    payload.deptId = payload.deptId || userInfo.departmentId || '';

    // 考核年度
    // if (formData.year) {
    //   payload.assessmentYear = formData.year;
    // } else if (!payload.assessmentYear) {
    payload.assessmentYear = new Date().getFullYear();
    // }

    // 出生年月（需要转换为时间戳）
    if (Object.prototype.hasOwnProperty.call(formData, 'birthDate')) {
      if (formData.birthDate && typeof formData.birthDate === 'object' && formData.birthDate.valueOf) {
        // 如果是 dayjs 对象，转换为时间戳（毫秒）
        payload.birthDate = formData.birthDate.valueOf();
      } else {
        // 如果已经是时间戳或字符串，直接使用
        payload.birthDate = formData.birthDate || '';
      }
    }

    // 人员性质（userPro）
    if (formData.userPro !== undefined && formData.userPro !== null && formData.userPro !== '') {
      payload.userPro = formData.userPro;
    } else if (currentRecord.value && currentRecord.value.userPro !== undefined && currentRecord.value.userPro !== null && currentRecord.value.userPro !== '') {
      payload.userPro = currentRecord.value.userPro;
    }

    // 人员类别（userType）
    if (formData.userType !== undefined && formData.userType !== null && formData.userType !== '') {
      payload.userType = formData.userType;
    } else if (
      currentRecord.value &&
      currentRecord.value.userType !== undefined &&
      currentRecord.value.userType !== null &&
      currentRecord.value.userType !== ''
    ) {
      payload.userType = currentRecord.value.userType;
    }

    // 技术职称：后端字段 appointTitles（聘任职称），前端表单中一般使用 title/technicalTitle 显示
    if (formData.title && typeof formData.title === 'string') {
      payload.appointTitles = formData.title;
    } else if (currentRecord.value) {
      if (currentRecord.value.appointTitles) {
        payload.appointTitles = currentRecord.value.appointTitles;
      } else if (currentRecord.value.technicalTitle) {
        payload.appointTitles = currentRecord.value.technicalTitle;
      } else if (currentRecord.value.title) {
        payload.appointTitles = currentRecord.value.title;
      }
    }

    // 根据不同表单类型映射工作总结/工作成绩字段
    if (formType.value.startsWith('medical-') || formType.value === 'contract-tech') {
      // 卫技人员、合同制专技人员：使用 achievements 映射到工作成绩 workPerformance
      payload.workPerformance = formData.achievements || '';
    } else {
      // 事业单位、合同制工作人员：使用 summary 映射到工作总结 workSummary
      payload.workSummary = formData.summary || '';
    }

    // 处理附加项列表（论文、获奖），统一映射到 paperList（HrYearAssessmentExtraVo[]）
    const extraList: any[] = [];
    let sortSeq = 1;

    // 论文列表
    if (Array.isArray(formData.paperList)) {
      formData.paperList.forEach((item: any) => {
        if (!item) return;
        extraList.push({
          id: item.id || '',
          assessmentId: payload.id || '',
          title: item.title || '',
          publishYear: '', // 前端暂不拆分年份，完整信息放在 publishInfo
          publishInfo: item.publication || '',
          authorOrder: item.author || '',
          awardDate: '',
          approvingAuthority: '',
          awardLevel: '',
          extraType: '1', // 1-论文信息
          sortSeq: sortSeq++,
        });
      });
    }

    // 获奖列表
    if (Array.isArray(formData.awardList)) {
      formData.awardList.forEach((item: any) => {
        if (!item) return;
        extraList.push({
          id: item.id || '',
          assessmentId: payload.id || '',
          title: item.name || '',
          publishYear: '',
          publishInfo: '',
          authorOrder: item.author || '',
          awardDate: item.date || '',
          approvingAuthority: item.organization || '',
          awardLevel: item.level || '',
          extraType: '2', // 2-获奖情况
          sortSeq: sortSeq++,
        });
      });
    }

    if (extraList.length) {
      payload.paperList = extraList;
    }

    // 标记为个人上报
    payload.isUserReport = 1;

    // 保存 / 提交区分：通过 reportStatus、reportTime 体现
    if (action === 'submit') {
      payload.reportStatus = 1; // 已上报
      payload.flowStatus = 0;
      // 后端要求为时间戳，这里使用毫秒时间戳
      payload.reportTime = dayjs().valueOf();
    } else {
      // 保存为草稿或维持原状态
      if (payload.reportStatus === undefined || payload.reportStatus === null) {
        payload.reportStatus = 0; // 未上报
      }
    }

    return payload;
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

      // 根据人员信息获取指标模板 ID
      const templateId = await getTemplateIdByPersonInfo(formData);

      // 调用保存接口（草稿）：reportStatus 保持为 0
      const payload = buildMainPayload(formData, 'save');
      if (templateId) {
        (payload as any).templateId = templateId;
      }
      await saveAssessmentMain(payload);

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

      // 根据人员信息获取指标模板 ID
      const templateId = await getTemplateIdByPersonInfo(formData);

      // 调用提交接口：reportStatus=1，reportTime 为当前时间
      const payload = buildMainPayload(formData, 'submit');
      if (templateId) {
        (payload as any).templateId = templateId;
      }
      await saveAssessmentMain(payload);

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
    overflow: hidden auto;
    padding: 0 24px;
  }
</style>
