import type { PropType } from 'vue';

export const downloadFileProps = {
  fileId: { type: String, default: '' },
  fileName: { type: String, default: '' },
  files: { type: Array as PropType<Array<{ fileId: string; fileName?: string }>>, default: () => [] },
  multiple: { type: Boolean, default: false },
  showList: { type: Boolean, default: true },
  showDownloadAll: { type: Boolean, default: true },
  buttonText: { type: String, default: '下载附件' },
  disabled: { type: Boolean, default: false },
  showIcon: { type: Boolean, default: true },
};
