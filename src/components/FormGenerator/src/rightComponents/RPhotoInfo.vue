<template>
  <a-form-item label="图片宽度">
    <a-input-number v-model:value="activeData.imageWidth" placeholder="请输入" :min="100" :max="500" :precision="0">
      <template #addonAfter>px</template>
    </a-input-number>
  </a-form-item>
  <a-form-item label="图片高度">
    <a-input-number v-model:value="activeData.imageHeight" placeholder="请输入" :min="100" :max="600" :precision="0">
      <template #addonAfter>px</template>
    </a-input-number>
  </a-form-item>
  <a-form-item label="文件大小">
    <a-input-number v-model:value="activeData.fileSize" placeholder="请输入" :min="1" :precision="0">
      <template #addonAfter>
        <a-select v-model:value="activeData.sizeUnit" style="width: 66px">
          <a-select-option value="KB">KB</a-select-option>
          <a-select-option value="MB">MB</a-select-option>
        </a-select>
      </template>
    </a-input-number>
  </a-form-item>
  <a-form-item label="信息标题">
    <a-input v-model:value="activeData.infoLabel" placeholder="请输入信息标题" />
  </a-form-item>
  <a-form-item>
    <template #label>
      信息字段
      <BasicHelp text="配置要显示的信息字段，从表单字段中选择" />
    </template>
    <div class="info-fields-config">
      <div class="field-item" v-for="(field, index) in activeData.infoFields" :key="index">
        <a-input v-model:value="field.label" placeholder="标签名" style="width: 35%; margin-right: 8px" />
        <zhpt-select 
          v-model:value="field.field" 
          placeholder="选择字段" 
          style="width: 45%; margin-right: 8px"
          :options="fieldOptions"
          showSearch
          allowClear
          @change="onFieldChange(field, $event)"
        />
        <a-button type="link" danger @click="removeField(index)">
          <DeleteOutlined />
        </a-button>
      </div>
      <a-button type="dashed" block @click="addField">
        <PlusOutlined />
        添加字段
      </a-button>
    </div>
  </a-form-item>
  <a-form-item label="上传按钮文字">
    <a-input v-model:value="activeData.uploadButtonText" placeholder="请输入" />
  </a-form-item>
  <a-form-item label="删除按钮文字">
    <a-input v-model:value="activeData.deleteButtonText" placeholder="请输入" />
  </a-form-item>
</template>

<script lang="ts" setup>
  import { computed, unref } from 'vue';
  import { PlusOutlined, DeleteOutlined } from '@ant-design/icons-vue';
  import { BasicHelp } from '/@/components/Basic';

  defineOptions({ inheritAttrs: false });
  const props = defineProps(['activeData', 'drawingList']);

  // 获取表单所有字段列表
  const fieldOptions = computed(() => {
    const list: any[] = [];
    const loop = data => {
      if (!data) return;
      if (Array.isArray(data)) {
        data.forEach(item => loop(item));
      } else {
        if (data.__config__ && data.__config__.children && Array.isArray(data.__config__.children)) {
          loop(data.__config__.children);
        }
        // 只收集有vModel的字段（表单控件）
        if (data.__vModel__ && data.__config__) {
          list.push({
            id: data.__vModel__,
            fullName: data.__config__.label ? `${data.__vModel__} (${data.__config__.label})` : data.__vModel__,
          });
        }
      }
    };
    loop(unref(props.drawingList));
    return list;
  });

  function addField() {
    if (!props.activeData.infoFields) {
      props.activeData.infoFields = [];
    }
    props.activeData.infoFields.push({
      label: '字段' + (props.activeData.infoFields.length + 1),
      field: '',
    });
  }

  function removeField(index: number) {
    props.activeData.infoFields.splice(index, 1);
  }

  // 当选择字段时，自动填充label
  function onFieldChange(field, fieldValue) {
    if (!fieldValue) return;
    const selectedField = fieldOptions.value.find(f => f.id === fieldValue);
    if (selectedField && selectedField.fullName) {
      // 如果有label，提取label部分
      const match = selectedField.fullName.match(/\((.+)\)/);
      if (match && match[1]) {
        field.label = match[1];
      }
    }
  }
</script>

<style lang="less" scoped>
  .info-fields-config {
    .field-item {
      display: flex;
      align-items: center;
      margin-bottom: 8px;
    }
  }
</style>
