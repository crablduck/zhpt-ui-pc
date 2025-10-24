<template>
  <div class="processing-form">
    <div class="form-header">
      <h2 class="form-title">{{ formTitle }}</h2>
    </div>

    <div class="form-content">
      <table class="processing-table">
        <tr>
          <td class="label-cell">文号：</td>
          <td class="value-cell short-value">{{ formData.documentNumber || '无' }}</td>
          <td class="label-cell">缓急：</td>
          <td class="value-cell short-value">{{ getUrgencyText(formData.urgency) }}</td>
          <td class="label-cell">份数：</td>
          <td class="value-cell short-value">{{ formData.copies || '' }}</td>
        </tr>
        <tr>
          <td class="label-cell">公开属性：</td>
          <td class="value-cell" colspan="5">{{ getPublicityText(formData.publicity) }}</td>
        </tr>
        <tr>
          <td class="label-cell">标题：</td>
          <td class="value-cell title-cell" colspan="5">{{ formData.title || '' }}</td>
        </tr>
        <tr>
          <td class="label-cell">签发：</td>
          <td class="value-cell signature-cell" colspan="2">{{ formData.signedBy || '' }}</td>
          <td class="label-cell">分管领导审签：</td>
          <td class="value-cell signature-cell" colspan="2">{{ formData.leaderApproval || '' }}</td>
        </tr>
        <tr>
          <td class="label-cell">院办审核：</td>
          <td class="value-cell signature-cell" colspan="5">{{ formData.officeReview || '' }}</td>
        </tr>
        <tr>
          <td class="label-cell">会稿：</td>
          <td class="value-cell signature-cell" colspan="5">{{ formData.draft || '' }}</td>
        </tr>
        <tr>
          <td class="label-cell">业务科室核稿：</td>
          <td class="value-cell short-value">{{ formData.departmentReview || '' }}</td>
          <td class="label-cell">拟稿科室：</td>
          <td class="value-cell short-value">{{ formData.draftDepartment || '信息部' }}</td>
          <td class="label-cell">拟稿人：</td>
          <td class="value-cell short-value">{{ formData.drafter || '系统管理员' }}</td>
        </tr>
        <tr>
          <td class="label-cell">主送：</td>
          <td class="value-cell" colspan="5">{{ formData.mainRecipients || '院领导、各相关科室' }}</td>
        </tr>
        <tr>
          <td class="label-cell">抄送：</td>
          <td class="value-cell" colspan="5">{{ formData.copyRecipients || '' }}</td>
        </tr>
        <tr>
          <td class="label-cell">联系电话：</td>
          <td class="value-cell" colspan="5">{{ formData.contactPhone || '' }}</td>
        </tr>
        <tr>
          <td class="label-cell">备注：</td>
          <td class="value-cell" colspan="5">{{ formData.remarks || '' }}</td>
        </tr>
      </table>
    </div>
  </div>
</template>

<script lang="ts" setup>
  import { computed } from 'vue';

  interface Props {
    config: any;
    flowTaskInfo: any;
    flowFormInfo: any;
  }

  const props = defineProps<Props>();

  const formTitle = computed(() => {
    const taskName = props.flowTaskInfo?.fullName || props.flowFormInfo?.fullName || '';
    if (taskName.includes('文件')) {
      return taskName.replace('流程', '') + '办理单';
    }
    return taskName ? taskName + '办理单' : '厦门市康复医院文件办理单';
  });

  const formData = computed(() => {
    // 从config.formData或其他数据源获取表单数据
    const data = props.config?.formData || {};
    const taskInfo = props.flowTaskInfo || {};
    const formInfo = props.flowFormInfo || {};

    return {
      documentNumber: data.documentNumber || data.wenHao || data.F_DocumentNumber,
      urgency: data.urgency || data.huanJi || data.F_Urgency || taskInfo.flowUrgent || 1,
      copies: data.copies || data.fenShu || data.F_Copies,
      publicity: data.publicity || data.gongKaiShuXing || data.F_Publicity || 1,
      title: data.title || data.biaoTi || data.F_Title || taskInfo.fullName || formInfo.fullName,
      signedBy: data.signedBy || data.qianFa || data.F_SignedBy,
      leaderApproval: data.leaderApproval || data.fenGuanLingDaoShenQian || data.F_LeaderApproval,
      officeReview: data.officeReview || data.yuanBanShenHe || data.F_OfficeReview,
      draft: data.draft || data.huiGao || data.F_Draft,
      departmentReview: data.departmentReview || data.yeWuKeShiHeGao || data.F_DepartmentReview,
      draftDepartment: data.draftDepartment || data.niGaoKeShi || data.F_DraftDepartment || '信息部',
      drafter: data.drafter || data.niGaoRen || data.F_Drafter || taskInfo.creatorUser || '系统管理员',
      mainRecipients: data.mainRecipients || data.zhuSong || data.F_MainRecipients || '院领导、各相关科室',
      copyRecipients: data.copyRecipients || data.chaoSong || data.F_CopyRecipients,
      contactPhone: data.contactPhone || data.lianXiDianHua || data.F_ContactPhone,
      remarks: data.remarks || data.beiZhu || data.F_Remarks,
    };
  });

  const getUrgencyText = (urgency: number) => {
    const urgencyMap = {
      1: '一般',
      2: '重要',
      3: '紧急',
    };
    return urgencyMap[urgency] || '一般';
  };

  const getPublicityText = (publicity: number) => {
    const publicityMap = {
      1: '主动公开',
      2: '依申请公开',
      3: '不予公开',
    };
    return publicityMap[publicity] || '主动公开';
  };
</script>

<style lang="less" scoped>
  .processing-form {
    padding: 20px;
    background: #fff;

    .form-header {
      text-align: center;
      margin-bottom: 30px;

      .form-title {
        font-size: 20px;
        font-weight: bold;
        margin: 0;
        padding-bottom: 15px;
        border-bottom: 2px solid #000;
        display: inline-block;
        min-width: 300px;
      }
    }

    .form-content {
      max-width: 800px;
      margin: 0 auto;

      .processing-table {
        width: 100%;
        border-collapse: collapse;
        font-size: 14px;
        line-height: 1.6;
        font-family: 'Microsoft YaHei', Arial, sans-serif;
        table-layout: fixed; // 固定表格布局，确保列宽一致

        td {
          border: 1px solid #000;
          padding: 8px 12px;
          vertical-align: middle;
          height: 40px;
          word-wrap: break-word;
        }

        .label-cell {
          background-color: #fff;
          font-weight: normal;
          white-space: nowrap;
          width: 16.66%; // 6列布局，每个标签列占1/6
          text-align: center;
          font-size: 14px;
        }

        .value-cell {
          background-color: #fff;
          text-align: left;
          
          &.short-value {
            width: 16.66%; // 短值列也占1/6
            text-align: center;
          }

          &.title-cell {
            height: 50px;
            vertical-align: top;
            padding-top: 12px;
          }

          &.signature-cell {
            height: 70px;
            vertical-align: top;
            padding-top: 15px;
          }
        }

        // 统一行高设置
        tr {
          td {
            height: 40px;
          }
          
          // 标题行特殊高度
          &:nth-child(3) td {
            height: 50px;
          }
          
          // 签名相关行特殊高度
          &:nth-child(4) td,
          &:nth-child(5) td,
          &:nth-child(6) td {
            height: 70px;
          }
        }

        // 确保第一行的6列等宽
        tr:first-child {
          .label-cell,
          .value-cell {
            width: 16.66%;
            text-align: center;
          }
        }

        // 确保第7行的6列等宽
        tr:nth-child(7) {
          .label-cell,
          .value-cell {
            width: 16.66%;
            text-align: center;
          }
        }
      }
    }
  }
</style>
<style lang="less">
  // 打印样式
  @media print {
    .processing-form {
      padding: 10px;

      .form-header .form-title {
        font-size: 18px;
        border-bottom: 2px solid #000;
      }

      .processing-table {
        font-size: 12px;

        td {
          border: 1px solid #000 !important;
          padding: 6px 10px;
        }
      }
    }
  }
</style>
