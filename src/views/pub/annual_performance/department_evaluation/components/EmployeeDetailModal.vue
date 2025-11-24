<template>
  <BasicModal v-bind="$attrs" @register="registerModal" title="人员详情" :footer="null" width="90%">
    <div class="employee-detail">
      <!-- 标题 -->
      <div class="detail-title">福州大学附属省立医院合同制专技人员年度业务考核表</div>

      <!-- 考核年度 -->
      <table class="detail-table" border="1" cellspacing="0" cellpadding="0">
        <tr>
          <td colspan="6" class=""></td>
          <td colspan="1" class="text-right">
            <strong>考核年度:</strong>
          </td>
          <td colspan="1" class="text-left">
            <strong>{{ assessmentYear }}</strong></td
          >
        </tr>
        <!-- 基本信息行 -->
        <tr>
          <td class="label-cell">姓名</td>
          <td>{{ employeeData.name }}</td>
          <td class="label-cell">科室</td>
          <td>{{ employeeData.department }}</td>
          <td class="label-cell">出生年月</td>
          <td>{{ employeeData.birthDate }}</td>
          <td class="label-cell">职务职称</td>
          <td>{{ employeeData.position }}</td>
        </tr>
        <!-- 本年度主要工作成绩 -->
        <tr>
          <td class="label-cell vertical-label">本年度主要工作成绩</td>
          <td colspan="7" class="content-cell">
            <div class="work-content">
              <p>
                过去一年迅速游走，在此期间，我坚定的在院领导、护士长及科主任的正确指导下，秉持以患者为中心的临床服务理念，弘扬救死扶伤的革命人道主义精神。我专注于本职岗位，善于从工作中汲取经验教训，扎实的进行医疗护理工作，圆满的完成
                本年度的工作任务
              </p>
              <p class="indent">一、职业道德与服务质量</p>
              <p> 我始终坚守职业道德，以病人为中心，尊重病人的人格和权利，为病人保守医疗秘密，不泄露其隐私，在工作中，我努力做到公平公正 </p>
              <p>正</p>
              <p class="indent">· 对待每一位病人一视同仁，提供优质的服务，并时刻保持耐心和细心。</p>
              <p class="indent">二、专业能力与学习进步</p>
              <p> 在业务能力上，我不断追求进步，严谨求实，钻研医术，通过参加医院组织培训到等专研业务技术，我努力提高自己的专业水平，同时 </p>
              <p>我也注重学习本专业的新知识、新成果，不断提升自己的医疗技能和服务质量。</p>
              <p class="indent">三、团队协作与奉献精神</p>
              <p> 我深知团队协作的重要性，团结与同事之间保持互学互鉴、团队协作的良好关系，在工作中，我积极参与团队活动，共同为医院的成长 </p>
              <p>和发展贡献力量，同时，我也时刻怀"记"跨兴我兴，除袁我耻"的信念，为科室的发展出谋划策。</p>
              <p style="margin-top: 16px">
                新的一年马上要开始了，我会继续用我的爱心、耐心和责任心解除病人的病痛，用无私的奉献精神支撑起无力的生命，重新扬起生活的风
              </p>
              <p>帆，让痛苦的脸上重新绽放笑颜，让一个个家庭都重现欢声笑语!</p>
            </div>
          </td>
        </tr>
        <!-- 本年度发表的主要论文、著作情况 -->
        <tr>
          <td rowspan="6" class="label-cell vertical-label">本年度发表的主要论文、著作情况</td>
          <td colspan="4" class="sub-header">题目</td>
          <td colspan="2" class="sub-header">何时何刊物发表或出版</td>
          <td class="sub-header">第几作者</td>
        </tr>
        <tr v-for="i in 5" :key="`paper-${i}`">
          <td colspan="4" class="empty-cell"></td>
          <td colspan="2" class="empty-cell"></td>
          <td class="empty-cell"></td>
        </tr>
        <!-- 本年度奖项情况 -->
        <tr>
          <td rowspan="6" class="label-cell vertical-label">本年度奖项情况（含科技奖、综合奖及主要建议）</td>
          <td colspan="4" class="sub-header">项目名称</td>
          <td colspan="2" class="sub-header">获奖等级、批准机关</td>
          <td class="sub-header">第几作者</td>
        </tr>
        <tr v-for="i in 5" :key="`award-${i}`">
          <td colspan="4" class="empty-cell"></td>
          <td colspan="2" class="empty-cell"></td>
          <td class="empty-cell"></td>
        </tr>
      </table>
    </div>
  </BasicModal>
</template>

<script lang="ts" setup>
  import { ref, computed } from 'vue';
  import { BasicModal, useModalInner } from '/@/components/Modal';

  defineOptions({ name: 'EmployeeDetailModal' });

  const emit = defineEmits(['register']);

  const assessmentYear = ref<string | number>(2024);
  const currentRecord = ref<any>(null);

  const [registerModal] = useModalInner(data => {
    // 接收传入的数据
    currentRecord.value = data?.record || null;
    assessmentYear.value = data?.assessmentYear || 2024;
  });

  // 员工数据
  const employeeData = computed(() => {
    if (!currentRecord.value) {
      return {
        name: '李苏',
        department: '急诊观察室',
        birthDate: '1990-05',
        position: '主管护师',
      };
    }

    // TODO: 根据实际接口返回的数据结构调整
    return {
      name: currentRecord.value.name || '-',
      department: currentRecord.value.department || '-',
      birthDate: currentRecord.value.birthDate || '-',
      position: currentRecord.value.position || '-',
    };
  });
</script>

<style lang="less" scoped>
  .employee-detail {
    padding: 20px;

    .detail-title {
      text-align: center;
      font-size: 18px;
      font-weight: 600;
      margin-bottom: 20px;
      color: #333;
    }

    .detail-table {
      width: 100%;
      border-collapse: collapse;
      border: 1px solid #000;

      td {
        border: 1px solid #000;
        padding: 8px 12px;
        font-size: 13px;
        line-height: 1.6;
        vertical-align: top;
      }

      .text-right {
        text-align: right;
        padding: 10px 16px;
      }

      .text-left {
        text-align: left;
        padding: 10px 16px;
      }

      .label-cell {
        background-color: #f5f5f5;
        font-weight: 500;
        text-align: center;
        white-space: nowrap;
        min-width: 80px;
      }

      .vertical-label {
        padding: 16px 12px;
        width: 60px;
        min-width: 60px;
        max-width: 60px;
        vertical-align: middle;
        text-align: center;
        font-size: 13px;
        font-weight: 500;
        background-color: #f5f5f5;
        line-height: 1.5;
        white-space: normal;
      }

      .content-cell {
        text-align: left;
        padding: 12px 16px;

        .work-content {
          p {
            margin: 0 0 8px 0;
            line-height: 1.8;
            text-indent: 0;

            &.indent {
              text-indent: 2em;
            }
          }
        }
      }

      .sub-header {
        background-color: #fafafa;
        font-weight: 500;
        text-align: center;
        padding: 10px 8px;
      }

      .empty-cell {
        height: 40px;
        background-color: #fff;
      }
    }
  }
</style>
