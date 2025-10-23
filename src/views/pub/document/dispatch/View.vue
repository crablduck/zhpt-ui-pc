<template>
  <BasicPopup v-bind="$attrs" @register="registerPopup" title="查看公文" :width="800">
    <Description @register="registerDescription" class="mt-4" />
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { Description, useDescription, DescItem } from '/@/components/Description';
  import { getDispatchInfoApi } from '../../../../api/pub/document/dispatch';

  defineOptions({ name: 'DispatchView' });

  const schema: DescItem[] = [
    { field: 'title', label: '公文标题' },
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
    { field: 'draftDept', label: '拟稿部门' },
    { field: 'draftUser', label: '拟稿人' },
    { field: 'docNo', label: '文号' },
    { 
      field: 'docType', 
      label: '公文类型',
      render: (val) => {
        const typeMap = {
          'notice': '通知',
          'bulletin': '通报',
          'decision': '决定',
          'announcement': '公告',
          'circular': '通告',
          'opinion': '意见',
          'letter': '函',
          'minutes': '会议纪要'
        };
        return typeMap[val] || val;
      }
    },
    { field: 'draftTime', label: '起草时间' },
    { 
      field: 'status', 
      label: '公文状态',
      render: (val) => {
        const statusMap = {
          'draft': '草稿',
          'published': '已发布',
          'reviewing': '审核中',
          'rejected': '已退回'
        };
        return statusMap[val] || val;
      }
    },
    { field: 'content', label: '正文', span: 2 },
    { field: 'attachment', label: '附件' },
    { field: 'remark', label: '备注', span: 2 },
  ];

  const [registerDescription, { setDescProps }] = useDescription({
    schema,
    column: 2,
  });

  const [registerPopup] = usePopupInner(async (data) => {
    const res = await getDispatchInfoApi(data.record.id);
    setDescProps({ data: res.data });
  });
</script>