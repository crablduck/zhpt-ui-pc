import { withInstall } from '/@/utils';
import DatePicker from './src/DatePicker.vue';
import DateRange from './src/DateRange.vue';
import TimePicker from './src/TimePicker.vue';
import TimeRange from './src/TimeRange.vue';
import DateTimeRange from './src/DateTimeRange.vue';

export const ZhptDatePicker = withInstall(DatePicker);
export const ZhptDateRange = withInstall(DateRange);
export const ZhptTimePicker = withInstall(TimePicker);
export const ZhptTimeRange = withInstall(TimeRange);
export const ZhptDateTimeRange = withInstall(DateTimeRange);
