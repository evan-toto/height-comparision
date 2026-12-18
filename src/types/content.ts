export type Category = "person" | "animal" | "dinosaur";

export type Dimension =
  | "height"
  | "shoulder_height"
  | "body_length"
  | "total_length"
  | "wingspan"
  | "weight";

export type LengthUnit = "mm" | "cm" | "m" | "in" | "ft";

export type MeasurementType =
  | "adult_typical"
  | "adult_mean"
  | "adult_max"
  | "estimate"
  | "reported";

export interface Measurement {
  dimension: Dimension;
  /** Canonical value in the unit declared on this record. */
  value: number;
  unit: "cm" | "m" | "mm" | "in" | "ft" | "kg";
  measurement_type: MeasurementType;
  min_value?: number;
  max_value?: number;
  notes?: string;
  source_id?: string;
}

export interface Source {
  id: string;
  name: string;
  url: string;
  accessed_at: string;
  source_type:
    | "institutional_reference"
    | "encyclopedia"
    | "scientific_paper"
    | "official_record"
    | "field_guide";
}

export interface EntityContent {
  summary: string;
  measurement_method: string;
  facts?: string[];
}

export interface EntitySEO {
  indexable: boolean;
  title: string;
  description: string;
}

export interface Entity {
  id: string;
  slug: string;
  name: string;
  category: Category;
  subcategory: string;
  /** Key into the silhouette registry. */
  silhouette: string;
  measurements: Measurement[];
  sources: Source[];
  content: EntityContent;
  seo: EntitySEO;
  status: "draft" | "published" | "archived";
  updated_at: string;
  aliases?: string[];
}

export interface ComparisonPreset {
  slug: string;
  title: string;
  description: string;
  dimension: Dimension;
  tool: "people" | "animals";
  /** Entity slugs in display order. */
  subjects: string[];
  intro: string;
  takeaway: string;
  indexable: boolean;
  updated_at: string;
}

export interface CategoryGroup {
  slug: string;
  title: string;
  category: Category;
  subcategory: string;
  heading: string;
  description: string;
  intro: string;
}

export interface AssetRecord {
  file: string;
  silhouette: string;
  title: string;
  author: string;
  license: string;
  license_url?: string;
  source_url?: string;
  created_at: string;
  notes?: string;
}

export interface Subject {
  id: string;
  name: string;
  valueCm: number;
  shape: string;
  category: Category;
  color: string;
  dimensions?: Dimension[];
  entitySlug?: string;
  isCustom: boolean;
  minCm?: number;
  maxCm?: number;
  measurementType?: MeasurementType;
}
