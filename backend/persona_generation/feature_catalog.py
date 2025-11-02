"""Column groupings leveraged for persona generation prompts."""

from __future__ import annotations

from typing import Dict, List

# Core demographic dimensions
RACE_COLUMNS: List[str] = [
    "White (Not Hispanic or Latino)",
    "Black (Not Hispanic or Latino)",
    "Hispanic or Latino",
    "Asian (Not Hispanic or Latino)",
    "American Indian (Not Hispanic or Latino)",
    "Native Hawaiian and Other Pacific Islander (Not Hispanic or Latino)",
    "Single Race Other (Not Hispanic or Latino)",
    "Two or More Races Other (Not Hispanic or Latino)",
]

GENDER_COLUMNS: List[str] = [
    "Total Female Population",
    "Total Male Population",
]

AGE_COLUMNS: List[str] = [
    "Population Age Under 5",
    "Population Age 5 to 9",
    "Population Age 10 to 14",
    "Population Age 15 to 19",
    "Population Age 20 to 24",
    "Population Age 25 to 34",
    "Population Age 35 to 44",
    "Population Age 45 to 54",
    "Population Age 55 to 59",
    "Population Age 60 to 64",
    "Population Age 65 to 74",
    "Population Age 75 to 84",
    "Population Age Over 85",
]

EDUCATION_COLUMNS: List[str] = [
    "Education Less than 9th Grade",
    "Education 9th to 12th Grade, No Diploma",
    "Education High School Degree",
    "Education Some College No Degree",
    "Education Associate Degree",
    "Education Bachelor's Degree",
    "Education Graduate Degree",
]

INCOME_COLUMNS: List[str] = [
    "Income Less than $25,000",
    "Income $25,000 to $49,999",
    "Income $50,000 to $74,999",
    "Income $75,000 to $99,999",
    "Income $100,000 to $124,999",
    "Income $125,000 to $149,999",
    "Income $150,000 to $199,999",
    "Income $200,000 or More",
]

HOUSING_COST_COLUMNS: List[str] = [
    "Median Gross Rent as a Percentage of Income",
    "Median Home Rent",
    "Median Household Income",
    "Median Home Value",
    "Median Home Costs as a Percentage of Income with a Mortgage",
    "Median Home Costs as a Percentage of Income without a Mortgage",
    "Median Monthly Ownership Costs as a Percentage of Income",
]

HOUSEHOLD_STABILITY_COLUMNS: List[str] = [
    "Housing Insecurity Among Adults",
    "Home Owner Excessive Housing Costs",
    "Renter Excessive Housing Costs",
    "Owner Housing with 1 or more of the 4 severe housing problems",
    "Renter Housing with 1 or more of the 4 severe housing problems",
    "Households Receiving SNAP",
    "Households with Public Assistance Income",
    "Housing Units with No Vehicles (USDA)",
    "Walkability Employment-Housing Mix Ranking",
]

FAMILY_STRUCTURE_COLUMNS: List[str] = [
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

ASSISTED_HOUSING_COLUMNS: List[str] = [
    "HUD Subsidized Housing Units",
    "Federally Assisted Rental Homes Assisted by Section 8 Contracts",
    "Federally Assisted Rental Homes Assisted by Public Housing",
    "Federally Assisted Rental Homes Assisted by Project Based Vouchers",
]

FEATURE_GROUPS: Dict[str, List[str]] = {
    "race": RACE_COLUMNS,
    "gender": GENDER_COLUMNS,
    "age": AGE_COLUMNS,
    "education": EDUCATION_COLUMNS,
    "income": INCOME_COLUMNS,
    "housing_costs": HOUSING_COST_COLUMNS,
    "household_stability": HOUSEHOLD_STABILITY_COLUMNS,
    "family_structure": FAMILY_STRUCTURE_COLUMNS,
    "assisted_housing": ASSISTED_HOUSING_COLUMNS,
}
