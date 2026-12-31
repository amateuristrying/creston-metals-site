/* ------------------------------------------------------------------
   Reference data for the Creston Store demo. The demo starts empty:
   nothing here is stock. MATERIALS is a starting library people pick
   from or ignore; any name can be typed instead. HSN codes are the
   4-digit headings and GST is the usual rate; both are suggestions the
   company's chartered accountant confirms, and both stay editable.
------------------------------------------------------------------- */
export const COMPANY = {
  name: 'Creston Metals',
  state: 'Dadra and Nagar Haveli and Daman and Diu',
};

export const STATES = [
  'Dadra and Nagar Haveli and Daman and Diu',
  'Gujarat',
  'Maharashtra',
  'Goa',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'Andhra Pradesh',
  'Kerala',
  'Rajasthan',
  'Madhya Pradesh',
  'Chhattisgarh',
  'Odisha',
  'West Bengal',
  'Uttar Pradesh',
  'Haryana',
  'Punjab',
  'Delhi',
];

// Settings, not law written into code.
export const SETTINGS = { ewayThreshold: 50000, hsnDigits: 4 };

export const YARDS = [
  { id: 'A', name: 'Yard A', bays: ['Bay 1', 'Bay 2', 'Bay 3', 'Bay 4'] },
  { id: 'B', name: 'Yard B', bays: ['Bay 1', 'Bay 2'] },
];

// [name, hsn, example grade or size]
export const MATERIALS = [
  {
    group: 'Long steel',
    items: [
      ['TMT bar', '7214', 'Fe 500D, 12 mm'],
      ['Wire rod', '7213', '5.5 mm, SAE 1008'],
      ['Round bar', '7214', 'EN8, 40 mm'],
      ['Angle', '7216', '65 × 65 × 6 mm'],
      ['Channel', '7216', 'ISMC 100'],
      ['Beam', '7216', 'ISMB 200'],
      ['Billet', '7207', '125 × 125 mm'],
      ['Bloom', '7207', '200 × 200 mm'],
    ],
  },
  {
    group: 'Flat steel',
    items: [
      ['HR coil', '7208', '2.5 mm × 1250 mm'],
      ['HR plate', '7208', '10 mm, IS 2062 E250'],
      ['Chequered plate', '7208', '5 mm'],
      ['CR coil', '7209', '1.0 mm × 1250 mm'],
      ['CR sheet', '7209', '0.8 mm, 2500 × 1250 mm'],
      ['GP coil', '7210', '0.5 mm, Z120'],
      ['Colour-coated sheet', '7210', '0.45 mm, RAL 9002'],
      ['Stainless steel sheet', '7219', '304, 2 mm'],
    ],
  },
  {
    group: 'Pipes, wire and fasteners',
    items: [
      ['ERW pipe', '7306', '50 NB, medium'],
      ['Square hollow section', '7306', '40 × 40 × 2 mm'],
      ['Seamless pipe', '7304', '2 in, SCH 40'],
      ['GI wire', '7217', '4 mm'],
      ['Binding wire', '7217', '18 gauge'],
      ['Nails', '7317', '3 in'],
      ['Bolts and nuts', '7318', 'M16 × 60, grade 8.8'],
    ],
  },
  {
    group: 'Non-ferrous',
    items: [
      ['Copper cathode', '7403', 'LME Grade A'],
      ['Copper wire rod', '7408', '8 mm'],
      ['Brass rod', '7407', 'CW614N, 20 mm'],
      ['Aluminium ingot', '7601', '99.7%'],
      ['Aluminium sheet', '7606', '1100, 1 mm'],
      ['Aluminium extrusion', '7604', '6063 T6'],
      ['Zinc ingot', '7901', 'SHG 99.995%'],
      ['Lead ingot', '7801', '99.97%'],
      ['Nickel cathode', '7502', '99.8%'],
      ['Tin ingot', '8001', '99.9%'],
    ],
  },
  {
    group: 'Scrap',
    items: [
      ['Iron and steel scrap', '7204', 'HMS 1 & 2'],
      ['Copper scrap', '7404', 'Millberry'],
      ['Aluminium scrap', '7602', 'Taint tabor'],
    ],
  },
  {
    group: 'Ferro alloys',
    items: [
      ['Ferro manganese', '7202', 'HC, 70% Mn'],
      ['Ferro silicon', '7202', '70% Si'],
    ],
  },
];

export const MATERIAL_INDEX = Object.fromEntries(
  MATERIALS.flatMap(({ group, items }) => items.map(([name, hsn, example]) => [name.toLowerCase(), { name, hsn, example, family: group }])),
);

export function fyOf(date) {
  const y = date.getFullYear() - (date.getMonth() < 3 ? 1 : 0);
  return `${String(y).slice(2)}-${String(y + 1).slice(2)}`;
}

const PREFIX = { receipt: 'GRN', transfer: 'TRF', sale: '', adjust: 'ADJ' };
export function nextNumber(movements, type, date = new Date()) {
  const fy = fyOf(date);
  const seq = String(movements.filter((m) => m.type === type).length + 1).padStart(4, '0');
  return PREFIX[type] ? `CS/${PREFIX[type]}/${fy}/${seq}` : `CS/${fy}/${seq}`;
}
