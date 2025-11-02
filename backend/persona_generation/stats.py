"""Helpers for deriving persona-friendly stats from census tracts."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Dict, Iterable, List, Sequence

from ..census_loader import CensusTract


@dataclass
class AggregatedStats:
    totals: Dict[str, float]
    distributions: Dict[str, Dict[str, float]]
    averages: Dict[str, float]


def aggregate_totals(tracts: Sequence[CensusTract]) -> Dict[str, float]:
    totals: Dict[str, float] = {}
    for tract in tracts:
        for key, value in tract.values.items():
            totals[key] = totals.get(key, 0.0) + value
    return totals


def compute_distribution(
    totals: Dict[str, float], columns: Iterable[str]
) -> Dict[str, float]:
    values = {column: totals.get(column, 0.0) for column in columns}
    denominator = sum(values.values())
    if denominator <= 0:
        return {column: 0.0 for column in columns}
    return {column: value / denominator for column, value in values.items()}


def compute_average(totals: Dict[str, float], columns: Iterable[str]) -> Dict[str, float]:
    """Stubs for compatibility; prefer using average_across_tracts."""
    return {column: totals.get(column, 0.0) for column in columns}


def average_across_tracts(
    tracts: Sequence[CensusTract], columns: Iterable[str]
) -> Dict[str, float]:
    averages: Dict[str, float] = {}
    for column in columns:
        values: List[float] = [
            tract.values[column]
            for tract in tracts
            if column in tract.values and tract.values[column] is not None
        ]
        if values:
            averages[column] = sum(values) / len(values)
        else:
            averages[column] = 0.0
    return averages
