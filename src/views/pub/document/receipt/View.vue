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
    { field: 'title', label: '公文标题' },
    { field: 'senderUnit', label: '来文单位' },
    { field: 'docUnit', label: '文件字号' },
    { 
      field: 'urgency', 
      label: '缓急程度',
      render: (val) => {
        const urgencyMap = {
          'urgent': '特急',
          'important': '加急', 
          'normal': '平急',
          'general': '一般'
        };
        return urgencyMap[val] || val;
      }
    },
    { field: 'draftTime', label: '起草时间' },
    { 
      field: 'flowStatus', 
      label: '流程状态',
      render: (val) => {
        const flowStatusMap = {
          'pending': '待办',
          'processing': '在办',
          'completed': '已办结',
          'returned': '已退回'
        };
        return flowStatusMap[val] || val;
      }
    },
    { field: 'taskStatus', label: '任务状态' },
    { 
      field: 'archived', 
      label: '是否归档',
      render: (val) => val ? '已归档' : '未归档'
    },
    { field: 'currentNode', label: '当前节点' },
    { field: 'currentHandler', label: '当前办理人' },
    { field: 'content', label: '正文', span: 2 },
    { field: 'attachment', label: '附件' },
    { field: 'remark', label: '备注', span: 2 },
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

