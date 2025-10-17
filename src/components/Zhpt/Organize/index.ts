import { withInstall } from '/@/utils';
import OrganizeSelect from './src/OrganizeSelect.vue';
import DepSelect from './src/DepSelect.vue';
import PosSelect from './src/PosSelect.vue';
import GroupSelect from './src/GroupSelect.vue';
import RoleSelect from './src/RoleSelect.vue';
import UserSelect from './src/UserSelect.vue';
import UsersSelect from './src/UsersSelect.vue';
import ScopedUsersSelect from './src/ScopedUsersSelect.vue';

export const ZhptOrganizeSelect = withInstall(OrganizeSelect);
export const ZhptDepSelect = withInstall(DepSelect);
export const ZhptPosSelect = withInstall(PosSelect);
export const ZhptGroupSelect = withInstall(GroupSelect);
export const ZhptRoleSelect = withInstall(RoleSelect);
export const ZhptUserSelect = withInstall(UserSelect);
export const ZhptUsersSelect = withInstall(UsersSelect);
export const ZhptScopedUsersSelect = withInstall(ScopedUsersSelect);
