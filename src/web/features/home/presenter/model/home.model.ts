import type { HomeGreeting } from "../../domain/entities/home.entity.ts";
import type { ProductsViewModel } from "../../../products/presenter/model/products.model.ts";
import type { OrdersViewModel } from "../../../orders/presenter/model/orders.model.ts";

export type HomeSection =
  | "dashboard"
  | "orders"
  | "chat"
  | "settings"
  | "products"
  | "users";

export interface HomeFormLinks {
  createAccount: string;
  forgotPassword: string;
}

export interface HomeViewModel {
  projectName: string;
  greeting: HomeGreeting;
  formTitle: string;
  submitLabel: string;
  formLinks: HomeFormLinks;
  section?: HomeSection;
  productsVm?: ProductsViewModel;
  ordersVm?: OrdersViewModel;
}
