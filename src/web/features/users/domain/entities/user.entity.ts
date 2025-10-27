export interface UserEntity {
  id: string;
  name?: string | null;
  email?: string | null;
  active?: boolean;
  createdAt?: string | null;
  roles?: string[];
  cpf?: string | null;
  birthDate?: string | null;
  nationality?: string | null;
  birthCity?: string | null;
  addressCep?: string | null;
  addressStreet?: string | null;
  addressNumber?: string | null;
  addressComplement?: string | null;
  addressDistrict?: string | null;
  addressCity?: string | null;
  addressState?: string | null;
}
