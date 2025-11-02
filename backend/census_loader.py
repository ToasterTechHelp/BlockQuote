"""Utilities for loading and summarising census tract data."""

from __future__ import annotations

import csv
import math
from dataclasses import dataclass
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Sequence

try:
    import pandas as pd  # type: ignore
except ImportError:  # pragma: no cover
    pd = None  # type: ignore

DATA_DIR = Path(__file__).resolve().parent.parent / "data"


@dataclass
class CensusTract:
    """Represents a single row in the census dataset."""

    geoid: str
    feature_label: str
    values: Dict[str, float]


def _ensure_path(path: Optional[Path]) -> Path:
    if path is not None:
        return path
    default_path = DATA_DIR / "jacksonville.csv"
    if not default_path.exists():
        raise FileNotFoundError(
            "jacksonville.csv not found. Provide a path to the census CSV."
        )
    return default_path


def load_tracts(path: Optional[Path] = None) -> List[CensusTract]:
    """Load census tracts from CSV.

    Uses pandas if available for performance; otherwise falls back to csv module.
    """

    csv_path = _ensure_path(path)

    if pd is not None:
        df = pd.read_csv(csv_path)
        tracts = []
        for _, row in df.iterrows():
            geoid = str(row["geoid"])
            feature_label = str(row["feature label"])
            values = {
                column: float(row[column])
                for column in df.columns
                if column not in {"geoid", "feature label"}
                and _is_number(row[column])
            }
            tracts.append(CensusTract(geoid, feature_label, values))
        return tracts

    with csv_path.open(newline="", encoding="utf-8-sig") as fh:
        reader = csv.DictReader(fh)
        tracts: List[CensusTract] = []
        for raw_row in reader:
            if raw_row is None:
                continue
            geoid = raw_row.get("geoid") or ""
            feature_label = raw_row.get("feature label") or ""
            values = {
                key: float(value)
                for key, value in raw_row.items()
                if key not in {"geoid", "feature label"} and _is_number(value)
            }
            tracts.append(CensusTract(geoid, feature_label, values))
    return tracts


def _is_number(value: object) -> bool:
    try:
        number = float(value)
        return not math.isnan(number)
    except (TypeError, ValueError):
        return False


def summarise_columns(
    tracts: Sequence[CensusTract], columns: Iterable[str]
) -> Dict[str, float]:
    """Compute averages for selected columns across a set of tracts."""

    aggregates: Dict[str, List[float]] = {}
    for tract in tracts:
        for column in columns:
            if column in tract.values:
                aggregates.setdefault(column, []).append(tract.values[column])

    return {
        column: sum(values) / len(values) if values else 0.0
        for column, values in aggregates.items()
    }


def select_default_tracts(tracts: Sequence[CensusTract], count: int = 5) -> List[str]:
    """Return the default list of tract GEOIDs when no boundaries are provided."""

    return [tract.geoid for tract in tracts[:count]]
