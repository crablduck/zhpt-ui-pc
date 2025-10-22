<template>
  <BasicPopup v-bind="$attrs" @register="registerPopup" title="查看公文" :width="800">
    <Description @register="registerDescription" class="mt-4" />
  </BasicPopup>
</template>

<script lang="ts" setup>
  import { BasicPopup, usePopupInner } from '/@/components/Popup';
  import { Description, useDescription, DescItem } from '/@/components/Description';
  import { getDispatchInfoApi } from '/@/api/system/dispatch';

  defineOptions({ name: 'DispatchView' });

  const schema: DescItem[] = [
    { field: 'title', label: '公文标题' },
    { field: 'urgency', label: '缓急程度' },
    { field: 'draftDept', label: '拟稿部门' },
    { field: 'draftUser', label: '拟稿人' },
    { field: 'docNo', label: '文号' },
    { field: 'content', label: '正文', span: 2 },
    { field: 'attachment', label: '附件' },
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