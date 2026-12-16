export const categories = [
  { id: 'carpentry', name: 'Carpentry', icon: '🪚' },
  { id: 'plumbing', name: 'Plumbing', icon: '🚰' },
  { id: 'electrical', name: 'Electrical', icon: '💡' },
  { id: 'painting', name: 'Painting', icon: '🎨' },
  { id: 'ac', name: 'AC Repair', icon: '❄️' },
  { id: 'generator', name: 'Generator', icon: '⚡' },
  { id: 'welding', name: 'Welding', icon: '🔥' },
  { id: 'masonry', name: 'Masonry', icon: '🧱' },
  { id: 'tiling', name: 'Tiling', icon: '◼️' },
  { id: 'cleaning', name: 'Cleaning', icon: '🧹' },
  { id: 'mechanic', name: 'Mechanic', icon: '🔧' },
  { id: 'electronics', name: 'Electronics', icon: '📱' },
];

export type Artisan = {
  id: string; name: string; category: string; summary: string; rating: number;
  reviews: number; jobs: number; area: string; distance: string; verified: boolean;
  available: boolean; initials: string; years: number;
};

export const artisans: Artisan[] = [
  { id: 'a1', name: 'Adebayo Ogunleye', category: 'carpentry', summary: 'Furniture repair, cabinets, doors and roofing carpentry.', rating: 4.8, reviews: 42, jobs: 57, area: 'Bodija', distance: '1.2 km', verified: true, available: true, initials: 'AO', years: 12 },
  { id: 'a2', name: 'Chukwuemeka Obi', category: 'electrical', summary: 'Wiring, fault finding, inverter and solar installation.', rating: 4.9, reviews: 63, jobs: 88, area: 'Ring Road', distance: '2.4 km', verified: true, available: true, initials: 'CO', years: 9 },
  { id: 'a3', name: 'Tunde Balogun', category: 'plumbing', summary: 'Leaks, borehole fittings, water heaters and drainage.', rating: 4.6, reviews: 31, jobs: 40, area: 'Challenge', distance: '3.1 km', verified: true, available: false, initials: 'TB', years: 7 },
  { id: 'a4', name: 'Funke Adeyemi', category: 'painting', summary: 'Interior and exterior painting, POP and decoration.', rating: 4.7, reviews: 27, jobs: 35, area: 'Agodi', distance: '4.0 km', verified: false, available: true, initials: 'FA', years: 5 },
  { id: 'a5', name: 'Ibrahim Lawal', category: 'ac', summary: 'AC installation, gas refill and servicing.', rating: 4.5, reviews: 19, jobs: 26, area: 'Iyaganku', distance: '2.8 km', verified: true, available: true, initials: 'IL', years: 6 },
];

export const quotes = [
  { id: 'q1', artisanId: 'a1', total: 45000, materials: true, days: 2, start: 'Tomorrow, 10:00', inspection: false, note: 'Includes hinges, board and varnish. Excludes new handles.' },
  { id: 'q2', artisanId: 'a5', total: 38000, materials: false, days: 3, start: 'Thu, 09:00', inspection: true, note: 'Inspection first. Materials billed at cost with receipts.' },
];

export const requests = [
  { id: 'r1', title: 'Fix damaged kitchen cabinet', category: 'Carpentry', area: 'Bodija', budget: '₦30k–60k', time: 'Tomorrow', quotes: 2, expires: '5h left', distance: '1.2 km', desc: 'Two cabinet doors have come off their hinges and the base board is swollen.' },
  { id: 'r2', title: 'Wardrobe door repair', category: 'Carpentry', area: 'Agodi', budget: '₦15k–25k', time: 'This week', quotes: 1, expires: '1d left', distance: '3.5 km', desc: 'Sliding door is off track. Needs new rollers.' },
  { id: 'r3', title: 'Build shoe rack', category: 'Carpentry', area: 'Challenge', budget: '₦20k–35k', time: 'Flexible', quotes: 0, expires: '2d left', distance: '4.1 km', desc: 'Wooden shoe rack, about 1.2m wide, 5 shelves.' },
];

export const naira = (n: number) => '₦' + n.toLocaleString('en-NG');
