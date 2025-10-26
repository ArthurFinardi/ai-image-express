import { type ComponentChildren, toChildArray, type VNode } from "preact";

type ColChild = VNode<Record<string, unknown>> & {
  props?: Record<string, unknown>;
};

export type HomeColumnProps = {
  span?: number; // 1..12; undefined => auto (expande)
  children: ComponentChildren;
};

export const HomeColumn = (_props: HomeColumnProps) => null;

export const HomeColumns = (
  { children }: { children: ComponentChildren },
) => {
  const arr = toChildArray(children) as ColChild[];
  const specifiedSpans = arr.map((c) => (
    (c?.props?.span != null && Number.isFinite(Number(c.props.span)))
      ? Math.min(12, Math.max(1, Number(c.props.span)))
      : null
  ));
  const totalSpecified = specifiedSpans.reduce<number>(
    (s, v) => s + (v ?? 0),
    0,
  );
  const unspecifiedCount = specifiedSpans.filter((v) => v == null).length;
  const remaining = Math.max(1, 12 - Math.min(12, totalSpecified));
  const baseAuto = unspecifiedCount > 0
    ? Math.max(1, Math.floor(remaining / unspecifiedCount))
    : 0;
  let leftover = unspecifiedCount > 0
    ? Math.max(0, remaining - baseAuto * unspecifiedCount)
    : 0;

  const renderChild = (c: ColChild, idx: number) => {
    const s = specifiedSpans[idx];
    let span = s ?? baseAuto;
    if (s == null && leftover > 0) {
      span += 1;
      leftover -= 1;
    }
    // fallback safety
    span = Math.min(12, Math.max(1, span));
    return (
      <div
        class="h-full min-h-0 min-w-0 flex flex-col"
        style={{ gridColumn: `span ${span} / span ${span}` }}
      >
        {/* children of HomeColumn */}
        {c.props?.children as ComponentChildren}
      </div>
    );
  };

  return (
    <div class="grid h-full w-full min-h-0 grid-cols-12 gap-4">
      {arr.map(renderChild)}
    </div>
  );
};
