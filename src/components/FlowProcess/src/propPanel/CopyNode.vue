<template>
  <section class="common-pane">
    <ScrollContainer class="config-content">
      <a-alert message="抄送同时根据发起节点配置的抄送通知进行发送推送消息" type="warning" showIcon class="!mb-10px" />
      <a-form :colon="false" layout="vertical" :model="formConf" class="config-form">
        <a-form-item label="抄送设置">
          <zhpt-users-select v-model:value="formConf.circulateUser" buttonType="button" modalTitle="添加抄送人" multiple />
          <a-form-item class="!pt-10px">
            <template #label>抄送人范围<BasicHelp text="抄送人员增加人员选择范围附加条件" /></template>
            <zhpt-select v-model:value="formConf.extraRule" :options="extraCopyRuleOptions" />
          </a-form-item>
        </a-form-item>
      </a-form>
    </ScrollContainer>
  </section>
</template>
<script lang="ts" setup>
  import { ScrollContainer } from '/@/components/Container';
  const extraRuleOptions = [
    { id: 1, fullName: '无审批人范围' },
    { id: 6, fullName: '同一公司' },
    { id: 2, fullName: '同一部门' },
    { id: 3, fullName: '同一岗位' },
    { id: 4, fullName: '发起人上级' },
    { id: 5, fullName: '发起人下属' },
  ];
  const extraCopyRuleOptions = extraRuleOptions.map(o => (o.id === 1 ? { id: 1, fullName: '无抄送人范围' } : o));  
  const props = defineProps(['formConf']);
  defineOptions({ name: 'copyNode', inheritAttrs: false });
  defineExpose({ getContent });

  function getContent() {
    let content = '抄送人信息';
    return content;
  }
</script>
