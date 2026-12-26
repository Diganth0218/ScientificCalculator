// Unit definitions: linear categories use factor-to-base;
// temperature is affine and handled specially.
export const UNIT_CATEGORIES = {
  Length: { base: 'Meter', units: { Millimeter: 0.001, Centimeter: 0.01, Meter: 1, Kilometer: 1000, Inch: 0.0254, Foot: 0.3048, Yard: 0.9144, Mile: 1609.344 } },
  Mass: { base: 'Kilogram', units: { Milligram: 1e-6, Gram: 0.001, Kilogram: 1, Tonne: 1000, Pound: 0.45359237, Ounce: 0.028349523125 } },
  Area: { base: 'Square meter', units: { 'Square centimeter': 0.0001, 'Square meter': 1, 'Square kilometer': 1e6, 'Square foot': 0.09290304, Acre: 4046.8564224, Hectare: 10000 } },
  Volume: { base: 'Liter', units: { Milliliter: 0.001, Liter: 1, 'Cubic meter': 1000, Gallon: 3.785411784 } },
  Time: { base: 'Second', units: { Millisecond: 0.001, Second: 1, Minute: 60, Hour: 3600, Day: 86400 } },
  Speed: { base: 'Meter per second', units: { 'Meter per second': 1, 'Kilometer per hour': 1 / 3.6, 'Miles per hour': 0.44704 } },
  Pressure: { base: 'Pascal', units: { Pascal: 1, Kilopascal: 1000, Bar: 100000, Atmosphere: 101325, PSI: 6894.757293168361 } },
  Energy: { base: 'Joule', units: { Joule: 1, Kilojoule: 1000, Calorie: 4.184, 'Kilowatt-hour': 3600000 } },
  Power: { base: 'Watt', units: { Watt: 1, Kilowatt: 1000, Horsepower: 745.699872 } },
  Temperature: { base: 'Celsius', units: { Celsius: null, Fahrenheit: null, Kelvin: null } },
};

export function convert(value, category, from, to) {
  if (typeof value !== 'number' || Number.isNaN(value)) throw new Error('Enter a numeric value');
  const cat = UNIT_CATEGORIES[category];
  if (!cat) throw new Error(`Unknown category "${category}"`);
  if (!(from in cat.units) || !(to in cat.units)) throw new Error('Unknown unit for this category');
  if (category === 'Temperature') {
    let celsius;
    if (from === 'Celsius') celsius = value;
    else if (from === 'Fahrenheit') celsius = (value - 32) * 5 / 9;
    else celsius = value - 273.15;
    if (to === 'Celsius') return celsius;
    if (to === 'Fahrenheit') return celsius * 9 / 5 + 32;
    return celsius + 273.15;
  }
  return value * cat.units[from] / cat.units[to];
}

export function conversionFormula(category, from, to) {
  if (category === 'Temperature') return 'Via Celsius: °C = (°F − 32) × 5/9 · K = °C + 273.15';
  const f = UNIT_CATEGORIES[category].units[from] / UNIT_CATEGORIES[category].units[to];
  return `1 ${from} = ${Number.parseFloat(f.toPrecision(10))} ${to}`;
}
