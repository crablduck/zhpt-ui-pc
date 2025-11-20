import { withInstall } from '/@/utils';
import type { ExtractPropTypes } from 'vue';
import ReferenceFormTable from './src/ReferenceFormTable.vue';
import { referenceFormTableProps } from './src/props';

export const ZhptReferenceFormTable = withInstall(ReferenceFormTable);
export declare type ReferenceFormTableProps = Partial<ExtractPropTypes<typeof referenceFormTableProps>>;
