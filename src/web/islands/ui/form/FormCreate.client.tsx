import { useEffect, useMemo, useState } from "preact/hooks";
import type { JSX } from "preact";

export type FieldType =
  | "text"
  | "number"
  | "textarea"
  | "select"
  | "checkbox"
  | "hidden";

export interface FieldOption {
  value: string;
  label: string;
}

export interface FieldDef {
  name: string;
  label: string;
  type: FieldType;
  placeholder?: string;
  required?: boolean;
  defaultValue?: unknown;
  options?: FieldOption[]; // select
  // Validação e transformação opcionais
  validate?: (value: unknown, values: Record<string, unknown>) => string | null;
  parse?: (value: unknown) => unknown;
  when?: (values: Record<string, unknown>) => boolean; // controle condicional
  inputProps?:
    & JSX.HTMLAttributes<HTMLInputElement>
    & JSX.HTMLAttributes<HTMLTextAreaElement>;
}

export interface FormCreateProps {
  action: string;
  method?: "POST" | "PUT" | "PATCH";
  headers?: Record<string, string>;
  fields: FieldDef[];
  initialValues?: Record<string, unknown>;
  submitLabel?: string;
  resetOnSuccess?: boolean;
  encode?: "form" | "json"; // padrão: form (compatível SSR)
  onSuccess?: (payload: unknown, ctx: { reset: () => void }) => void;
  onError?: (err: { message: string; details?: unknown }) => void;
  class?: string;
  successEvent?: string; // dispara evento global com payload
  actionsInline?: boolean; // renderiza ações em linha
  actionsClass?: string; // classes extras no container de ações
  extraActions?: JSX.Element; // ações adicionais ao lado do submit
}

const coerceString = (v: unknown): string => (v == null ? "" : String(v));

export default function FormCreate({
  action,
  method = "POST",
  headers,
  fields,
  initialValues,
  submitLabel = "Salvar",
  resetOnSuccess = true,
  encode = "form",
  onSuccess,
  onError,
  class: className = "space-y-3",
  successEvent,
  actionsInline = false,
  actionsClass,
  extraActions,
}: FormCreateProps) {
  const initial = useMemo(() => {
    const acc: Record<string, unknown> = { ...(initialValues ?? {}) };
    for (const f of fields) {
      if (acc[f.name] == null && f.defaultValue != null) {
        acc[f.name] = f.defaultValue;
      }
      if (acc[f.name] == null) {
        acc[f.name] = f.type === "checkbox" ? false : "";
      }
    }
    return acc;
  }, [fields, initialValues]);

  const [values, setValues] = useState<Record<string, unknown>>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => setValues(initial), [initial]);

  const setField = (name: string, value: unknown) => {
    setValues((v) => ({ ...v, [name]: value }));
  };

  const reset = () => {
    setValues(initial);
    setErrors({});
    setFormError(null);
  };

  const visible = (f: FieldDef) => (!f.when ? true : f.when(values));

  const validateAll = (): boolean => {
    const nextErrors: Record<string, string> = {};
    for (const f of fields) {
      if (!visible(f)) continue;
      const v = values[f.name];
      if (f.required) {
        const isEmpty = f.type === "checkbox"
          ? v !== true
          : !String(v ?? "").trim();
        if (isEmpty) {
          nextErrors[f.name] = "Campo obrigatório";
          continue;
        }
      }
      if (f.validate) {
        const msg = f.validate(v, values);
        if (msg) nextErrors[f.name] = msg;
      }
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const buildBody = () => {
    // Aplica parse por campo quando definido
    const parsed: Record<string, unknown> = {};
    for (const f of fields) {
      if (!visible(f)) continue;
      const raw = values[f.name];
      parsed[f.name] = f.parse ? f.parse(raw) : raw;
    }
    if (encode === "json") {
      return JSON.stringify(parsed);
    }
    const fd = new FormData();
    for (const [k, v] of Object.entries(parsed)) {
      fd.append(k, v == null ? "" : String(v));
    }
    return fd;
  };

  const onSubmit = async (e: Event) => {
    e.preventDefault();
    setFormError(null);
    if (!validateAll()) return;
    setLoading(true);
    try {
      const body = buildBody();
      const res = await fetch(action, {
        method,
        credentials: "include",
        headers: {
          ...(encode === "json" ? { "content-type": "application/json" } : {}),
          Accept: "application/json",
          ...(headers ?? {}),
        },
        body: body as BodyInit,
      });
      const contentType = res.headers.get("content-type") ?? "";
      const data = contentType.includes("application/json")
        ? await res.json()
        : await res.text();
      if (!res.ok) {
        const message = (data && (data.message || data.error)) ||
          `Falha (${res.status})`;
        setFormError(String(message));
        onError?.({ message: String(message), details: data });
        return;
      }
      onSuccess?.(data, { reset });
      if (successEvent) {
        try {
          globalThis.dispatchEvent(
            new CustomEvent(successEvent, { detail: data }),
          );
        } catch {
          /* noop */
        }
      }
      if (resetOnSuccess) reset();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Falha inesperada";
      setFormError(message);
      onError?.({ message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form class={className} action={action} method={method} onSubmit={onSubmit}>
      {formError && (
        <div class="rounded-xl border border-error/30 bg-error/10 px-4 py-3 text-sm text-error">
          {formError}
        </div>
      )}
      {fields.filter(visible).map((f) => (
        <div class="form-control w-full">
          {f.type !== "hidden" && (
            <span class="label-text text-base-content/80">{f.label}</span>
          )}
          {renderField(f, values[f.name], (val) => setField(f.name, val))}
          {errors[f.name] && (
            <span class="mt-1 text-xs text-error">{errors[f.name]}</span>
          )}
        </div>
      ))}
      <div
        class={`${actionsInline ? "flex items-center gap-3" : ""} ${
          actionsClass ?? ""
        }`}
      >
        <button type="submit" class="btn btn-primary" disabled={loading}>
          {loading ? "Enviando..." : submitLabel}
        </button>
        {extraActions ?? null}
      </div>
    </form>
  );
}

function renderField(
  f: FieldDef,
  value: unknown,
  onChange: (v: unknown) => void,
): JSX.Element {
  const common = f.inputProps ?? {};
  switch (f.type) {
    case "hidden":
      return (
        <input
          type="hidden"
          name={f.name}
          value={coerceString(value)}
          {...common}
        />
      );
    case "textarea":
      return (
        <textarea
          name={f.name}
          rows={Number(common.rows ?? 4)}
          class={`textarea textarea-bordered w-full ${common.class ?? ""}`}
          placeholder={f.placeholder}
          value={coerceString(value)}
          onInput={(e) => onChange((e.target as HTMLTextAreaElement).value)}
          required={f.required}
        />
      );
    case "select":
      return (
        <select
          name={f.name}
          class={`select select-bordered w-full ${common.class ?? ""}`}
          value={coerceString(value)}
          onInput={(e) => onChange((e.target as HTMLSelectElement).value)}
          required={f.required}
        >
          {(f.options ?? []).map((op) => (
            <option value={op.value}>{op.label}</option>
          ))}
        </select>
      );
    case "checkbox":
      return (
        <input
          type="checkbox"
          name={f.name}
          class={`checkbox ${common.class ?? ""}`}
          checked={Boolean(value)}
          onInput={(e) => onChange((e.target as HTMLInputElement).checked)}
          required={f.required}
        />
      );
    case "number":
      return (
        <input
          type="number"
          name={f.name}
          class={`input input-bordered w-full ${common.class ?? ""}`}
          placeholder={f.placeholder}
          value={coerceString(value)}
          onInput={(e) => onChange((e.target as HTMLInputElement).value)}
          required={f.required}
          step={(f.inputProps as
            | JSX.HTMLAttributes<HTMLInputElement>
            | undefined)
            ?.step ?? "any"}
        />
      );
    case "text":
    default:
      return (
        <input
          type="text"
          name={f.name}
          class={`input input-bordered w-full ${common.class ?? ""}`}
          placeholder={f.placeholder}
          value={coerceString(value)}
          onInput={(e) => onChange((e.target as HTMLInputElement).value)}
          required={f.required}
        />
      );
  }
}
