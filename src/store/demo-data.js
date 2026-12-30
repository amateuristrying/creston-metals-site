/* ------------------------------------------------------------------
   Sample data for the Creston Store demo. Everything here is invented
   for illustration: items are real Creston product lines with their HSN
   headings, but quantities, rates, heats and parties are samples.
   Stock is never stored: it is the sum of the movements, as in the
   real product.
------------------------------------------------------------------- */
export const COMPANY = {
  name: 'Creston Metals',
  gstin: '26XXXXX0000X1Z5',
  state: 'Dadra and Nagar Haveli and Daman and Diu',
};

export const STATES = [
  'Dadra and Nagar Haveli and Daman and Diu',
  'Gujarat',
  'Maharashtra',
  'Karnataka',
  'Tamil Nadu',
  'Telangana',
  'Rajasthan',
  'Madhya Pradesh',
  'Delhi',
];

// The value above which a consignment needs an e-way bill. A setting, not law in code.
export const SETTINGS = { ewayThreshold: 50000, hsnDigits: 4 };

export const YARDS = [
  { id: 'A', name: 'Yard A', bays: ['Bay 1', 'Bay 2', 'Bay 3', 'Bay 4'] },
  { id: 'B', name: 'Yard B', bays: ['Bay 1', 'Bay 2'] },
];

export const ITEMS = [
  { id: 'tmt12', name: 'TMT bar Fe 500D', spec: '12 mm', family: 'Ferrous', hsn: '721420', gst: 18, reorder: 20, piece: '1 pc (12 m) ≈ 10.67 kg' },
  { id: 'tmt16', name: 'TMT bar Fe 500D', spec: '16 mm', family: 'Ferrous', hsn: '721420', gst: 18, reorder: 15, piece: '1 pc (12 m) ≈ 18.96 kg' },
  { id: 'hrc', name: 'HR coil', spec: '2.5 mm', family: 'Ferrous', hsn: '720839', gst: 18, reorder: 30, piece: 'per coil, by weighment' },
  { id: 'crc', name: 'CR coil', spec: '1.0 mm', family: 'Ferrous', hsn: '720917', gst: 18, reorder: 10, piece: 'per coil, by weighment' },
  { id: 'billet', name: 'Billet', spec: '125 × 125 mm', family: 'Ferrous', hsn: '7207', gst: 18, reorder: 40, piece: 'per piece, by weighment' },
  { id: 'angle', name: 'Angle', spec: '65 × 65 × 6 mm', family: 'Ferrous', hsn: '721621', gst: 18, reorder: 8, piece: '1 m ≈ 5.80 kg' },
  { id: 'ss304', name: 'Stainless sheet 304, cold-rolled', spec: '2 mm', family: 'Ferrous', hsn: '721933', gst: 18, reorder: 5, piece: 'per sheet, by weighment' },
  { id: 'cu', name: 'Copper cathode', spec: 'LME Grade A', family: 'Non-ferrous', hsn: '740311', gst: 18, reorder: 5, piece: 'per bundle, by weighment' },
  { id: 'al', name: 'Aluminium ingot', spec: '99.7%', family: 'Non-ferrous', hsn: '760110', gst: 18, reorder: 8, piece: 'per ingot ≈ 22 kg' },
  { id: 'zn', name: 'Zinc ingot', spec: 'SHG 99.995%', family: 'Non-ferrous', hsn: '790111', gst: 18, reorder: 6, piece: 'per ingot ≈ 25 kg' },
  { id: 'ni', name: 'Nickel cathode', spec: '99.8%', family: 'Non-ferrous', hsn: '750210', gst: 18, reorder: 2, piece: 'per drum, by weighment' },
  { id: 'pb', name: 'Lead ingot', spec: '99.97%', family: 'Non-ferrous', hsn: '780110', gst: 18, reorder: 3, piece: 'per ingot ≈ 25 kg' },
  { id: 'sn', name: 'Tin ingot', spec: '99.9%', family: 'Non-ferrous', hsn: '800110', gst: 18, reorder: 0.5, piece: 'per ingot ≈ 25 kg' },
];

const H = 3600e3;
const D = 24 * H;

// [hours ago, type, item, heat, qty (t), from, to, rate (₹/t), party, by]
const SEED = [
  [D * 20, 'receipt', 'tmt12', 'H-24102', 38.4, null, 'A:Bay 1', 54800, 'Mill dispatch, Raipur', 'R. Patel'],
  [D * 19, 'receipt', 'hrc', 'C-88014', 46.2, null, 'A:Bay 2', 53200, 'Stockist, Vapi', 'R. Patel'],
  [D * 18, 'receipt', 'billet', 'B-5521', 62.0, null, 'B:Bay 1', 45600, 'Mill dispatch, Raigarh', 'S. Desai'],
  [D * 17, 'receipt', 'cu', 'CU-2611', 9.8, null, 'A:Bay 3', 905000, 'Importer, Mumbai', 'R. Patel'],
  [D * 16, 'receipt', 'tmt16', 'H-24109', 22.6, null, 'A:Bay 1', 54600, 'Mill dispatch, Raipur', 'S. Desai'],
  [D * 15, 'receipt', 'al', 'AL-7730', 12.4, null, 'A:Bay 3', 243000, 'Smelter dispatch, Odisha', 'R. Patel'],
  [D * 14, 'receipt', 'crc', 'C-90122', 14.5, null, 'A:Bay 2', 61500, 'Stockist, Vapi', 'S. Desai'],
  [D * 13, 'receipt', 'zn', 'ZN-1408', 8.6, null, 'A:Bay 3', 283000, 'Smelter dispatch, Udaipur', 'R. Patel'],
  [D * 12, 'receipt', 'angle', 'S-3310', 11.2, null, 'B:Bay 2', 57400, 'Rolling mill, Bhavnagar', 'S. Desai'],
  [D * 11, 'receipt', 'ss304', 'SS-4471', 6.3, null, 'A:Bay 4', 208000, 'Stockist, Ahmedabad', 'R. Patel'],
  [D * 10, 'receipt', 'ni', 'NI-0907', 1.8, null, 'A:Bay 3', 1540000, 'Importer, Mumbai', 'R. Patel'],
  [D * 9, 'receipt', 'pb', 'PB-2201', 4.2, null, 'A:Bay 4', 193000, 'Refiner, Silvassa', 'S. Desai'],
  [D * 8, 'receipt', 'sn', 'SN-0316', 0.9, null, 'A:Bay 4', 2980000, 'Importer, Mumbai', 'R. Patel'],
  [D * 7, 'sale', 'crc', 'C-90122', 7.0, 'A:Bay 2', null, 66800, 'Fabricator, Daman|Dadra and Nagar Haveli and Daman and Diu', 'K. Shah'],
  [D * 6, 'transfer', 'hrc', 'C-88014', 8.2, 'A:Bay 2', 'B:Bay 2', null, null, 'S. Desai'],
  [D * 5, 'sale', 'ni', 'NI-0907', 1.8, 'A:Bay 3', null, 1612000, 'Plating works, Pune|Maharashtra', 'K. Shah'],
  [D * 4, 'sale', 'sn', 'SN-0316', 0.5, 'A:Bay 4', null, 3110000, 'Solder maker, Surat|Gujarat', 'K. Shah'],
  [D * 3, 'receipt', 'tmt12', 'H-24117', 24.5, null, 'A:Bay 4', 55600, 'Mill dispatch, Raipur', 'R. Patel'],
  [D * 2, 'sale', 'tmt12', 'H-24102', 21.0, 'A:Bay 1', null, 59200, 'Builder, Silvassa|Dadra and Nagar Haveli and Daman and Diu', 'K. Shah'],
  [D * 1, 'transfer', 'billet', 'B-5521', 12.0, 'B:Bay 1', 'A:Bay 1', null, null, 'S. Desai'],
  [H * 5, 'sale', 'tmt16', 'H-24109', 9.4, 'A:Bay 1', null, 58900, 'Contractor, Nashik|Maharashtra', 'K. Shah'],
  [H * 2, 'receipt', 'cu', 'CU-2614', 3.2, null, 'A:Bay 3', 912000, 'Importer, Mumbai', 'R. Patel'],
];

export function fyOf(date) {
  const y = date.getFullYear() - (date.getMonth() < 3 ? 1 : 0);
  return `${String(y).slice(2)}-${String(y + 1).slice(2)}`;
}

const PREFIX = { receipt: 'GRN', transfer: 'TRF', sale: '', adjust: 'ADJ' };
export function nextNumber(movements, type, date = new Date()) {
  const fy = fyOf(date);
  const count = movements.filter((m) => m.type === type).length;
  const base = { receipt: 170, transfer: 60, sale: 138, adjust: 10 }[type];
  const seq = String(base + count + 1).padStart(4, '0');
  return PREFIX[type] ? `CS/${PREFIX[type]}/${fy}/${seq}` : `CS/${fy}/${seq}`;
}

export function seedMovements(now = Date.now()) {
  const list = [];
  SEED.forEach(([ago, type, item, heat, qty, from, to, rate, party, by], i) => {
    const at = now - ago;
    const [partyName, partyState] = (party || '').split('|');
    list.push({
      id: `seed-${i}`,
      no: nextNumber(list, type, new Date(at)),
      type,
      at,
      item,
      batch: heat,
      qty,
      from,
      to,
      rate,
      party: partyName || null,
      partyState: partyState || null,
      by,
    });
  });
  return list;
}
