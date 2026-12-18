"use client";

import {
  useCallback, useEffect, useMemo, useReducer, useRef, useState,
} from "react";
import type {
  Category, Dimension, LengthUnit, Subject,
} from "@/types/content";
import { describeMissing, resolveDeepLink } from "@/lib/comparison/deeplink";
import { ANIMAL_TOOL_DIMENSIONS, DIMENSIONS } from "@/lib/comparison/dimensions";
import {
  LENGTH_UNITS, formatLength, fromCm, parseLengthInput, roundTo,
} from "@/lib/comparison/units";
import { layoutComparison } from "@/lib/comparison/layout";
import { buildComparisonStats } from "@/lib/comparison/stats";
import {
  MAX_SUBJECTS, clampName, decodeShareState, encodeShareState, stateFromSubjects,
} from "@/lib/comparison/share";
import { shapeForDimension, shapeSupports } from "@/lib/silhouette/shapes";
import { Silhouette } from "@/components/silhouette/Silhouette";
import { exportSvgToPng } from "@/lib/export/png";
import { track } from "@/lib/analytics/track";
import { ComparisonCanvas } from "./ComparisonCanvas";

export interface ToolEntityLite {
  slug: string;
  name: string;
  category: Category;
  subcategory: string;
  shape: string;
  values: Partial<Record<Dimension, number>>;
}

export interface ComparisonToolProps {
  entities: ToolEntityLite[];
  tool: "people" | "animals";
  dimensions: Dimension[];
  defaultDimension: Dimension;
  initialSubjects?: Array<{ slug?: string; name: string; valueCm: number; shape?: string; category?: Category }>;
  minCanvasWidth?: number;
}

const PALETTE = [
  "#1d4ed8", "#dc2626", "#0f766e", "#7c3aed", "#b45309",
  "#be185d", "#0e7490", "#4d7c0f", "#4338ca", "#a16207",
];

/** Figures offered in the quick-add panel, with the height they open with. */
const PERSON_FIGURES = [
  { shape: "human-male-front", label: "Male", defaultCm: 175 },
  { shape: "human-female-front", label: "Female", defaultCm: 162 },
  { shape: "human-child-front", label: "Child", defaultCm: 120 },
] as const;

type PersonFigure = (typeof PERSON_FIGURES)[number];

let idCounter = 0;
const nextId = () => `s${Date.now().toString(36)}${(idCounter += 1).toString(36)}`;

function makeSubject(input: {
  name: string; valueCm: number; shape: string; category: Category;
  color: string; slug?: string; dimensions?: Dimension[];
}): Subject {
  return {
    id: nextId(),
    name: input.name,
    valueCm: input.valueCm,
    shape: input.shape,
    category: input.category,
    dimensions: input.dimensions,
    color: input.color,
    entitySlug: input.slug,
    isCustom: !input.slug,
  };
}

interface State {
  dimension: Dimension;
  unit: LengthUnit;
  subjects: Subject[];
  showRuler: boolean;
  showValues: boolean;
  notice: string | null;
}

type Action =
  | { type: "add"; subject: Subject }
  | { type: "update"; id: string; valueCm: number }
  | { type: "remove"; id: string }
  | { type: "clear" }
  | { type: "dimension"; dimension: Dimension }
  | { type: "setSubjects"; dimension: Dimension; subjects: Subject[] }
  | { type: "unit"; unit: LengthUnit }
  | { type: "toggleRuler" }
  | { type: "toggleValues" }
  | { type: "notice"; notice: string | null }
  | { type: "restore"; dimension: Dimension; unit: LengthUnit; subjects: Subject[] };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "add":
      if (state.subjects.length >= MAX_SUBJECTS) {
        return { ...state, notice: `You can compare up to ${MAX_SUBJECTS} subjects at once.` };
      }
      return { ...state, subjects: [...state.subjects, action.subject], notice: null };
    case "update":
      // An edited value no longer matches the catalogue, so it becomes custom.
      return {
        ...state,
        subjects: state.subjects.map((s) =>
          s.id === action.id
            ? { ...s, valueCm: action.valueCm, entitySlug: undefined, isCustom: true }
            : s,
        ),
        notice: null,
      };
    case "remove":
      return { ...state, subjects: state.subjects.filter((s) => s.id !== action.id), notice: null };
    case "clear":
      return { ...state, subjects: [], notice: null };
    case "dimension": {
      const compatible = state.subjects.filter((s) =>
        s.dimensions
          ? s.dimensions.includes(action.dimension)
          : shapeSupports(s.shape, s.category, action.dimension),
      );
      const dropped = state.subjects.length - compatible.length;
      return {
        ...state,
        dimension: action.dimension,
        subjects: compatible,
        notice: dropped
          ? `${dropped} subject${dropped > 1 ? "s" : ""} had no ${action.dimension.replace(/_/g, " ")} measurement and was removed.`
          : null,
      };
    }
    case "setSubjects": {
      const dropped = state.subjects.length - action.subjects.length;
      return {
        ...state,
        dimension: action.dimension,
        subjects: action.subjects,
        notice: dropped
          ? `${dropped} subject${dropped > 1 ? "s" : ""} had no ${action.dimension.replace(/_/g, " ")} measurement and was removed.`
          : null,
      };
    }
    case "unit":
      return { ...state, unit: action.unit };
    case "toggleRuler":
      return { ...state, showRuler: !state.showRuler };
    case "toggleValues":
      return { ...state, showValues: !state.showValues };
    case "notice":
      return { ...state, notice: action.notice };
    case "restore":
      return {
        ...state,
        dimension: action.dimension,
        unit: action.unit,
        subjects: action.subjects,
        notice: null,
      };
    default:
      return state;
  }
}

function buildInitial(
  props: ComparisonToolProps,
  entities: ToolEntityLite[],
): Subject[] {
  if (props.initialSubjects?.length) {
    return props.initialSubjects.slice(0, MAX_SUBJECTS).map((item, index) => {
      const match = item.slug ? entities.find((e) => e.slug === item.slug) : undefined;
      return makeSubject({
        name: item.name,
        valueCm: item.valueCm,
        shape: item.shape ?? match?.shape ?? (props.tool === "people" ? "human-neutral-front" : "bigcat-side"),
        category: item.category ?? match?.category ?? (props.tool === "people" ? "person" : "animal"),
        color: PALETTE[index % PALETTE.length],
        slug: item.slug,
      });
    });
  }
  return [];
}

export function ComparisonTool(props: ComparisonToolProps) {
  const { entities, tool, dimensions, defaultDimension } = props;
  const [state, dispatch] = useReducer(reducer, {
    dimension: defaultDimension,
    unit: "cm",
    subjects: buildInitial(props, entities),
    showRuler: true,
    showValues: true,
    notice: null,
  } as State);

  const [query, setQuery] = useState("");
  const [customName, setCustomName] = useState("");
  const [customValue, setCustomValue] = useState("");
  const [customUnit, setCustomUnit] = useState<LengthUnit>("cm");
  const [showCustom, setShowCustom] = useState(false);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Quick-add state for the people tool: figure + height + optional name.
  const [personShape, setPersonShape] = useState<string>(PERSON_FIGURES[0].shape);
  const [personName, setPersonName] = useState("");
  const [heightText, setHeightText] = useState<string>(String(PERSON_FIGURES[0].defaultCm));
  const [feetText, setFeetText] = useState("");
  const [inchText, setInchText] = useState("");
  const heightInputRef = useRef<HTMLInputElement>(null);

  // Inline height editing on an existing chip.
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [editFeet, setEditFeet] = useState("");
  const [editInch, setEditInch] = useState("");
  const committingRef = useRef<string | null>(null);

  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [containerWidth, setContainerWidth] = useState(960);
  const hydrated = useRef(false);

  // Restore shared state from the URL once mounted.
  useEffect(() => {
    if (hydrated.current) return;
    hydrated.current = true;
    const params = new URLSearchParams(window.location.search);

    // Deep link from an entity or comparison page: ?add=slug,slug&dim=...
    const addParam = params.get("add");
    if (addParam) {
      const requested = params.get("dim") as Dimension | null;
      const dim = requested && dimensions.includes(requested) ? requested : defaultDimension;
      // A slug that does not resolve must be reported: a shared or indexed link
      // that silently drops a subject looks like a broken page to the visitor.
      const { resolved, missing } = resolveDeepLink(addParam, entities, dim, MAX_SUBJECTS);
      const seeded = resolved.map((item, index) =>
        makeSubject({
          name: item.entity.name,
          valueCm: item.valueCm,
          shape: item.entity.shape,
          category: item.entity.category,
          color: PALETTE[index % PALETTE.length],
          slug: item.slug,
          dimensions: Object.keys(item.entity.values) as Dimension[],
        }),
      );

      const unknown =
        missing.length > 0
          ? `We could not find ${describeMissing(missing)} in the dataset.`
          : null;

      if (seeded.length) {
        dispatch({ type: "restore", dimension: dim, unit: "cm", subjects: seeded });
        if (unknown) {
          dispatch({ type: "notice", notice: `${unknown} The rest of the comparison is shown.` });
        }
        setQuery("");
        return;
      }
      if (unknown) {
        dispatch({
          type: "notice",
          notice: `${unknown} Showing a sample comparison instead.`,
        });
      }
    }

    const raw = params.get("state");
    const decoded = decodeShareState(raw);
    if (!decoded) return;
    if (decoded.d !== defaultDimension && !dimensions.includes(decoded.d)) return;
    const restored: Subject[] = decoded.s
      .map((item, index) => {
        const match =
          (item.s ? entities.find((e) => e.slug === item.s) : undefined) ??
          entities.find((e) => e.name === item.n);
        if (match && match.values[decoded.d] !== undefined) {
          return makeSubject({
            name: match.name,
            valueCm: match.values[decoded.d] as number,
            shape: match.shape,
            category: match.category,
            color: item.c ?? PALETTE[index % PALETTE.length],
            slug: match.slug,
            dimensions: Object.keys(match.values) as Dimension[],
          });
        }
        if (!Number.isFinite(item.v) || item.v <= 0) return null;
        return makeSubject({
          name: item.n || "Custom",
          valueCm: item.v,
          shape: item.k,
          category: tool === "people" ? "person" : "animal",
          color: item.c ?? PALETTE[index % PALETTE.length],
          dimensions,
        });
      })
      .filter((s): s is Subject => s !== null);
    const seen = new Set<string>();
    const deduped = restored.filter((subject) => {
      const key = subject.entitySlug ?? `${subject.name}:${subject.valueCm}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    if (deduped.length) {
      dispatch({ type: "restore", dimension: decoded.d, unit: decoded.u, subjects: deduped });
      track("comparison_restored", { tool_type: tool, subject_count: restored.length });
    }
  }, [defaultDimension, dimensions, entities, tool]);

  // Measure the canvas container so text stays at a readable pixel size.
  useEffect(() => {
    const el = canvasWrapRef.current;
    if (!el) return;
    const update = () => setContainerWidth(el.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const orientation = DIMENSIONS[state.dimension].orientation;

  const canvasWidth = useMemo(() => {
    const base = Math.max(containerWidth, props.minCanvasWidth ?? 560);
    if (orientation === "horizontal") return base;
    return Math.max(base, state.subjects.length * 96);
  }, [containerWidth, orientation, props.minCanvasWidth, state.subjects.length]);

  const canvasHeight = useMemo(() => {
    if (orientation === "horizontal") {
      return Math.max(260, state.subjects.length * 118 + 120);
    }
    return canvasWidth < 520 ? 460 : 600;
  }, [orientation, state.subjects.length, canvasWidth]);

  const layout = useMemo(
    () =>
      layoutComparison(
        state.subjects.map((s) => {
          const { aspect, span } = shapeForDimension(s.shape, s.category, state.dimension);
          const [from, to] = span;
          const isHorizontal = orientation === "horizontal";
          return {
            id: s.id,
            name: s.name,
            valueCm: s.valueCm,
            aspect,
            verticalSpan: isHorizontal ? [0, 1] : [from, to],
            horizontalSpan: isHorizontal ? [from, to] : [0, 1],
          } as const;
        }),
        state.dimension,
        {
          width: canvasWidth,
          height: canvasHeight,
          showRuler: state.showRuler,
          padding: { top: 68, bottom: 62, left: state.showRuler ? 62 : 24, right: 24 },
        },
      ),
    [state.subjects, state.dimension, state.showRuler, canvasWidth, canvasHeight, orientation],
  );

  const stats = useMemo(
    () =>
      buildComparisonStats(
        state.subjects.map((s) => ({
          id: s.id, name: s.name, valueCm: s.valueCm, dimension: state.dimension,
        })),
      ),
    [state.subjects, state.dimension],
  );

  const available = useMemo(() => {
    return entities.filter((e) => e.values[state.dimension] !== undefined);
  }, [entities, state.dimension]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const chosen = new Set(state.subjects.map((s) => s.entitySlug).filter(Boolean));
    const pool = available.filter((e) => !chosen.has(e.slug));
    if (!q) return pool.slice(0, 8);
    return pool
      .filter((e) => e.name.toLowerCase().includes(q) || e.subcategory.includes(q))
      .slice(0, 10);
  }, [available, query, state.subjects]);

  const switchDimension = useCallback(
    (dimension: Dimension) => {
      if (dimension === state.dimension) return;
      const next = state.subjects
        .map((subject) => {
          if (subject.entitySlug) {
            const entity = entities.find((e) => e.slug === subject.entitySlug);
            const value = entity?.values[dimension];
            if (!entity || value === undefined) return null;
            return { ...subject, valueCm: value };
          }
          if (subject.dimensions && !subject.dimensions.includes(dimension)) return null;
          return subject;
        })
        .filter((subject): subject is Subject => subject !== null);
      dispatch({ type: "setSubjects", dimension, subjects: next });
      setQuery("");
      track("dimension_changed", {
        from_dimension: state.dimension,
        to_dimension: dimension,
      });
    },
    [state.subjects, state.dimension, entities],
  );

  const addEntity = useCallback((entity: ToolEntityLite) => {
    const value = entity.values[state.dimension];
    if (value === undefined) {
      dispatch({
        type: "notice",
        notice: `${entity.name} has no ${DIMENSIONS[state.dimension].shortLabel.toLowerCase()} measurement, so it cannot join this comparison.`,
      });
      return;
    }
    if (state.subjects.length >= MAX_SUBJECTS) {
      dispatch({ type: "notice", notice: `You can compare up to ${MAX_SUBJECTS} subjects at once.` });
      return;
    }
    dispatch({
      type: "add",
      subject: makeSubject({
        name: entity.name,
        valueCm: value,
        shape: entity.shape,
        category: entity.category,
        color: PALETTE[state.subjects.length % PALETTE.length],
        slug: entity.slug,
        dimensions: Object.keys(entity.values) as Dimension[],
      }),
    });
    track("subject_added", {
      tool_type: tool, entity_id: entity.slug, category: entity.category, is_custom: false,
    });
    setQuery("");
    setMenuOpen(false);
  }, [state.dimension, state.subjects.length, tool]);

  const addCustom = useCallback(() => {
    const cm = parseLengthInput(customValue, customUnit);
    const name = clampName(customName || "Custom subject");
    if (cm === null) {
      dispatch({ type: "notice", notice: "Enter a positive height between 1 cm and 1,000 m." });
      return;
    }
    if (state.subjects.length >= MAX_SUBJECTS) {
      dispatch({ type: "notice", notice: `You can compare up to ${MAX_SUBJECTS} subjects at once.` });
      return;
    }
    dispatch({
      type: "add",
      subject: makeSubject({
        name,
        valueCm: cm,
        shape: tool === "people" ? "human-neutral-front" : state.subjects[0]?.shape ?? "bear-side",
        category: tool === "people" ? "person" : "animal",
        color: PALETTE[state.subjects.length % PALETTE.length],
        dimensions,
      }),
    });
    track("subject_added", { tool_type: tool, is_custom: true });
    setCustomName("");
    setCustomValue("");
    setShowCustom(false);
  }, [customName, customValue, customUnit, state.subjects, tool]);

  /** Write a centimetre value into whichever quick-add fields the unit uses. */
  const writeHeight = useCallback((cm: number, unit: LengthUnit) => {
    if (unit === "ft") {
      const totalInches = cm / 2.54;
      let feet = Math.floor(totalInches / 12);
      let inches = Math.round(totalInches - feet * 12);
      if (inches === 12) {
        feet += 1;
        inches = 0;
      }
      setFeetText(String(feet));
      setInchText(String(inches));
      setHeightText("");
      return;
    }
    const decimals = unit === "m" ? 2 : unit === "in" ? 1 : 0;
    setHeightText(String(roundTo(fromCm(cm, unit), decimals)));
    setFeetText("");
    setInchText("");
  }, []);

  /** Selecting a figure fills in its typical height so Enter alone adds it. */
  const pickFigure = useCallback(
    (figure: PersonFigure) => {
      setPersonShape(figure.shape);
      writeHeight(figure.defaultCm, state.unit);
      requestAnimationFrame(() => {
        heightInputRef.current?.focus();
        heightInputRef.current?.select();
      });
    },
    [state.unit, writeHeight],
  );

  const quickAddCm = useCallback((): number | null => {
    if (state.unit === "ft") {
      const feet = Number(feetText || 0);
      const inches = Number(inchText || 0);
      if (!Number.isFinite(feet) || !Number.isFinite(inches)) return null;
      const cm = (feet * 12 + inches) * 2.54;
      return cm >= 1 && cm <= 100000 ? cm : null;
    }
    return parseLengthInput(heightText, state.unit);
  }, [state.unit, heightText, feetText, inchText]);

  const addQuickPerson = useCallback(() => {
    if (state.subjects.length >= MAX_SUBJECTS) {
      dispatch({ type: "notice", notice: `You can compare up to ${MAX_SUBJECTS} subjects at once.` });
      return;
    }
    const cm = quickAddCm();
    if (cm === null) {
      dispatch({
        type: "notice",
        notice: `Enter a height first — e.g. ${state.unit === "ft" ? "5 ft 9 in" : "175 cm"}.`,
      });
      heightInputRef.current?.focus();
      return;
    }
    const figure = PERSON_FIGURES.find((f) => f.shape === personShape) ?? PERSON_FIGURES[0];
    dispatch({
      type: "add",
      subject: makeSubject({
        name: clampName(personName.trim() || figure.label),
        valueCm: cm,
        shape: figure.shape,
        category: "person",
        color: PALETTE[state.subjects.length % PALETTE.length],
        dimensions,
      }),
    });
    track("subject_added", {
      tool_type: tool, is_custom: true, method: "quick_add", figure: figure.shape,
    });
    // Keep the height so adding a second person of the same height stays one click.
    setPersonName("");
    requestAnimationFrame(() => {
      heightInputRef.current?.focus();
      heightInputRef.current?.select();
    });
  }, [
    state.subjects.length, state.unit, quickAddCm, personShape, personName,
    dimensions, tool,
  ]);

  const onQuickKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLInputElement>) => {
      if (event.key === "Enter") {
        event.preventDefault();
        addQuickPerson();
      }
    },
    [addQuickPerson],
  );

  const startEdit = useCallback(
    (subject: Subject) => {
      if (tool !== "people") return;
      setEditingId(subject.id);
      if (state.unit === "ft") {
        const totalInches = subject.valueCm / 2.54;
        const feet = Math.floor(totalInches / 12);
        setEditFeet(String(feet));
        setEditInch(String(Math.round(totalInches - feet * 12)));
        setEditValue("");
        return;
      }
      const decimals = state.unit === "m" ? 2 : state.unit === "in" ? 1 : 0;
      setEditValue(String(roundTo(fromCm(subject.valueCm, state.unit), decimals)));
      setEditFeet("");
      setEditInch("");
    },
    [tool, state.unit],
  );

  const cancelEdit = useCallback((id: string) => {
    committingRef.current = id;
    setEditingId(null);
    setTimeout(() => {
      committingRef.current = null;
    }, 0);
  }, []);

  const commitEdit = useCallback(
    (subject: Subject) => {
      // Enter and blur can both fire; only the first one commits.
      if (committingRef.current === subject.id) return;
      committingRef.current = subject.id;
      let cm: number | null;
      if (state.unit === "ft") {
        const feet = Number(editFeet || 0);
        const inches = Number(editInch || 0);
        cm = (feet * 12 + inches) * 2.54;
        if (!Number.isFinite(cm) || cm < 1 || cm > 100000) cm = null;
      } else {
        cm = parseLengthInput(editValue, state.unit);
      }
      setEditingId(null);
      setTimeout(() => {
        committingRef.current = null;
      }, 0);
      if (cm === null) {
        dispatch({ type: "notice", notice: "Enter a positive height, e.g. 175 cm." });
        return;
      }
      dispatch({ type: "update", id: subject.id, valueCm: cm });
      track("subject_value_edited", {
        tool_type: tool, entity_id: subject.entitySlug ?? "custom",
      });
    },
    [state.unit, editFeet, editInch, editValue, tool],
  );

  /** Switching units rewrites the typed height instead of silently changing its meaning. */
  const changeUnit = useCallback(
    (unit: LengthUnit) => {
      if (unit === state.unit) return;
      if (tool === "people") {
        const cm = quickAddCm();
        if (cm !== null) writeHeight(cm, unit);
      }
      dispatch({ type: "unit", unit });
      track("unit_changed", { from_unit: state.unit, to_unit: unit, dimension: state.dimension });
    },
    [state.unit, state.dimension, tool, quickAddCm, writeHeight],
  );

  const shareUrl = useMemo(() => {
    if (typeof window === "undefined") return "";
    const encoded = encodeShareState(
      stateFromSubjects(tool, state.dimension, state.unit, state.subjects),
    );
    return `${window.location.origin}${window.location.pathname}?state=${encoded}`;
  }, [state.subjects, state.dimension, state.unit, tool]);

  const onShare = useCallback(async () => {
    if (!state.subjects.length) {
      dispatch({ type: "notice", notice: "Add at least one subject before sharing." });
      return;
    }
    try {
      const url = `${window.location.origin}${window.location.pathname}?state=${encodeShareState(
        stateFromSubjects(tool, state.dimension, state.unit, state.subjects),
      )}`;
      await navigator.clipboard.writeText(url);
      window.history.replaceState({}, "", url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
      track("comparison_shared", { tool_type: tool, subject_count: state.subjects.length });
    } catch {
      dispatch({
        type: "notice",
        notice: "This browser blocked clipboard access. Copy the address bar URL instead.",
      });
    }
  }, [state.subjects, state.dimension, state.unit, tool]);

  const onExport = useCallback(async () => {
    if (!svgRef.current || !state.subjects.length) {
      dispatch({ type: "notice", notice: "Add at least one subject before exporting." });
      return;
    }
    setExporting(true);
    try {
      await exportSvgToPng(
        svgRef.current,
        `scalescope-${state.dimension.replace(/_/g, "-")}-comparison.png`,
      );
      track("image_exported", {
        tool_type: tool, dimension: state.dimension, subject_count: state.subjects.length,
      });
    } catch {
      dispatch({
        type: "notice",
        notice: "The PNG could not be generated in this browser. Try Chrome or Safari on desktop.",
      });
    } finally {
      setExporting(false);
    }
  }, [state.dimension, state.subjects.length, tool]);

  // Keep the shareable URL in sync without polluting history.
  useEffect(() => {
    if (!hydrated.current || !state.subjects.length) return;
    const encoded = encodeShareState(
      stateFromSubjects(tool, state.dimension, state.unit, state.subjects),
    );
    const url = `${window.location.pathname}?state=${encoded}`;
    window.history.replaceState({}, "", url);
  }, [state.subjects, state.dimension, state.unit, tool]);

  const canCompare = state.subjects.length >= 2 && stats.compatible;
  const unitButtons: LengthUnit[] = ["cm", "m", "ft", "in"];
  const activeFigure =
    PERSON_FIGURES.find((f) => f.shape === personShape) ?? PERSON_FIGURES[0];
  const maxed = state.subjects.length >= MAX_SUBJECTS;
  const defaultHeightText = String(
    roundTo(
      fromCm(activeFigure.defaultCm, state.unit),
      state.unit === "m" ? 2 : state.unit === "in" ? 1 : 0,
    ),
  );

  return (
    <div className="card overflow-hidden">
      <div className="border-b border-ink-200 bg-ink-50/60 px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center gap-2">
          {dimensions.length > 1 ? (
            <div className="flex flex-wrap gap-1 rounded-lg bg-white p-1 ring-1 ring-ink-200">
              {dimensions.map((dim) => (
                <button
                  key={dim}
                  type="button"
                  onClick={() => switchDimension(dim)}
                  aria-pressed={state.dimension === dim}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    state.dimension === dim
                      ? "bg-brand-600 text-white"
                      : "text-ink-600 hover:bg-ink-100"
                  }`}
                >
                  {DIMENSIONS[dim].shortLabel}
                </button>
              ))}
            </div>
          ) : null}

          <div className="ml-auto flex items-center gap-1 rounded-lg bg-white p-1 ring-1 ring-ink-200">
            {unitButtons.map((u) => (
              <button
                key={u}
                type="button"
                aria-pressed={state.unit === u}
                onClick={() => changeUnit(u)}
                className={`rounded-md px-2 py-1.5 text-xs font-semibold ${
                  state.unit === u ? "bg-ink-900 text-white" : "text-ink-600 hover:bg-ink-100"
                }`}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-2 text-xs text-ink-500">{DIMENSIONS[state.dimension].definition}</p>
      </div>

      <div className="px-4 pt-4 sm:px-5">
        {tool === "people" ? (
          <div className="rounded-xl border border-ink-200 bg-ink-50/70 p-3">
            <div className="flex flex-wrap items-start gap-3">
              <div>
                <span className="block text-xs font-semibold text-ink-600">
                  <span className="text-brand-600">1</span> · Figure
                </span>
                <div role="radiogroup" aria-label="Figure to add" className="mt-1.5 flex gap-2">
                  {PERSON_FIGURES.map((figure) => {
                    const selected = figure.shape === personShape;
                    return (
                      <button
                        key={figure.shape}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => pickFigure(figure)}
                        disabled={maxed}
                        className={`flex w-[70px] flex-col items-center rounded-lg border bg-white px-2 pb-1 pt-2 transition-colors disabled:opacity-50 ${
                          selected
                            ? "border-brand-600 ring-2 ring-brand-100"
                            : "border-ink-200 hover:border-ink-300"
                        }`}
                      >
                        <Silhouette
                          shape={figure.shape}
                          category="person"
                          color={selected ? "#1d4ed8" : "#64748b"}
                          width={22}
                          height={44}
                          preserveAspectRatio="xMidYMid meet"
                        />
                        <span
                          className={`mt-1 text-[11px] font-semibold ${
                            selected ? "text-brand-700" : "text-ink-600"
                          }`}
                        >
                          {figure.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="person-height" className="block text-xs font-semibold text-ink-600">
                  <span className="text-brand-600">2</span> · Height
                </label>
                <div className="mt-1.5 flex items-center gap-1.5">
                  {state.unit === "ft" ? (
                    <>
                      <input
                        ref={heightInputRef}
                        id="person-height"
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={9}
                        className="field w-[60px] text-center text-base font-semibold"
                        placeholder="5"
                        value={feetText}
                        onChange={(e) => setFeetText(e.target.value)}
                        onKeyDown={onQuickKeyDown}
                        aria-label="Feet"
                      />
                      <span className="text-xs font-semibold text-ink-500">ft</span>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={11}
                        className="field w-[60px] text-center text-base font-semibold"
                        placeholder="9"
                        value={inchText}
                        onChange={(e) => setInchText(e.target.value)}
                        onKeyDown={onQuickKeyDown}
                        aria-label="Inches"
                      />
                      <span className="text-xs font-semibold text-ink-500">in</span>
                    </>
                  ) : (
                    <>
                      <input
                        ref={heightInputRef}
                        id="person-height"
                        type="number"
                        inputMode="decimal"
                        className="field w-[104px] text-center text-base font-semibold"
                        placeholder={defaultHeightText}
                        value={heightText}
                        onChange={(e) => setHeightText(e.target.value)}
                        onKeyDown={onQuickKeyDown}
                      />
                      <span className="text-xs font-semibold text-ink-500">{state.unit}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="min-w-[160px] flex-1">
                <label htmlFor="person-name" className="block text-xs font-semibold text-ink-600">
                  <span className="text-brand-600">3</span> · Name{" "}
                  <span className="font-normal text-ink-400">(optional)</span>
                </label>
                <input
                  id="person-name"
                  className="field mt-1.5"
                  placeholder="e.g. Alex"
                  maxLength={48}
                  value={personName}
                  onChange={(e) => setPersonName(e.target.value)}
                  onKeyDown={onQuickKeyDown}
                />
              </div>

              <div className="flex flex-col">
                <span aria-hidden="true" className="hidden text-xs font-semibold sm:block">
                  &nbsp;
                </span>
                <button
                  type="button"
                  className="btn btn-primary mt-0 sm:mt-1.5"
                  onClick={addQuickPerson}
                  disabled={maxed}
                >
                  + Add person
                </button>
              </div>
            </div>
            <p className="mt-2 text-[11px] text-ink-500">
              Press Enter or click Add person — each figure starts at a typical height. Click any
              height below to change it.
            </p>
          </div>
        ) : null}

        <div className={`flex flex-wrap items-start gap-2 ${tool === "people" ? "mt-3" : ""}`}>
          <div className="relative min-w-[220px] flex-1">
            <label htmlFor="subject-search" className="sr-only">
              Search {tool === "people" ? "people" : "animals"} to compare
            </label>
            <input
              id="subject-search"
              type="search"
              className="field"
              placeholder={
                tool === "people"
                  ? "Or search a known person — e.g. Tom Cruise"
                  : `Search ${tool} by name — e.g. Giraffe`
              }
              value={query}
              autoComplete="off"
              onChange={(e) => { setQuery(e.target.value); setMenuOpen(true); }}
              onFocus={() => setMenuOpen(true)}
              disabled={state.subjects.length >= MAX_SUBJECTS}
            />
            {menuOpen && results.length > 0 && state.subjects.length < MAX_SUBJECTS ? (
              <ul className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-lg border border-ink-200 bg-white py-1 shadow-lg">
                {results.map((entity) => (
                  <li key={entity.slug}>
                    <button
                      type="button"
                      onClick={() => addEntity(entity)}
                      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-left hover:bg-ink-50"
                    >
                      <span className="text-sm font-medium text-ink-800">{entity.name}</span>
                      <span className="text-xs text-ink-500">
                        {formatLength(entity.values[state.dimension] as number, state.unit)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
            {menuOpen ? (
              <button
                type="button"
                aria-label="Close search results"
                className="fixed inset-0 z-10 cursor-default"
                onClick={() => setMenuOpen(false)}
                tabIndex={-1}
              />
            ) : null}
          </div>

          {tool === "people" ? null : (
            <button type="button" className="btn btn-outline" onClick={() => setShowCustom((v) => !v)}>
              + Custom size
            </button>
          )}
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => { dispatch({ type: "clear" }); track("comparison_cleared", { tool_type: tool }); }}
            disabled={!state.subjects.length}
          >
            Clear all
          </button>
        </div>

        {showCustom && tool !== "people" ? (
          <div className="mt-3 grid gap-2 rounded-lg border border-ink-200 bg-ink-50 p-3 sm:grid-cols-[1fr_120px_92px_auto]">
            <input
              className="field"
              placeholder="Name (optional)"
              value={customName}
              maxLength={48}
              onChange={(e) => setCustomName(e.target.value)}
            />
            <input
              className="field"
              placeholder="Value"
              inputMode="decimal"
              value={customValue}
              onChange={(e) => setCustomValue(e.target.value)}
            />
            <select
              className="field"
              value={customUnit}
              onChange={(e) => setCustomUnit(e.target.value as LengthUnit)}
              aria-label="Custom value unit"
            >
              {LENGTH_UNITS.filter((u) => ["cm", "m", "ft", "in"].includes(u)).map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
            <button type="button" className="btn btn-primary" onClick={addCustom}>
              Add subject
            </button>
          </div>
        ) : null}

        {state.subjects.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">
            {state.subjects.map((subject) => (
              <li key={subject.id}>
                <span className="inline-flex items-center gap-2 rounded-full border border-ink-200 bg-white py-1 pl-2 pr-1">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: subject.color }}
                  />
                  <span className="max-w-[180px] truncate text-xs font-medium text-ink-700">
                    {subject.name}
                  </span>
                  {tool === "people" ? (
                    editingId === subject.id ? (
                      <span className="flex items-center gap-1">
                        {state.unit === "ft" ? (
                          <>
                            <input
                              autoFocus
                              inputMode="numeric"
                              aria-label={`Feet for ${subject.name}`}
                              className="w-10 rounded border border-ink-300 px-1 py-0.5 text-center text-xs"
                              value={editFeet}
                              onChange={(e) => setEditFeet(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  commitEdit(subject);
                                }
                                if (e.key === "Escape") {
                                  e.preventDefault();
                                  cancelEdit(subject.id);
                                }
                              }}
                              onBlur={() => commitEdit(subject)}
                            />
                            <span className="text-[11px] text-ink-400">ft</span>
                            <input
                              inputMode="numeric"
                              aria-label={`Inches for ${subject.name}`}
                              className="w-10 rounded border border-ink-300 px-1 py-0.5 text-center text-xs"
                              value={editInch}
                              onChange={(e) => setEditInch(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  commitEdit(subject);
                                }
                                if (e.key === "Escape") {
                                  e.preventDefault();
                                  cancelEdit(subject.id);
                                }
                              }}
                              onBlur={() => commitEdit(subject)}
                            />
                            <span className="text-[11px] text-ink-400">in</span>
                          </>
                        ) : (
                          <>
                            <input
                              autoFocus
                              inputMode="decimal"
                              aria-label={`Height for ${subject.name}`}
                              className="w-14 rounded border border-ink-300 px-1 py-0.5 text-center text-xs"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                  e.preventDefault();
                                  commitEdit(subject);
                                }
                                if (e.key === "Escape") {
                                  e.preventDefault();
                                  cancelEdit(subject.id);
                                }
                              }}
                              onBlur={() => commitEdit(subject)}
                            />
                            <span className="text-[11px] text-ink-400">{state.unit}</span>
                          </>
                        )}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEdit(subject)}
                        className="rounded px-1 text-xs text-ink-500 underline decoration-dotted underline-offset-2 hover:bg-ink-100 hover:text-ink-800"
                        title="Click to change the height"
                        aria-label={`Change height for ${subject.name}, now ${formatLength(subject.valueCm, state.unit)}`}
                      >
                        {formatLength(subject.valueCm, state.unit)}
                      </button>
                    )
                  ) : (
                    <span className="text-xs text-ink-400">
                      {formatLength(subject.valueCm, state.unit)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      dispatch({ type: "remove", id: subject.id });
                      track("subject_removed", { tool_type: tool, entity_id: subject.entitySlug ?? "custom" });
                    }}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-ink-400 hover:bg-ink-100 hover:text-ink-700"
                    aria-label={`Remove ${subject.name}`}
                  >
                    ×
                  </button>
                </span>
              </li>
            ))}
          </ul>
        ) : null}

        <p aria-live="polite" className="mt-2 min-h-[18px] text-xs text-amber-700">
          {state.notice}
        </p>
      </div>

      <div ref={canvasWrapRef} className="mt-1 w-full overflow-x-auto px-2 sm:px-4">
        {state.subjects.length ? (
          <ComparisonCanvas
            layout={layout}
            subjects={state.subjects}
            dimension={state.dimension}
            unit={state.unit}
            showRuler={state.showRuler}
            showValues={state.showValues}
            svgRef={svgRef}
          />
        ) : (
          <div className="m-4 flex min-h-[280px] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-200 p-8 text-center">
            <p className="text-sm font-semibold text-ink-700">Nothing to compare yet</p>
            <p className="max-w-sm text-xs text-ink-500">
              {tool === "people"
                ? `Pick a figure above, type a height and press Enter. You can compare up to ${MAX_SUBJECTS} people.`
                : `Search above to add an animal, or add a custom measurement to start. You can compare up to ${MAX_SUBJECTS} subjects.`}
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-ink-200 px-4 py-3 sm:px-5">
        <label className="flex items-center gap-2 text-xs font-medium text-ink-600">
          <input
            type="checkbox"
            checked={state.showRuler}
            onChange={() => dispatch({ type: "toggleRuler" })}
            className="h-4 w-4 rounded border-ink-300 accent-brand-600"
          />
          Show scale
        </label>
        <label className="flex items-center gap-2 text-xs font-medium text-ink-600">
          <input
            type="checkbox"
            checked={state.showValues}
            onChange={() => dispatch({ type: "toggleValues" })}
            className="h-4 w-4 rounded border-ink-300 accent-brand-600"
          />
          Show values
        </label>

        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline" onClick={onShare}>
            {copied ? "Link copied" : "Share"}
          </button>
          <button type="button" className="btn btn-primary" onClick={onExport} disabled={exporting}>
            {exporting ? "Exporting…" : "Download PNG"}
          </button>
        </div>
      </div>

      <div className="border-t border-ink-200 bg-ink-50/60 px-4 py-4 sm:px-5">
        {canCompare ? (
          <p className="text-sm text-ink-700">
            <strong className="font-semibold">{stats.tallestName}</strong> is the largest subject at{" "}
            <strong>{formatLength(stats.rows.find((r) => r.id === stats.tallestId)?.valueCm ?? 0, state.unit)}</strong>.
            {" "}The spread across {stats.rows.length} subjects is{" "}
            <strong>{formatLength(stats.spreadCm, state.unit)}</strong> ({stats.spreadPercent.toFixed(0)}% of the largest).
          </p>
        ) : (
          <p className="text-sm text-ink-500">
            {stats.reason ?? "Add a second subject to see the difference and a summary."}
          </p>
        )}
      </div>
    </div>
  );
}
