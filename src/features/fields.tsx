import { B, Input, Select } from "@/components/shared/common";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import type { Row } from "@/entities/model";
import type { ReactNode } from "react";

export function Field({
  label,
  value,
  on,
  type = "text",
  options,
  id,
  error,
}: {
  label: string;
  value?: string | number;
  on: (s: string) => void;
  type?: string;
  options?: (string | { id: string; name?: string })[];
  id?: string;
  error?: string;
}) {
  return (
    <label className="v-field">
      <span className="text-xs font-medium text-foreground">{label}</span>
      {options ? (
        <Select
          label={label}
          opts={options.map((o) =>
            typeof o === "string" ? o : { id: o.id, name: o.name || o.id },
          )}
          v={String(value ?? "")}
          on={on}
        />
      ) : type === "textarea" ? (
        <Textarea
          rows={3}
          value={value ?? ""}
          onChange={(e) => on(e.target.value)}
        />
      ) : (
        <Input
          id={id}
          type={type}
          value={value ?? ""}
          onChange={(e) => on(e.target.value)}
        />
      )}
      {error && <small className="err">{error}</small>}
    </label>
  );
}

export function Fields({
  row,
  on,
  fields,
}: {
  row: Row;
  on: (r: Row) => void;
  fields: Record<string, string | [string, string | string[]]>;
}) {
  return (
    <div className="v-fields">
      {Object.entries(fields).map(([k, f]) => {
        const [label, type] = typeof f === "string" ? [f, "text"] : f;
        return (
          <Field
            key={k}
            label={label}
            options={Array.isArray(type) ? type : undefined}
            type={typeof type === "string" ? type : undefined}
            value={row[k]}
            on={(s) => on({ ...row, [k]: s })}
          />
        );
      })}
    </div>
  );
}

export function Check({
  label,
  on,
  checked,
}: {
  label: string;
  on: (v: boolean) => void;
  checked: boolean;
}) {
  return (
    <label className="inline-flex items-center gap-2 text-sm text-foreground cursor-pointer select-none">
      <input
        type="checkbox"
        className="size-4 rounded border-input accent-primary"
        checked={checked}
        onChange={(e) => on(e.target.checked)}
      />
      <span>{label}</span>
    </label>
  );
}

export function Multi({
  items,
  ids,
  on,
}: {
  items: { id: string; name?: string }[];
  ids: string[];
  on: (a: string[]) => void;
}) {
  if (!items.length)
    return (
      <p className="text-xs text-muted-foreground">
        Пока ничего не добавлено — создайте элемент ниже.
      </p>
    );
  return (
    <div className="flex flex-wrap gap-3">
      {items.map((r) => (
        <div
          key={r.id}
          className="rounded-md border bg-background px-3 py-1.5"
        >
          <Check
            label={r.name || r.id}
            checked={ids.includes(r.id)}
            on={(v) => on(v ? [...ids, r.id] : ids.filter((x) => x !== r.id))}
          />
        </div>
      ))}
    </div>
  );
}

export function Secondary({
  children,
  on,
  disabled,
  size = "default",
}: {
  children: ReactNode;
  on: () => void;
  disabled?: boolean;
  size?: "default" | "sm" | "xs" | "lg" | "icon";
}) {
  return (
    <B variant="outline" size={size} disabled={disabled} onClick={on}>
      {children}
    </B>
  );
}

export function Avatar({ agent }: { agent: Row }) {
  return (
    <span className="inline-flex items-center gap-2 font-medium text-foreground">
      {agent.photo ? (
        <img className="avatar" alt="" src={agent.photo} />
      ) : (
        <span
          className="avatar"
          style={{ background: agent.color || "#e4e4e7" }}
        >
          {agent.name?.[0] || "?"}
        </span>
      )}
      <span>{agent.name}</span>
    </span>
  );
}

const statusVariant: Record<
  string,
  "default" | "secondary" | "destructive" | "outline" | "success" | "warning" | "info"
> = {
  Активна: "success",
  Подключён: "success",
  Готов: "success",
  answered: "success",
  active: "outline",
  Запланирована: "info",
  "Ожидает перезвонов": "info",
  ringing: "info",
  dialing: "info",
  "На паузе": "warning",
  "На проверке": "warning",
  manager_review: "warning",
  busy: "warning",
  no_answer: "warning",
  callback_evening: "info",
  schedule_date: "info",
  retry: "warning",
  Остановлена: "destructive",
  Ошибка: "destructive",
  failed: "destructive",
  rejected: "destructive",
  refused_do_not_call: "destructive",
  refused_non_target: "warning",
  Завершена: "secondary",
  Черновик: "outline",
  Отключён: "outline",
  complete: "secondary",
};

export function StatusBadge({
  value,
  label,
}: {
  value?: string;
  label?: string;
}) {
  const text = label || value || "—";
  const variant = (value && statusVariant[value]) || "outline";
  return <Badge variant={variant}>{text}</Badge>;
}
