"""Deterministic mock persona generator based on census stats."""

from __future__ import annotations

import random
from typing import Dict, Iterable, List, Sequence, Tuple

from ..census_loader import CensusTract
from .feature_catalog import (
    EDUCATION_COLUMNS,
    GENDER_COLUMNS,
    HOUSING_COST_COLUMNS,
    INCOME_COLUMNS,
    RACE_COLUMNS,
)
from .schema import Persona
from .stats import aggregate_totals, average_across_tracts, compute_distribution


AGE_BUCKETS: Dict[str, Tuple[int, int]] = {
    "Population Age 20 to 24": (20, 24),
    "Population Age 25 to 34": (25, 34),
    "Population Age 35 to 44": (35, 44),
    "Population Age 45 to 54": (45, 54),
    "Population Age 55 to 59": (55, 59),
    "Population Age 60 to 64": (60, 64),
    "Population Age 65 to 74": (65, 74),
    "Population Age 75 to 84": (75, 84),
    "Population Age Over 85": (85, 90),
}

INCOME_RANGES: Dict[str, Tuple[int, int]] = {
    "Income Less than $25,000": (18000, 25000),
    "Income $25,000 to $49,999": (25000, 49999),
    "Income $50,000 to $74,999": (50000, 74999),
    "Income $75,000 to $99,999": (75000, 99999),
    "Income $100,000 to $124,999": (100000, 124999),
    "Income $125,000 to $149,999": (125000, 149999),
    "Income $150,000 to $199,999": (150000, 199999),
    "Income $200,000 or More": (200000, 260000),
}

RACE_LABELS: Dict[str, str] = {
    "White (Not Hispanic or Latino)": "White",
    "Black (Not Hispanic or Latino)": "Black",
    "Hispanic or Latino": "Hispanic/Latino",
    "Asian (Not Hispanic or Latino)": "Asian",
    "American Indian (Not Hispanic or Latino)": "American Indian",
    "Native Hawaiian and Other Pacific Islander (Not Hispanic or Latino)": "Native Hawaiian or Pacific Islander",
    "Single Race Other (Not Hispanic or Latino)": "Single Race Other",
    "Two or More Races Other (Not Hispanic or Latino)": "Multiracial",
}

EDUCATION_LABELS: Dict[str, str] = {
    "Education Less than 9th Grade": "Less than 9th grade",
    "Education 9th to 12th Grade, No Diploma": "Some high school",
    "Education High School Degree": "High school diploma",
    "Education Some College No Degree": "Some college, no degree",
    "Education Associate Degree": "Associate degree",
    "Education Bachelor's Degree": "Bachelor's degree",
    "Education Graduate Degree": "Graduate degree",
}

GENDER_LABELS: Dict[str, str] = {
    "Total Female Population": "Female",
    "Total Male Population": "Male",
}

MALE_FIRST_NAMES = [
    "Marcus",
    "James",
    "Ethan",
    "Luis",
    "Andre",
    "Caleb",
    "Omar",
    "Nathan",
    "Isaiah",
    "Robert",
]

FEMALE_FIRST_NAMES = [
    "Danielle",
    "Maria",
    "Ashley",
    "Keisha",
    "Lauren",
    "Sofia",
    "Brianna",
    "Jasmine",
    "Taylor",
    "Victoria",
]

NEUTRAL_FIRST_NAMES = [
    "Jordan",
    "Casey",
    "Alex",
    "Morgan",
    "Riley",
]

LAST_NAMES = [
    "Johnson",
    "Williams",
    "Brown",
    "Jones",
    "Garcia",
    "Davis",
    "Martinez",
    "Hernandez",
    "Robinson",
    "Lopez",
    "Walker",
    "Thomas",
    "Moore",
    "White",
]

OCCUPATIONS_LOW_INCOME = [
    "home health aide",
    "school cafeteria manager",
    "warehouse picker",
    "rideshare driver",
    "retail associate",
    "hospitality worker",
    "early childhood assistant",
    "maintenance technician",
]

OCCUPATIONS_MID_INCOME = [
    "public school teacher",
    "nursing supervisor",
    "city code inspector",
    "HVAC contractor",
    "logistics coordinator",
    "community college advisor",
    "IT support specialist",
    "bus operations scheduler",
]

OCCUPATIONS_HIGH_INCOME = [
    "civil engineer",
    "healthcare administrator",
    "financial analyst",
    "real estate developer",
    "software product manager",
    "university researcher",
    "architect",
    "regional sales director",
]

COMMUNITY_ENGAGEMENT = [
    "Volunteers monthly with neighborhood cleanup crews.",
    "Speaks regularly at city council meetings on housing matters.",
    "Active in the PTA and local school fundraising drives.",
    "Organizes block watch events to keep neighbors connected.",
    "Serves on a local nonprofit board focused on housing stability.",
    "Participates in church outreach and rental assistance programs.",
    "Helps moderate a community Facebook group about zoning.",
    "Works with transit advocacy groups to expand bus coverage.",
]

BASE_CONCERNS = [
    "Keeping total housing costs under 30% of take-home pay",
    "Ensuring children can stay in their current school zone",
    "Avoiding displacement of long-term neighbors",
    "Access to reliable public transit and safe sidewalks",
    "Finding homes with energy-efficient utilities",
    "Maintaining access to nearby grocery stores and clinics",
    "Preserving neighborhood culture and small businesses",
    "Safety and lighting improvements near new development",
    "Opportunities for local hiring during construction",
]

GOALS_MENU = [
    "Build savings for a down payment within the next 3 years",
    "Secure a stable rental with predictable annual increases",
    "Start a small business serving the new development",
    "Ensure parents can age in place with accessible housing",
    "Reduce commute time to under 30 minutes each way",
    "Find housing with better energy efficiency to cut costs",
    "Grow community programs that mentor local teens",
    "Qualify for a first-time homebuyer program",
]

TRAITS_MENU = [
    "budget-conscious",
    "community-minded",
    "data-driven",
    "family-focused",
    "risk-averse",
    "entrepreneurial",
    "optimistic",
    "detail-oriented",
    "pragmatic",
    "change-ready",
    "cautiously hopeful",
    "skeptical",
]


def generate_mock_personas(
    city: str,
    tracts: Sequence[CensusTract],
    persona_count: int,
    seed: int | None = None,
) -> List[Persona]:
    if not tracts:
        raise ValueError("No census tracts provided for persona generation.")

    rng = random.Random(seed or (hash(tuple(t.geoid for t in tracts)) + persona_count))
    totals = aggregate_totals(tracts)
    housing_averages = average_across_tracts(tracts, HOUSING_COST_COLUMNS)
    housing_averages.update(
        average_across_tracts(tracts, ["Walkability Employment-Housing Mix Ranking"])
    )

    distributions = {
        "race": compute_distribution(totals, RACE_COLUMNS),
        "gender": compute_distribution(totals, GENDER_COLUMNS),
        "income": compute_distribution(totals, INCOME_COLUMNS),
        "education": compute_distribution(totals, EDUCATION_COLUMNS),
    }
    age_distribution = compute_distribution(totals, AGE_BUCKETS.keys())
    owner_units = totals.get("Total Owner Occupied Housing Units", 0.0)
    renter_units = totals.get("Total Renter Occupied Housing Units", 0.0)
    owner_share = (
        owner_units / (owner_units + renter_units) if (owner_units + renter_units) else 0.45
    )

    child_total = sum(
        totals.get(column, 0.0)
        for column in [
            "Own Children Under Age 6 who Live with 1 Parent -  Mother Not in Labor Force",
            "Own Children Under Age 6 who Live with 1 Parent -  Mother in Labor Force",
            "Own Children Under Age 6 who Live with 1 Parent - Father Not in Labor Force",
            "Own Children Under Age 6 who Live with 1 Parent - Father in Labor Force",
            "Own Children Under Age 6 who Live with 2 Parents - Both in Labor Force",
            "Own Children Under Age 6 who Live with 2 Parents - Neither in Labor Force",
            "Own Children Under Age 6 who Live with 2 Parents - Only Father in Labor Force",
            "Own Children Under Age 6 who Live with 2 Parents - Only Mother in Labor Force",
            "Own Children Age 6 to 17 who Live with 1 Parent -  Mother Not in Labor Force",
            "Own Children Age 6 to 17 who Live with 1 Parent -  Mother in Labor Force",
            "Own Children Age 6 to 17 who Live with 1 Parent - Father Not in Labor Force",
            "Own Children Age 6 to 17 who Live with 1 Parent - Father in Labor Force",
            "Own Children Age 6 to 17 who Live with 2 Parents - Both in Labor Force",
            "Own Children Age 6 to 17 who Live with 2 Parents - Neither in Labor Force",
            "Own Children Age 6 to 17 who Live with 2 Parents - Only Father in Labor Force",
            "Own Children Age 6 to 17 who Live with 2 Parents - Only Mother in Labor Force",
        ]
    )
    occupied_units = totals.get("Total Occupied Housing Units", persona_count)
    avg_children_per_household = child_total / occupied_units if occupied_units else 0.6

    personas: List[Persona] = []
    tract_weights = _build_tract_weights(tracts)
    concern_pool = _build_concern_pool(totals, housing_averages)
    goal_pool = _build_goal_pool(totals, housing_averages, owner_share)

    for idx in range(1, persona_count + 1):
        tract = _weighted_choice(rng, tract_weights)
        gender_column = _weighted_column(rng, distributions["gender"], GENDER_COLUMNS)
        gender = GENDER_LABELS.get(gender_column, "Female")
        first_name = _select_first_name(rng, gender)
        last_name = rng.choice(LAST_NAMES)
        persona_id = f"{tract.geoid}-{idx:02d}"

        income_column = _weighted_column(rng, distributions["income"], INCOME_COLUMNS)
        income_min, income_max = INCOME_RANGES[income_column]
        household_income = rng.randint(income_min, income_max)

        education_column = _weighted_column(
            rng, distributions["education"], EDUCATION_COLUMNS
        )
        education = EDUCATION_LABELS[education_column]

        race_column = _weighted_column(rng, distributions["race"], RACE_COLUMNS)
        race = RACE_LABELS[race_column]

        age_column = _weighted_column(rng, age_distribution, AGE_BUCKETS.keys())
        age_low, age_high = AGE_BUCKETS.get(age_column, (28, 45))
        age = rng.randint(age_low, age_high)

        housing_status = "owner" if rng.random() < owner_share else "renter"
        monthly_cost = _estimate_monthly_cost(
            rng, household_income, housing_status, housing_averages
        )

        marital_status = _sample_marital_status(rng, age, housing_status)
        children = _sample_children(rng, avg_children_per_household, age)

        occupation = _sample_occupation(rng, household_income)
        household_composition = _describe_household(
            marital_status, children, housing_status
        )
        neighborhood_history = _describe_neighborhood_history(
            rng, city, tract.feature_label
        )
        civic_engagement = rng.choice(COMMUNITY_ENGAGEMENT)
        primary_concern_candidates = list({*BASE_CONCERNS, *concern_pool})
        primary_concerns = _select_unique(rng, primary_concern_candidates, 3)
        goal_candidates = list({*GOALS_MENU, *goal_pool})
        goals = _select_unique(rng, goal_candidates, 2)
        traits = _select_unique(rng, TRAITS_MENU, 3)

        persona = Persona(
            persona_id=persona_id,
            name=f"{first_name} {last_name}",
            age=age,
            gender=gender,
            race=race,
            education=education,
            household_income=float(household_income),
            housing_costs=monthly_cost,
            marital_status=marital_status,
            children=children,
            occupation=occupation,
            household_composition=household_composition,
            neighborhood_history=neighborhood_history,
            civic_engagement=civic_engagement,
            primary_concerns=primary_concerns,
            goals=goals,
            traits=traits,
            metadata={
                "tract_geoid": tract.geoid,
                "tract_label": tract.feature_label,
                "income_bracket": income_column,
                "housing_status": housing_status,
            },
        )
        personas.append(persona)

    return personas


def _build_tract_weights(tracts: Sequence[CensusTract]) -> List[Tuple[CensusTract, float]]:
    weights: List[Tuple[CensusTract, float]] = []
    for tract in tracts:
        female = tract.values.get("Total Female Population", 0.0)
        male = tract.values.get("Total Male Population", 0.0)
        total = female + male
        if total <= 0:
            total = tract.values.get("Total Housing Units", 1.0)
        weights.append((tract, total if total > 0 else 1.0))
    return weights


def _weighted_choice(rng: random.Random, weighted_items: Sequence[Tuple[CensusTract, float]]) -> CensusTract:
    total_weight = sum(weight for _, weight in weighted_items)
    pick = rng.random() * total_weight
    cumulative = 0.0
    for item, weight in weighted_items:
        cumulative += weight
        if pick <= cumulative:
            return item
    return weighted_items[-1][0]


def _weighted_column(
    rng: random.Random,
    distribution: Dict[str, float],
    columns: Iterable[str],
) -> str:
    available = [(column, distribution.get(column, 0.0)) for column in columns]
    total = sum(weight for _, weight in available)
    if total <= 0:
        return next(iter(columns))
    pick = rng.random() * total
    cumulative = 0.0
    for column, weight in available:
        cumulative += weight
        if pick <= cumulative:
            return column
    return available[-1][0]


def _select_first_name(rng: random.Random, gender: str) -> str:
    if gender.lower() == "female":
        return rng.choice(FEMALE_FIRST_NAMES)
    if gender.lower() == "male":
        return rng.choice(MALE_FIRST_NAMES)
    return rng.choice(NEUTRAL_FIRST_NAMES)


def _estimate_monthly_cost(
    rng: random.Random,
    household_income: int,
    housing_status: str,
    housing_averages: Dict[str, float],
) -> float:
    rent_percent = housing_averages.get("Median Gross Rent as a Percentage of Income", 30.0)
    med_rent = housing_averages.get("Median Home Rent", 1400.0)
    mortgage_percent = housing_averages.get(
        "Median Home Costs as a Percentage of Income with a Mortgage", 24.0
    )
    ownership_percent = housing_averages.get(
        "Median Home Costs as a Percentage of Income without a Mortgage", 15.0
    )

    if housing_status == "renter":
        baseline = med_rent if med_rent else (household_income / 12) * (rent_percent / 100)
        jitter = baseline * rng.uniform(-0.08, 0.12)
        return round(max(baseline + jitter, 650.0), 2)

    if mortgage_percent:
        baseline = (household_income / 12) * (mortgage_percent / 100)
    else:
        baseline = (household_income / 12) * (ownership_percent / 100)
    jitter = baseline * rng.uniform(-0.05, 0.1)
    return round(max(baseline + jitter, 800.0), 2)


def _sample_marital_status(rng: random.Random, age: int, housing_status: str) -> str:
    possibilities = ["Single", "Married", "Divorced", "Widowed", "Partnered"]
    if age < 27:
        weights = [0.55, 0.25, 0.05, 0.0, 0.15]
    elif age < 40:
        weights = [0.25, 0.55, 0.1, 0.02, 0.08]
    elif age < 60:
        weights = [0.18, 0.58, 0.16, 0.04, 0.04]
    else:
        weights = [0.12, 0.5, 0.18, 0.18, 0.02]

    if housing_status == "owner":
        weights = [w * 0.9 if i == 0 else w for i, w in enumerate(weights)]

    return _weighted_pick(rng, possibilities, weights)


def _sample_children(rng: random.Random, avg_children: float, age: int) -> int:
    if age < 28:
        lam = max(avg_children * 0.6, 0.2)
    elif age < 40:
        lam = max(avg_children, 0.4)
    elif age < 55:
        lam = max(avg_children * 0.9, 0.2)
    else:
        lam = max(avg_children * 0.4, 0.1)
    # approximate Poisson sampling via sequential probability
    count = 0
    threshold = lam / (lam + 1.0)
    while rng.random() < threshold and count < 5:
        count += 1
        threshold *= lam / (lam + count + 1)
    return count


def _sample_occupation(rng: random.Random, household_income: int) -> str:
    if household_income < 50000:
        return rng.choice(OCCUPATIONS_LOW_INCOME)
    if household_income < 110000:
        return rng.choice(OCCUPATIONS_MID_INCOME)
    return rng.choice(OCCUPATIONS_HIGH_INCOME)


def _describe_household(marital_status: str, children: int, housing_status: str) -> str:
    base = "Owns a single-family home" if housing_status == "owner" else "Rents a multi-family apartment"
    if marital_status in {"Married", "Partnered"} and children:
        return f"{base} with spouse/partner and {children} children."
    if marital_status in {"Married", "Partnered"}:
        return f"{base} with spouse/partner."
    if children:
        return f"{base} and raises {children} children."
    return f"{base} and lives alone."


def _describe_neighborhood_history(
    rng: random.Random, city: str, tract_label: str
) -> str:
    years = rng.randint(2, 25)
    moved_from = rng.choice(
        [
            "Orlando, FL",
            "Atlanta, GA",
            "Tallahassee, FL",
            "Savannah, GA",
            "Miami, FL",
            "Charleston, SC",
        ]
    )
    if years > 10:
        return f"Lifelong {city} resident who has lived near {tract_label} for {years} years."
    if years > 5:
        return f"Moved to {tract_label} neighborhood {years} years ago after growing up in {city}."
    return f"Relocated from {moved_from} about {years} years ago to be closer to family in {city}."


def _select_unique(rng: random.Random, source: List[str], count: int) -> List[str]:
    if count >= len(source):
        return source[:]
    return rng.sample(source, count)


def _weighted_pick(
    rng: random.Random, items: List[str], weights: List[float]
) -> str:
    total = sum(weights)
    pick = rng.random() * total
    cumulative = 0.0
    for item, weight in zip(items, weights):
        cumulative += weight
        if pick <= cumulative:
            return item
    return items[-1]


def _build_concern_pool(
    totals: Dict[str, float], housing_averages: Dict[str, float]
) -> List[str]:
    pool: List[str] = []
    rent_percent = housing_averages.get("Median Gross Rent as a Percentage of Income", 0.0)
    mortgage_percent = housing_averages.get(
        "Median Home Costs as a Percentage of Income with a Mortgage", 0.0
    )
    housing_insecurity = totals.get("Housing Insecurity Among Adults", 0.0)
    snap_households = totals.get("Households Receiving SNAP", 0.0)
    non_snap_households = totals.get("Households Not Receiving SNAP", 0.0)
    walkability = housing_averages.get("Walkability Employment-Housing Mix Ranking", 5.0)

    if rent_percent and rent_percent > 32:
        pool.append("Needs rents capped so costs drop closer to 30% of income")
    if mortgage_percent and mortgage_percent > 28:
        pool.append("Wants equitable mortgage assistance to keep ownership sustainable")
    if housing_insecurity and housing_insecurity > 15:
        pool.append("Prioritizes programs that prevent evictions and foreclosures")
    if snap_households and (snap_households > non_snap_households * 0.4):
        pool.append("Requires nearby grocers that accept SNAP and affordable produce")
    if walkability and walkability < 4:
        pool.append("Requests safer sidewalks, lighting, and connected transit stops")
    if totals.get("Owner Housing with 1 or more of the 4 severe housing problems", 0) > 50:
        pool.append("Concerned about aging housing stock and deferred maintenance")
    if totals.get("Renter Housing with 1 or more of the 4 severe housing problems", 0) > 50:
        pool.append("Worries about substandard rentals and health hazards")

    return pool


def _build_goal_pool(
    totals: Dict[str, float],
    housing_averages: Dict[str, float],
    owner_share: float,
) -> List[str]:
    pool: List[str] = []
    median_income = housing_averages.get("Median Household Income", 62000.0)
    median_home_value = housing_averages.get("Median Home Value", 270000.0)

    if median_income < 50000:
        pool.append("Connect with workforce training to move into higher paying roles")
    if owner_share < 0.45:
        pool.append("Qualify for down payment support to transition into ownership")
    if median_home_value > 300000:
        pool.append("Advocate for mixed-income phases to keep homes attainable")
    if totals.get("Total Vacant Housing Units", 0.0) > 80:
        pool.append("Revitalize vacant homes before breaking ground on new builds")
    if totals.get("Total Renter Occupied Housing Units", 0.0) > totals.get("Total Owner Occupied Housing Units", 0.0):
        pool.append("Stabilize rents with multi-year affordability covenants")

    return pool
