export type ViaCepAddress = {
  cep: string;
  street: string;
  district: string;
  city: string;
  state: string;
};

const sanitizeCep = (v: string) => v.replace(/\D/g, "").slice(0, 8);

export async function fetchAddressByCep(
  rawCep: string,
): Promise<ViaCepAddress | null> {
  const cep = sanitizeCep(rawCep);
  if (cep.length !== 8) return null;
  try {
    const res = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
    const data = await res.json().catch(() => ({} as Record<string, unknown>));
    if (!res.ok || (data as Record<string, unknown>)["erro"]) return null;
    return {
      cep,
      street: String((data as Record<string, unknown>)["logradouro"] ?? ""),
      district: String((data as Record<string, unknown>)["bairro"] ?? ""),
      city: String((data as Record<string, unknown>)["localidade"] ?? ""),
      state: String((data as Record<string, unknown>)["uf"] ?? ""),
    };
  } catch (_) {
    return null;
  }
}
