// Public document extracts. Never infer an award, expenditure or a reporting
// relationship from the existence of a tender.
const directory = 'https://www.lgkp.gov.pk/pages/city-tehsil-local-governments';
const revenue = 'https://revenue.kp.gov.pk/notification/sub-divisions-and-tehsils-in-district-peshawar/';
const budget = 'https://www.mis.finance.gkp.pk/attachments/1458f9f06bc311f1afeccf40eb9b9b8d/download#page=59';
const tender = 'https://pda.kp.gov.pk/public/uploads/media/advertisement-pdf-1a064900b3860fb054e6ece27d5da3b7.pdf#page=1';
const utility = 'https://www.wsspeshawar.org.pk/Zonal_Boundaries';
const town = 'Bagh-e-Naran Roundabout, Hayatabad';
const road = 'Damaged road';
const programme='https://pc.gov.pk/uploads/archives/PSDP_2026-27_Final.pdf';
const bypass='Peshawar Northern Bypass';
const nha='National Highway Authority';
const areas = ['Peshawar City','Chamkani','Mathra','Shahalam','Peshtakhara'];
export const region = {
  province:'Khyber Pakhtunkhwa', division:'Peshawar', district:'Peshawar',
  districts:['Peshawar','Charsadda','Nowshera','Mohmand','Khyber'],
  tehsils:areas, localBodies:['CMG Peshawar East','CMG Peshawar West',
    ...areas.slice(1).map(x=>'TMA '+x)], directory,revenue,
  anchors:[
    ['Peshawar City',34.008,71.579,'https://coordlab.app/cities/peshawar/'],
    ['Chamkani',34.005,71.649,'https://mapcarta.com/14708858'],
    ['Mathra',34.101,71.478,'https://mapcarta.com/14687046'],
    ['Shahalam',34.107,71.573,'https://tools.paintmaps.com/map-cropping/PK/4-1108692347/samples'],
    ['Peshtakhara',33.962,71.505,'https://urbanpolicyunit.gkp.pk/wp-content/uploads/2024/10/UPPU-PEW-D4-Task-C-MP-Report-15.10.24-MY.pdf#page=175']
  ]
};
export const procurement = {
  id:'PDA-BEN-20260311',title:'Bagh-e-Naran roundabout road rehabilitation',
  owner:'Peshawar Development Authority · Internal Roads',area:town,service:road,
  source:tender,estimate:19790000,bidDeadline:'2026-03-11',published:null,
  year:null,origin:'PDA invitation for bids · manual transcription',
  allocated:null,approved:null,awarded:null,released:null,committed:null,spent:null
};
export const finance = {
  federal:{
    programmeHash:'442a528228f7ce0c4439955fdf0c09a6c3db7319e609c4174cf2fcb5363dc318',
    projects:[
      {id:'PSDP-2026-27-28',owner:nha,title:bypass+' · 32.2 km · third revision',
        approval:'ECNEC 2023-12-11',cost:27051680000,priorEstimate:24181225000,
        allocated:1000000000,source:programme+'#page=11'},
      {id:'PSDP-2026-27-369',owner:'Higher Education Commission',
        title:'Shaheed Benazir Bhutto Women University, Peshawar · strengthening',
        approval:'DDWP 2021-02-12',cost:1730766000,priorEstimate:1197500000,
        allocated:250000000,source:programme+'#page=34'}
    ].map(p=>({...p,district:'Peshawar',spent:null,committed:null,released:null,physical:null,
      published:null,origin:'Planning Commission · manual transcription'})),
    source:'https://pc.gov.pk/uploads/psdp/Expenditure-Summary-2026-27-November-2026.pdf',
    sha256:'74f1ddcfcf696e774a527fe41b5d60840624ea50742cb7d0bc10e5bbc7f8c370',
    period:'July–November 2026',published:null,origin:'Planning Commission · manual transcription · p.1',
    rows:[
      ['Federal PSDP',1000000,445457.93,198490.79],
      ['Federal ministries',682485.49,321737.85,147253.43],
      ['Corporations',312514.51,123720.08,51237.36],
      ['Project liabilities',4000,null,null],
      ['New initiatives (CPEC 2.0)',1000,null,null],
      ['Higher Education Commission',46000,16100,5927.67],
      ['National Highway Authority',224514.51,92920.08,20928.16],
      ['Water Resources Division',103086.43,90804.43,24079.25],
      ['National Health Services',10065,9638.70,7175.13],
      ['Federal Education & Professional Training',36312,15193.76,8400.80]
    ].map(([title,allocation,authorization,spent],i)=>({
      title,parent:i===0?null:i<5?'Federal PSDP':i===6?'Corporations':'Federal ministries',
      allocated:Math.round(allocation*1e6),authorized:authorization===null?null:Math.round(authorization*1e6),
      spent:spent===null?null:Math.round(spent*1e6)
    }))
  },
  source:budget,year:'2026–27',published:null,origin:'KP Finance · development abstract p.59 · manual transcription',
  // PKR millions converted once to rupees. Parent rows are not additional spending.
  rows:[
    {id:'kp',title:'KP development budget',amount:524292000000},
    {id:'adp',parent:'kp',title:'Annual Development Programme',amount:316284003000},
    {id:'local',parent:'kp',title:'Tehsil ADP',amount:52800000000},
    {id:'foreign',parent:'kp',title:'Foreign project assistance',amount:150019905000},
    {id:'special',parent:'kp',title:'Special programme (PSDP)',amount:5188092000},
    {id:'roads',parent:'special',title:'Roads · special programme only',amount:1822235000},
  ]
};
export const mandates=[
  {area:bypass,service:road,owner:nha,reviewer:'NHA · pilot review',hours:72,
    source:programme+'#page=11',project:'PSDP-2026-27-28'},
  {area:town,service:road,owner:procurement.owner,reviewer:'PDA · pilot review',hours:72,source:tender,related:procurement.id},
  ...['Water supply','Sewerage','Waste collection'].map(service=>({
    area:'Peshawar urban service area',service,owner:'Water & Sanitation Services Peshawar',
    reviewer:'WSSP · pilot review',hours:24,source:utility,checkCoverage:true
  })),
  ...areas.flatMap(area=>[road,'Water supply','Sewerage','Waste collection'].map(service=>({
    area,service,owner:'Peshawar · jurisdiction check',reviewer:'Peshawar · routing review',
    hours:24,source:directory,triage:true
  })))
];
