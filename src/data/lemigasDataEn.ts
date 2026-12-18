import { Laboratory, NewsItem, PublicationItem, SampleTracking, TestParameter } from '../types';
import {
  FAQ_LIST,
  LABORATORIES_DATA,
  LEMIGAS_INFO,
  MOCK_SAMPLES,
  NEWS_DATA,
  PROFILE_HISTORY,
  PUBLICATIONS_DATA,
  TARIFF_PARAMETERS
} from './lemigasData';

export const LEMIGAS_INFO_EN = {
  ...LEMIGAS_INFO,
  fullName: 'Oil and Gas Testing Center "LEMIGAS"',
  ministry: 'Ministry of Energy and Mineral Resources of the Republic of Indonesia',
  directorate: 'Directorate General of Oil and Gas',
  status: 'Public Service Agency (BLU)',
  foundedDate: 'June 11, 1965',
  operatingHours: 'Monday - Friday: 08:00 - 15:30 WIB (Integrated Service Information Center - PILT)',
  accreditations: [
    { code: 'LP-001-IDN', org: 'KAN', standard: 'SNI ISO/IEC 17025:2017', desc: 'First Accredited Testing Laboratory in Indonesia' },
    { code: 'LK-001-IDN', org: 'KAN', standard: 'SNI ISO/IEC 17025:2017', desc: 'First Accredited Calibration Laboratory in Indonesia' },
    { code: 'LSPro-031-IDN', org: 'KAN', standard: 'SNI ISO/IEC 17065:2012', desc: 'Lubricant & Oil-Gas Product Certification Body' },
    { code: 'PUP-005-IDN', org: 'KAN', standard: 'SNI ISO/IEC 17043:2010', desc: 'Oil and Gas Proficiency Testing Provider' },
    { code: 'ISO 9001:2015', org: 'TUV / BSI', standard: 'Quality Management System', desc: 'Public Service & Integrated PILT Excellence' }
  ],
  stats: {
    samplesTestedYearly: '52,400+',
    accreditedLabs: '36 Units',
    expertScientists: '240+',
    customerSatisfactionIndex: '4.89 / 5.00',
    onTimeRate: '98.6%',
    partnerIndustries: '850+ Companies'
  }
};

export const LABORATORIES_DATA_EN: Laboratory[] = [
  {
    ...LABORATORIES_DATA[0],
    name: 'Fuel Oil & Biofuel Testing Laboratory',
    description: 'Testing laboratory for quality and specification compliance of all commercial fuels, gasoline, diesel, avtur, kerosene, bioethanol, and biodiesel (FAME B35 & B40) in accordance with Directorate General of Oil and Gas decrees and international standards.',
    kanAccreditation: 'KAN LP-001-IDN (ASTM & SNI Methods)',
    instruments: ['CFR F1 & F2 Engine (Octane / Cetane Rating)', 'Automatic Distillation Units ASTM D86', 'Karl Fischer Coulometer', 'Anton Paar DMA 4500M Densimeter', 'GC-SCD Sulfur Analyzer'],
    capabilities: ['Research Octane Number (RON) & Motor Octane Number (MON)', 'Diesel Cetane Number & Cetane Index', 'Light & Heavy Fraction Distillation', 'Ultra-Low Sulfur Diesel (ULSD) Content', 'Biofuel FAME Oxidation Stability']
  },
  {
    ...LABORATORIES_DATA[1],
    name: 'Lubricants & Grease Testing Laboratory',
    description: 'Testing and quality certification center for automotive engine oils, industrial lubricants, transmission fluids, hydraulic oils, and greases for Registered Lubricant Number (NPT) issuance and mandatory SNI compliance.',
    kanAccreditation: 'KAN LP-001-IDN & LSPro-031-IDN',
    instruments: ['Automatic Kinematic Viscometer ASTM D445', 'ICP-OES Spectrometer (Wear & Additive Metals)', 'Cold Cranking Simulator (CCS)', 'Noack Volatility Evaporation Tester', 'Four-Ball Wear Test Machine'],
    capabilities: ['Kinematic Viscosity at 40°C & 100°C and Viscosity Index', 'Total Base Number (TBN) & Total Acid Number (TAN)', 'Metallic Additive Elements (Zn, Ca, Mg, P, Mo)', 'Flash Point & Pour Point Determination', 'Foaming Characteristics & Shear Stability']
  },
  {
    ...LABORATORIES_DATA[2],
    name: 'Natural Gas & Petrochemical Laboratory',
    description: 'Composition testing for pipeline natural gas, LNG, subsidized and commercial LPG, CNG, and petrochemical derivatives to determine heating value, impurities, and custody transfer compliance.',
    kanAccreditation: 'KAN LP-001-IDN (GPA 2261 & ASTM D1945)',
    instruments: ['Gas Chromatograph (GC-TCD, GC-FID, GC-FPD)', 'Dew Point Analyzer (Hydrocarbon & Water)', 'Isoperibol Bomb Calorimeter', 'Total Sulfur Gas Analyzer TS-100', 'Mass Spectrometer'],
    capabilities: ['Gas Composition Analysis C1 to C6+ (Methane, Ethane, Propane, Butane)', 'Gross Heating Value (GHV) & Wobbe Index', 'H2S, Mercaptans & Total Sulfur Content', 'Hydrocarbon Dew Point & Pipeline Moisture Content', 'Commercial LPG Mixture Composition']
  },
  {
    ...LABORATORIES_DATA[3],
    name: 'Oil & Gas Corrosion & Metallurgy Laboratory',
    description: 'Research and mitigation solutions for oil and gas pipelines, geothermal installations, offshore facilities, corrosion inhibitor evaluation, and metallic structural failure analysis.',
    kanAccreditation: 'KAN LP-001-IDN (NACE / AMPP Standards)',
    instruments: ['High Pressure High Temperature (HPHT) Autoclave', 'Rotating Cylinder Electrode (RCE)', 'Bubble Test Apparatus', 'Potentiostat / Galvanostat VersaSTAT', 'Scanning Electron Microscope (SEM-EDX)'],
    capabilities: ['CO2 & H2S Corrosion Inhibitor Efficiency Evaluation', 'Crevice & Pitting Corrosion Metal Testing', 'Material Wall Thickness & Ultrasonic Testing', 'Component Failure Analysis', 'Pipeline Corrosion Rate Modeling']
  },
  {
    ...LABORATORIES_DATA[4],
    name: 'Upstream Exploration Laboratory (Sedimentology & Geochemistry)',
    description: 'Stratigraphic analysis, reservoir rock sedimentology, crude oil and natural gas geochemistry, microfossil biostratigraphy, and source rock characterization for basin hydrocarbon potential studies.',
    kanAccreditation: 'KAN LP-001-IDN',
    instruments: ['Rock-Eval 6 Pyrolyzer', 'Rigaku X-Ray Diffraction (XRD)', 'Petrographic Polarizing Microscope', 'Gas Chromatography - Mass Spectrometry (GC-MS Biomarker)', 'Total Organic Carbon (TOC) Analyzer'],
    capabilities: ['Rock-Eval Pyrolysis & Kerogen Type Determination', 'Petroleum Sterane & Terpane Biomarker Analysis', 'Thin-Section Petrography & XRD Mineral Composition', 'Foraminifera & Nannoplankton Biostratigraphy', 'Stable Carbon & Hydrogen Isotope Analysis']
  },
  {
    ...LABORATORIES_DATA[5],
    name: 'Exploitation & Core Analysis (Reservoir) Laboratory',
    description: 'Testing physical properties of reservoir core plugs, PVT (Pressure-Volume-Temperature) reservoir fluids, Enhanced Oil Recovery (EOR) flooding simulation, and drilling mud evaluation.',
    kanAccreditation: 'KAN LP-001-IDN (API RP 40 & RP 13B)',
    instruments: ['HPHT EOR Core Flooding System', 'Helium Porosimeter & Gas Permeameter', 'Mercury Injection Capillary Pressure (MICP)', 'Mercury-Free PVT Fluid Analysis Cell', 'HPHT Filter Press & Fann VG Meter'],
    capabilities: ['Routine & Special Core Analysis (RCAL & SCAL)', 'Crude Oil PVT Analysis (CCE, Flash, DLE, Viscosity)', 'Polymer & Surfactant EOR Chemical Flooding Tests', 'Reservoir Rock Capillary Pressure & Wettability', 'Drilling Mud Rheology & Physical Properties']
  },
  {
    ...LABORATORIES_DATA[6],
    name: 'Calibration & Metrology Instrumentation Laboratory',
    description: 'Calibration services for oil and gas industrial gauges, laboratory instruments, and custody transfer metering systems traceable to National Measurement Standards (SNSU) and BIPM.',
    kanAccreditation: 'KAN LK-001-IDN (ISO/IEC 17025:2017)',
    instruments: ['Desgranges & Huot Dead Weight Tester (DWT)', 'Fluke Hart Scientific Calibration Temperature Bath', 'Mettler Toledo 6-Decimal Microbalance', 'Standard Volumetric Prover Tank', 'Fluke 8508A Precision Digital Multimeter'],
    capabilities: ['Pressure Calibration (Gauges, Barometers, Transmitters)', 'Temperature Calibration (Thermometers, RTD/TC Sensors, Ovens)', 'Precision Mass & Analytical Balance Calibration', 'Volumetric Glassware Calibration (Pipettes, Burettes, Flasks)', 'Oil & Gas Flowmeter & Prover Loop Calibration']
  },
  {
    ...LABORATORIES_DATA[7],
    name: 'Oil & Gas Environment & Safety Laboratory',
    description: 'Testing of produced water effluent samples, stack/flare exhaust gas emissions, oil sludge, and ambient air quality across upstream and downstream oil and gas operational sites.',
    kanAccreditation: 'KAN LP-001-IDN & Ministry of Environment Endorsed',
    instruments: ['Testo 350 Flue Gas Analyzer', 'Atomic Absorption Spectrophotometer (AAS)', 'Oil & Grease IR Spectrophotometer', 'Sound Level Meter & High Volume Dust Sampler', 'Double-Beam UV-Vis Spectrophotometer'],
    capabilities: ['Wastewater Oil & Grease Content', 'Heavy Metal Analysis (Pb, Cd, Cr, As, Hg, Ni)', 'Chemical Oxygen Demand (COD) & BOD5', 'Stack Gas Emissions (SO2, NOx, CO, O2, Opacity)', 'Oil Sludge Hazardous Waste Characterization']
  }
];

export const TARIFF_PARAMETERS_EN: TestParameter[] = [
  { id: 'bbm-01', name: 'Research Octane Number (RON) CFR Engine', method: 'ASTM D2699', price: 1650000, unit: 'Sample', durationDays: 3, category: 'bbm' },
  { id: 'bbm-02', name: 'Cetane Number CFR Engine', method: 'ASTM D613', price: 1850000, unit: 'Sample', durationDays: 3, category: 'bbm' },
  { id: 'bbm-03', name: 'Atmospheric Distillation ASTM D86', method: 'ASTM D86', price: 450000, unit: 'Sample', durationDays: 2, category: 'bbm' },
  { id: 'bbm-04', name: 'Density at 15°C', method: 'ASTM D4052', price: 275000, unit: 'Sample', durationDays: 1, category: 'bbm' },
  { id: 'bbm-05', name: 'Total Sulfur Content', method: 'ASTM D4294 / D5453', price: 650000, unit: 'Sample', durationDays: 2, category: 'bbm' },
  { id: 'bbm-06', name: 'Bioethanol / Ethanol Content in Gasoline', method: 'ASTM D4815 / GC', price: 850000, unit: 'Sample', durationDays: 3, category: 'bbm' },
  { id: 'bbm-07', name: 'Biodiesel Content (FAME B35/B40)', method: 'EN 14078 / FT-IR', price: 750000, unit: 'Sample', durationDays: 2, category: 'bbm' },
  { id: 'bbm-08', name: 'Flash Point Abel / PMCC', method: 'ASTM D93 / IP 170', price: 350000, unit: 'Sample', durationDays: 1, category: 'bbm' },

  { id: 'lub-01', name: 'Kinematic Viscosity at 40°C & 100°C + VI', method: 'ASTM D445', price: 550000, unit: 'Sample', durationDays: 2, category: 'pelumas' },
  { id: 'lub-02', name: 'Total Base Number (TBN)', method: 'ASTM D2896', price: 420000, unit: 'Sample', durationDays: 2, category: 'pelumas' },
  { id: 'lub-03', name: 'Total Acid Number (TAN)', method: 'ASTM D664', price: 420000, unit: 'Sample', durationDays: 2, category: 'pelumas' },
  { id: 'lub-04', name: 'Wear & Additive Metals (ICP 22 Elements)', method: 'ASTM D5185', price: 950000, unit: 'Sample', durationDays: 3, category: 'pelumas' },
  { id: 'lub-05', name: 'Foaming Tendency', method: 'ASTM D892', price: 480000, unit: 'Sample', durationDays: 2, category: 'pelumas' },
  { id: 'lub-06', name: 'Pour Point', method: 'ASTM D97', price: 320000, unit: 'Sample', durationDays: 1, category: 'pelumas' },
  { id: 'lub-07', name: 'Karl Fischer Coulometric Water Content', method: 'ASTM D6304', price: 380000, unit: 'Sample', durationDays: 1, category: 'pelumas' },

  { id: 'gas-01', name: 'Gas Composition Analysis C1 - C6+ (GC)', method: 'GPA 2261 / ASTM D1945', price: 1250000, unit: 'Sample', durationDays: 3, category: 'gas' },
  { id: 'gas-02', name: 'Gross Heating Value (GHV) & Relative Density', method: 'GPA 2172 / ISO 6976', price: 650000, unit: 'Calculation', durationDays: 1, category: 'gas' },
  { id: 'gas-03', name: 'Natural Gas H2S & Total Sulfur Content', method: 'ASTM D5504 / GC-FPD', price: 950000, unit: 'Sample', durationDays: 3, category: 'gas' },
  { id: 'gas-04', name: 'LPG Composition (Propane & Butane Mix)', method: 'ASTM D2163', price: 1100000, unit: 'Sample', durationDays: 2, category: 'gas' },
  { id: 'gas-05', name: 'LPG Vapor Pressure at 37.8°C', method: 'ASTM D1267', price: 420000, unit: 'Sample', durationDays: 2, category: 'gas' },

  { id: 'res-01', name: 'Rock Porosity & Permeability (Routine Core)', method: 'API RP 40', price: 650000, unit: 'Core Plug', durationDays: 4, category: 'reservoir' },
  { id: 'res-02', name: 'Core Fluid Saturation (Dean-Stark)', method: 'API RP 40', price: 580000, unit: 'Core Plug', durationDays: 3, category: 'reservoir' },
  { id: 'res-03', name: 'Thin-Section Petrography & Diagenesis', method: 'Visual & Point Counting', price: 950000, unit: 'Thin Section', durationDays: 5, category: 'reservoir' },
  { id: 'res-04', name: 'Crude Oil PVT Fluid Analysis (Full Package)', method: 'SPE / OEM Cell', price: 18500000, unit: 'PVT Package', durationDays: 14, category: 'reservoir' },

  { id: 'cor-01', name: 'Bubble Test CO2 Corrosion Inhibitor Rate', method: 'NACE 1D182', price: 2850000, unit: 'Test Point', durationDays: 5, category: 'korosi' },
  { id: 'cor-02', name: 'Rotating Cylinder Electrode (RCE) Flow Simulation', method: 'ASTM G185', price: 4200000, unit: 'Parameter', durationDays: 6, category: 'korosi' },
  { id: 'cor-03', name: 'HPHT Autoclave H2S/CO2 Corrosion Test', method: 'NACE TM0177', price: 7800000, unit: 'Specimen', durationDays: 10, category: 'korosi' },

  { id: 'cal-01', name: 'Pressure Gauge / Pressure Transmitter Calibration', method: 'Standard DWT & Deadweight', price: 450000, unit: 'Instrument', durationDays: 3, category: 'kalibrasi' },
  { id: 'cal-02', name: 'RTD / Thermocouple Temperature Sensor Calibration', method: 'Fluke Dry Well Calibrator', price: 420000, unit: 'Point', durationDays: 3, category: 'kalibrasi' },
  { id: 'cal-03', name: 'Digital / Precision Analytical Balance Calibration', method: 'Class E2/F1 Reference Weights', price: 550000, unit: 'Unit', durationDays: 3, category: 'kalibrasi' }
];

export const MOCK_SAMPLES_EN: SampleTracking[] = [
  {
    ...MOCK_SAMPLES[0],
    sampleType: 'Fuel Oil - Biosolar B35 (Plumpang Fuel Terminal)',
    submissionDate: 'October 24, 2026',
    estimatedCompletionDate: 'October 29, 2026',
    notes: 'All parameters comply with Directorate General of Oil and Gas Decree No. 146.K/10/DJM/2020. The digital Certificate of Analysis (SHU) has been issued with a verified QR Code.',
    parameters: [
      { name: 'Cetane Number', method: 'ASTM D613', result: '53.2', spec: 'Min. 51.0', status: 'Completed' },
      { name: 'Density at 15°C', method: 'ASTM D4052', result: '838.4 kg/m³', spec: '815 - 860 kg/m³', status: 'Completed' },
      { name: 'Biodiesel FAME Content', method: 'EN 14078', result: '35.1% vol', spec: '34.0 - 36.0% vol', status: 'Completed' },
      { name: 'PMCC Flash Point', method: 'ASTM D93', result: '62.0°C', spec: 'Min. 52.0°C', status: 'Completed' },
      { name: 'Water Content', method: 'ASTM D6304', result: '240 mg/kg', spec: 'Max. 350 mg/kg', status: 'Completed' },
      { name: 'Sulfur Content', method: 'ASTM D4294', result: '42.8 mg/kg', spec: 'Max. 50.0 mg/kg (Euro 4)', status: 'Completed' }
    ]
  },
  {
    ...MOCK_SAMPLES[1],
    sampleType: 'Gasoline Engine Lubricant SAE 0W-20 API SP Fully Synthetic',
    submissionDate: 'October 27, 2026',
    estimatedCompletionDate: 'November 02, 2026',
    notes: 'ICP-OES and Kinematic Viscosity testing completed. Foaming tendency and Noack volatility tests are currently underway.',
    parameters: [
      { name: 'Kinematic Viscosity at 100°C', method: 'ASTM D445', result: '8.45 cSt', spec: '6.9 - 9.3 cSt', status: 'Completed' },
      { name: 'Viscosity Index (VI)', method: 'ASTM D2270', result: '172', spec: 'Min. 150', status: 'Completed' },
      { name: 'Cold Cranking Simulator (-35°C)', method: 'ASTM D5293', result: '5420 mPa.s', spec: 'Max. 6200 mPa.s', status: 'Completed' },
      { name: 'Additive Metals (Zn, P, Ca)', method: 'ASTM D5185', result: 'Matches Formula', spec: 'Meets API SP Spec', status: 'Completed' },
      { name: 'Noack Evaporation Loss', method: 'ASTM D5800', result: 'In Progress', spec: 'Max. 14.0%', status: 'In Progress' },
      { name: 'Foaming Tendency', method: 'ASTM D892', result: 'Queued on Bench', spec: 'Max. 10/0 ml', status: 'Pending' }
    ]
  },
  {
    ...MOCK_SAMPLES[2],
    sampleType: 'Transmission Pipeline Natural Gas',
    submissionDate: 'October 28, 2026',
    estimatedCompletionDate: 'October 31, 2026',
    notes: 'Gas chromatography composition and Gross Heating Value calculations completed. Awaiting Technical Manager digital signature.',
    parameters: [
      { name: 'Methane (C1)', method: 'GPA 2261', result: '91.42% mol', spec: 'Min. 85.0% mol', status: 'Completed' },
      { name: 'Ethane (C2)', method: 'GPA 2261', result: '4.85% mol', spec: 'Max. 7.0% mol', status: 'Completed' },
      { name: 'Carbon Dioxide (CO2)', method: 'GPA 2261', result: '2.14% mol', spec: 'Max. 3.0% mol', status: 'Completed' },
      { name: 'Gross Heating Value (GHV)', method: 'ISO 6976', result: '1042 BTU/scf', spec: '950 - 1150 BTU/scf', status: 'Completed' },
      { name: 'H2S Content', method: 'ASTM D5504', result: '< 2.0 ppmv', spec: 'Max. 4.0 ppmv', status: 'Completed' }
    ]
  }
];

export const NEWS_DATA_EN: NewsItem[] = [
  {
    ...NEWS_DATA[0],
    title: 'LEMIGAS Ensures Full B40 Biofuel Quality Readiness for Transport and Power Generation',
    date: 'October 28, 2026',
    summary: 'Comprehensive road trials and stationary generator tests confirm oxidation stability and filter performance meet top national standards.',
    content: 'The Oil and Gas Testing Center (LEMIGAS) under the Directorate General of Oil and Gas, Ministry of Energy and Mineral Resources, confirmed full testing readiness for the mandatory 40% Biodiesel (B40) program. Throughout the trials, LEMIGAS Fuel & Biofuel Laboratories monitored key parameters including filter blocking tendency (FBT), monoglyceride levels, and low-temperature thermal stability, demonstrating smooth injector performance on modern diesel engines.',
    author: 'ESDM Bureau of Communication, Public Information & Cooperation',
    readTime: '4 min read'
  },
  {
    ...NEWS_DATA[1],
    title: 'Strengthening BLU Role, LEMIGAS Supports National Crude Oil Procurement Quality Verification',
    date: 'October 25, 2026',
    summary: 'Under recent regulations, LEMIGAS plays a strategic role verifying imported and domestic crude oil quality to safeguard domestic refinery reliability.',
    content: 'As a leading Public Service Agency (BLU) within the Ministry of Energy and Mineral Resources, LEMIGAS continues to strengthen national energy security by overseeing crude oil assay verification. Equipped with ICP-MS, TBP Distillation, and High-Resolution Sulfur Analyzers, LEMIGAS ensures refinery feedstocks meet yield specifications and remain free from harmful heavy metal contaminants.',
    author: 'LEMIGAS Public Relations Team',
    readTime: '3 min read'
  },
  {
    ...NEWS_DATA[2],
    title: 'Technology Dissemination: Corrosion Mitigation Innovations for Geothermal and Offshore Pipelines',
    date: 'October 21, 2026',
    summary: 'LEMIGAS Corrosion and Metallurgy Laboratory presents advanced research on eco-friendly corrosion inhibitors for high-temperature geothermal wells.',
    content: 'LEMIGAS hosted a Knowledge Sharing Forum titled "Asset Integrity Management and Corrosion Mitigation Strategies in Oil, Gas & Geothermal Facilities". Attended by upstream PSC contractors (KKKS), geothermal operators, and researchers, the forum highlighted HPHT Autoclave laboratory simulations to predict remaining pipeline service life and prevent environmental incidents.',
    author: 'LEMIGAS Corrosion Laboratory',
    readTime: '5 min read'
  },
  {
    ...NEWS_DATA[3],
    title: 'KAN Extends LEMIGAS ISO/IEC 17025 Accreditation with 42 Newly Approved Testing Scopes',
    date: 'October 15, 2026',
    summary: 'The National Accreditation Committee (KAN) reaffirms LEMIGAS LP-001-IDN and LK-001-IDN status with an unbroken multi-decade quality track record.',
    content: 'The Ministry of ESDM commended LEMIGAS for maintaining its prestigious KAN LP-001-IDN and LK-001-IDN accreditations. The 42 newly added testing parameters cover Sustainable Aviation Fuel (SAF), pure hydrogen gas analysis, and eco-friendly biolubricant elastomer compatibility testing.',
    author: 'Public Relations & Publications Subdivision',
    readTime: '3 min read'
  }
];

export const PUBLICATIONS_DATA_EN: PublicationItem[] = [
  {
    ...PUBLICATIONS_DATA[0],
    title: 'Evaluation of Oxidation Stability and Deposit Characteristics of B40 Fuel Blends in Heavy-Duty Diesel Combustion Chambers',
    abstract: 'This study analyzes the impact of 40% FAME blending in diesel fuel on injector deposit formation rates and 180-day storage stability. Rancimat testing and LEMIGAS engine dynamometer rigs demonstrate that phenolic-based antioxidant additives maintain an induction period above 20 hours.'
  },
  {
    ...PUBLICATIONS_DATA[1]
  },
  {
    ...PUBLICATIONS_DATA[2],
    abstract: 'Organic geochemical studies using Rock-Eval Pyrolysis and gas chromatography biomarkers on 32 core samples reveal peak thermal maturity within the Kembelangan Formation with Type II/III kerogen, indicating condensate and wet gas hydrocarbon potential.'
  },
  {
    ...PUBLICATIONS_DATA[3]
  }
];

export const PROFILE_HISTORY_EN = {
  milestones: [
    { year: '1965', title: 'Establishment of LEMIGAS', desc: 'Founded on June 11, 1965 by Dr. Ibnu Sutowo as Indonesia\'s first national petroleum research, testing, and expertise institution.' },
    { year: '1977', title: 'Oil & Gas Technology Development Center', desc: 'Transformed into PPTMGB LEMIGAS under the Ministry of Mines and Energy, serving as the national reference from upstream to downstream operations.' },
    { year: '1990', title: 'First KAN Accreditation in Indonesia', desc: 'LEMIGAS became the very first testing and calibration institution in Indonesia accredited by KAN under codes LP-001-IDN and LK-001-IDN.' },
    { year: '2008', title: 'Public Service Agency (BLU) Status', desc: 'Designated as a Public Service Agency by the Ministry of Finance to accelerate responsive, transparent commercial and public laboratory services.' },
    { year: '2021', title: 'Restructuring as Oil & Gas Testing Center', desc: 'Under Minister of ESDM Regulation No. 6 of 2021, reorganized as the Oil and Gas Testing Center (LEMIGAS) under the Directorate General of Oil and Gas.' },
    { year: '2026', title: 'Modern Era & Energy Transition', desc: 'Expanding laboratory capacity for B35-B40 Biofuels, Sustainable Aviation Fuel (SAF), hydrogen, geothermal, CCS/CCUS, and national energy quality oversight.' }
  ],
  vision: 'To Become a Leading, Trusted, and Globally Competitive Oil and Gas Testing Center and Scientific Service Institution.',
  mission: [
    'Deliver professional, accurate, and internationally standardized laboratory testing, calibration, technical inspection, and certification services for oil and gas products.',
    'Support national energy security and commodity quality assurance through quality monitoring of petroleum and biofuel products.',
    'Develop advanced testing methodologies, technological capabilities, and human resource competencies across oil, gas, and renewable energy sectors.',
    'Provide transparent, accountable, corruption-free, and customer-centric public services as a Public Service Agency (BLU).'
  ],
  values: [
    { letter: 'Ber', word: 'Service-Oriented', desc: 'Committed to delivering service excellence for customer and public satisfaction.' },
    { letter: 'A', word: 'Accountable', desc: 'Responsible for public trust with high integrity and full transparency.' },
    { letter: 'K', word: 'Competent', desc: 'Continuously learning and advancing scientific and testing capabilities.' },
    { letter: 'H', word: 'Harmonious', desc: 'Caring, respecting diversity, and fostering constructive collaboration.' },
    { letter: 'L', word: 'Loyal', desc: 'Dedicated to prioritizing national interests and energy sovereignty.' },
    { letter: 'A', word: 'Adaptive', desc: 'Continuously innovating and embracing technological transformation.' },
    { letter: 'K', word: 'Collaborative', desc: 'Building synergistic partnerships across all energy sector stakeholders.' }
  ]
};

export const FAQ_LIST_EN = [
  {
    q: 'How do I submit testing samples to PILT LEMIGAS?',
    a: 'Clients may deliver samples directly to the Integrated Service Information Center (PILT) at LEMIGAS Cipulir Campus, or ship them via courier accompanied by the online Testing Application Form (FPPU) and Safety Data Sheet (SDS). PILT staff verify sample volume and sealing before issuing an official registration receipt.'
  },
  {
    q: 'What is the minimum sample volume required for Fuel Oil and Lubricant testing?',
    a: 'Full specification testing of commercial fuel oil requires a minimum of 5 liters (in sealed metal cans or amber glass bottles). Lubricant samples require 1 to 2 liters depending on the selected parameter package.'
  },
  {
    q: 'How can I verify the authenticity of a LEMIGAS Certificate of Analysis (SHU)?',
    a: 'Every official SHU issued by LEMIGAS carries a unique document code and a BSrE / BSSN digitally certified QR Code. Scan the QR Code via lemigas.esdm.go.id to validate document numbers, client names, approval dates, and test parameter results.'
  },
  {
    q: 'Does LEMIGAS provide on-site instrument calibration services?',
    a: 'Yes. LEMIGAS Calibration Laboratory (KAN LK-001-IDN) performs in-situ / on-site calibration for oil and gas metering stations, prover tanks, storage tanks, and industrial instruments that cannot be transported to the Cipulir campus.'
  },
  {
    q: 'How is payment processed for BLU LEMIGAS testing fees?',
    a: 'Payments are processed cashlessly via the Ministry of Finance SIMPONI (Online PNBP System) using a Billing Code issued by LEMIGAS Finance, payable through designated banks, ATMs, or mobile banking.'
  }
];
