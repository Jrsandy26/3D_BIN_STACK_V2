export interface ExcelRow {
  "SL.NO"?: number;
  "S.NO"?: number;
  "Jumbo / Manual"?: string;
  "Model No"?: string;
  "PART NO"?: string;
  "Description": string;
  "Bin/trolley"?: string;
  "QTY"?: number; // QTY per Trolley/Pallet
  "STORE"?: string;
  "POC Point"?: string;
  "No of Usages"?: number;
  "Shift plan (8 Hrs)"?: number;
  "Hourly plan"?: number;
  "No of trolley required per hour"?: number;
  "Round Of QTY"?: number;
  "(a) No of Trips/sequence"?: number;
  "LOAD MOVING Distance /trip (M) (Store to POC)"?: number;
  "Return Distance /trip (M) (POC to Stores)"?: number;
  "Initial POC trolley stock"?: number;
  "Length(m)"?: number;
  "Breath(m)"?: number;
  "Height (m)"?: number;
}

export const SCREENSHOT_DEMO_DATA: ExcelRow[] = [
  {
    "S.NO": 1,
    "SL.NO": 1,
    "Jumbo / Manual": "Jumbo",
    "Model No": "I Qube",
    "PART NO": "KE090530",
    "Description": "SWINGARM SUB ASSY DRUM",
    "Bin/trolley": "Trolley",
    "QTY": 60,
    "STORE": "E 03,04",
    "POC Point": "PL-03",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "No of trolley required per hour": 2.166667,
    "Round Of QTY": 2,
    "(a) No of Trips/sequence": 1,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 194,
    "Return Distance /trip (M) (POC to Stores)": 194,
    "Initial POC trolley stock": 1,
    "Length(m)": 0.60,
    "Breath(m)": 0.40,
    "Height (m)": 0.30
  },
  {
    "S.NO": 2,
    "SL.NO": 2,
    "Jumbo / Manual": "Jumbo",
    "Model No": "I Qube",
    "PART NO": "K6100890",
    "Description": "LOWER BRKT COMP",
    "Bin/trolley": "Trolley",
    "QTY": 80,
    "STORE": "E 05,06",
    "POC Point": "PL-13",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "No of trolley required per hour": 1.625,
    "Round Of QTY": 2,
    "(a) No of Trips/sequence": 1,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 278,
    "Return Distance /trip (M) (POC to Stores)": 278,
    "Initial POC trolley stock": 0.5,
    "Length(m)": 0.60,
    "Breath(m)": 0.40,
    "Height (m)": 0.35
  },
  {
    "S.NO": 3,
    "SL.NO": 3,
    "Jumbo / Manual": "Jumbo",
    "Model No": "I Qube",
    "PART NO": "KE121500",
    "Description": "SUB FRAME COMP",
    "Bin/trolley": "Trolley",
    "QTY": 64,
    "STORE": "E 07,09",
    "POC Point": "PL-03",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "No of trolley required per hour": 2.03125,
    "Round Of QTY": 3,
    "(a) No of Trips/sequence": 1,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 186,
    "Return Distance /trip (M) (POC to Stores)": 186,
    "Initial POC trolley stock": 1,
    "Length(m)": 0.80,
    "Breath(m)": 0.50,
    "Height (m)": 0.40
  },
  {
    "S.NO": 4,
    "SL.NO": 4,
    "Jumbo / Manual": "Jumbo",
    "Model No": "I Qube",
    "PART NO": "KE121530",
    "Description": "FRAME, SCOOTER COMP",
    "Bin/trolley": "Trolley",
    "QTY": 6,
    "STORE": "E 10-17",
    "POC Point": "PL-03",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 65,
    "No of trolley required per hour": 10.83333,
    "Round Of QTY": 11,
    "(a) No of Trips/sequence": 2,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 192,
    "Return Distance /trip (M) (POC to Stores)": 192,
    "Initial POC trolley stock": 4,
    "Length(m)": 1.10,
    "Breath(m)": 0.60,
    "Height (m)": 0.50
  },
  {
    "S.NO": 5,
    "SL.NO": 5,
    "Jumbo / Manual": "Jumbo",
    "Model No": "I Qube",
    "PART NO": "KE110470",
    "Description": "WHEEL ASSY DISC TUBELESS",
    "Bin/trolley": "Trolley",
    "QTY": 30,
    "STORE": "B 15,16",
    "POC Point": "PL-13",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "No of trolley required per hour": 4.333333,
    "Round Of QTY": 4,
    "(a) No of Trips/sequence": 2,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 204,
    "Return Distance /trip (M) (POC to Stores)": 204,
    "Initial POC trolley stock": 2,
    "Length(m)": 0.50,
    "Breath(m)": 0.50,
    "Height (m)": 0.30
  }
];
