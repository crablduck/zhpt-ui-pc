<template>
  <BasicPopup v-bind="$attrs" @register="registerPopup" title="查看收文" :width="800">
    <Description @register="registerDescription" class="mt-4" />
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { Description, useDescription, DescItem } from '/@/components/Description';
  import { getReceiptInfoApi } from '../../../../api/pub/document/receipt';

  defineOptions({ name: 'ReceiptView' });

  const schema: DescItem[] = [
    { field: 'docNo', label: '收文编号' },
    { field: 'title', label: '公文标题', span: 2 },
    { field: 'senderUnit', label: '来文单位' },
    { field: 'senderUnitContact', label: '来文单位联系人' },
    { field: 'docUnit', label: '文字号' },
    { 
      field: 'urgency', 
      label: '紧急程度',
      render: (val) => val || '-'
    },
    { 
      field: 'securityLevel', 
      label: '秘级',
      render: (val) => val || '-'
    },
    { 
      field: 'docType', 
      label: '公文类型',
      render: (val) => val || '-'
    },
    { field: 'receiveDate', label: '收文时间' },
    { field: 'registrar', label: '登记人' },
    { field: 'registrarDept', label: '登记部门' },
    { field: 'registTime', label: '登记时间' },
    { field: 'handleDeadline', label: '办理期限' },
    { field: 'accomplishTiming', label: '完成时限' },
    { 
      field: 'docIdentifier', 
      label: '文件标识',
      render: (val) => val || '-'
    },
    { field: 'mainDepartment', label: '主办科室' },
    { field: 'assistDepartment', label: '协办科室' },
    { field: 'dutyDept', label: '责任科室' },
    { 
      field: 'docCategory', 
      label: '公文分类',
      render: (val) => val || '-'
    },
    { field: 'docCopies', label: '打印份数' },
    { field: 'pageCount', label: '总页数' },
    { 
      field: 'flowStatus', 
      label: '流程状态',
      render: (val) => {
        const flowStatusMap = {
          0: '草稿',
          1: '提交',
          2: '审核',
          3: '不通过',
          4: '通过'
        };
        return flowStatusMap[val] || '-';
      }
    },
    { field: 'taskStatus', label: '文档状态' },
    { 
      field: 'isArchived', 
      label: '存档状态',
      render: (val) => {
        if (val === 1) return '要存档';
        if (val === 2) return '不存档';
        return '-';
      }
    },
    { 
      field: 'bjStatus', 
      label: '办结状态',
      render: (val) => {
        if (val === 1) return '完结';
        if (val === 2) return '未完结';
        return '-';
      }
    },
    { field: 'retentionPeriod', label: '保管期限' },
    { field: 'category', label: '所属分类' },
    { field: 'archiveNo', label: '全宗号' },
    { field: 'archiveDegree', label: '归档年度' },
    { field: 'archivePath', label: '存档目录' },
    { field: 'content', label: '公文正文', span: 2 },
    { field: 'attachment', label: '公文附件', span: 2 },
    { field: 'remark', label: '备注', span: 2 },
    { field: 'createTime', label: '创建时间' },
    { field: 'updateTime', label: '更新时间' },
  ];

  const [registerDescription, { setDescProps }] = useDescription({
    schema,
    column: 2,
  });

  const [registerPopup] = usePopupInner(async (data) => {
    const res = await getReceiptInfoApi(data.record.id);
    setDescProps({ data: res.data });
  });
</script>

