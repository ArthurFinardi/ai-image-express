import { UsersPage } from "./presenter/page/users.page.tsx";
import { createUsersViewModel } from "./presenter/viewmodel/users.viewmodel.ts";
export type { UsersViewModel } from "./presenter/model/users.model.ts";

export const loadUsersFeature = async () => {
  const vm = await createUsersViewModel();
  return { UsersPage, vm };
};

export { UsersPage };
