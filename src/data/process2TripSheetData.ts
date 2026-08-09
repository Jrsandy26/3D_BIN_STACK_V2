export interface Process2TripSheetRow {
  "S.NO": number;
  "Jumbo / Manual": string;
  "Model No": string;
  "PART NO": string;
  "Description": string;
  "BIN/Trolley": string;
  "QTY": number;
  "STORE": string;
  "POC Point": string;
  "No of Usages": number;
  "Shift plan (8 Hrs)": number;
  "Hourly plan": number;
  "LOAD MOVING Distance /trip (M) (Store to POC)": number;
  "Return Distance /trip (M) (POC to Stores)": number;
  "Initial POC trolley stock": number;
  "No of Trips/ sequence": number;
  "Picking time activities (Sec)": number;
  "Operator ID": string;
}

export const PROCESS_2_DEFAULT_TRIPS: Process2TripSheetRow[] = [
  {
    "S.NO": 1,
    "Jumbo / Manual": "Jumbo",
    "Model No": "I Qube",
    "PART NO": "KE090530",
    "Description": "SWINGARM SUB ASSY DRUM",
    "BIN/Trolley": "Trolley",
    "QTY": 60,
    "STORE": "E 03,04",
    "POC Point": "PL-03",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 194,
    "Return Distance /trip (M) (POC to Stores)": 194,
    "Initial POC trolley stock": 1.0,
    "No of Trips/ sequence": 1,
    "Picking time activities (Sec)": 28,
    "Operator ID": "OP001"
  },
  {
    "S.NO": 2,
    "Jumbo / Manual": "Jumbo",
    "Model No": "I Qube",
    "PART NO": "K6100890",
    "Description": "LOWER BRKT COMP",
    "BIN/Trolley": "Trolley",
    "QTY": 80,
    "STORE": "E 05,06",
    "POC Point": "PL-13",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 278,
    "Return Distance /trip (M) (POC to Stores)": 278,
    "Initial POC trolley stock": 0.5,
    "No of Trips/ sequence": 1,
    "Picking time activities (Sec)": 35,
    "Operator ID": "OP001"
  },
  {
    "S.NO": 3,
    "Jumbo / Manual": "Jumbo",
    "Model No": "I Qube",
    "PART NO": "KE121500",
    "Description": "SUB FRAME COMP",
    "BIN/Trolley": "Trolley",
    "QTY": 64,
    "STORE": "E 07,09",
    "POC Point": "PL-03",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 186,
    "Return Distance /trip (M) (POC to Stores)": 186,
    "Initial POC trolley stock": 1.0,
    "No of Trips/ sequence": 1,
    "Picking time activities (Sec)": 28,
    "Operator ID": "OP001"
  },
  {
    "S.NO": 4,
    "Jumbo / Manual": "Jumbo",
    "Model No": "I Qube",
    "PART NO": "KE121530",
    "Description": "FRAME, SCOOTER COMP",
    "BIN/Trolley": "Trolley",
    "QTY": 6,
    "STORE": "E 10-17",
    "POC Point": "PL-03",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 65,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 192,
    "Return Distance /trip (M) (POC to Stores)": 192,
    "Initial POC trolley stock": 4.0,
    "No of Trips/ sequence": 2,
    "Picking time activities (Sec)": 45,
    "Operator ID": "OP001"
  },
  {
    "S.NO": 5,
    "Jumbo / Manual": "Jumbo",
    "Model No": "I Qube",
    "PART NO": "KE110470",
    "Description": "WHEEL ASSY DISC TUBELESS",
    "BIN/Trolley": "Trolley",
    "QTY": 30,
    "STORE": "B 15,16",
    "POC Point": "PL-13",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 204,
    "Return Distance /trip (M) (POC to Stores)": 204,
    "Initial POC trolley stock": 2.0,
    "No of Trips/ sequence": 2,
    "Picking time activities (Sec)": 30,
    "Operator ID": "OP001"
  },
  {
    "S.NO": 6,
    "Jumbo / Manual": "Electric Tugger",
    "Model No": "I Qube",
    "PART NO": "KE140120",
    "Description": "BATTERY ENCLOSURE",
    "BIN/Trolley": "Pallet",
    "QTY": 12,
    "STORE": "Main Store C2",
    "POC Point": "PL-05",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 310,
    "Return Distance /trip (M) (POC to Stores)": 310,
    "Initial POC trolley stock": 1.5,
    "No of Trips/ sequence": 1,
    "Picking time activities (Sec)": 40,
    "Operator ID": "OP002"
  },
  {
    "S.NO": 7,
    "Jumbo / Manual": "Hand Pallet",
    "Model No": "I Qube",
    "PART NO": "KE150890",
    "Description": "FRONT FORK LH/RH",
    "BIN/Trolley": "Trolley",
    "QTY": 16,
    "STORE": "Sub Store D4",
    "POC Point": "PL-08",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 160,
    "Return Distance /trip (M) (POC to Stores)": 160,
    "Initial POC trolley stock": 2.0,
    "No of Trips/ sequence": 2,
    "Picking time activities (Sec)": 32,
    "Operator ID": "OP002"
  },
  {
    "S.NO": 8,
    "Jumbo / Manual": "Manual",
    "Model No": "I Qube",
    "PART NO": "KE160340",
    "Description": "MAIN HARNESS ASSY",
    "BIN/Trolley": "Tote Bin",
    "QTY": 40,
    "STORE": "Store F01",
    "POC Point": "PL-12",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 245,
    "Return Distance /trip (M) (POC to Stores)": 245,
    "Initial POC trolley stock": 1.0,
    "No of Trips/ sequence": 1,
    "Picking time activities (Sec)": 25,
    "Operator ID": "OP003"
  },
  {
    "S.NO": 9,
    "Jumbo / Manual": "Electric Tugger",
    "Model No": "I Qube",
    "PART NO": "KE170450",
    "Description": "BRAKE CALIPER KIT",
    "BIN/Trolley": "Trolley",
    "QTY": 50,
    "STORE": "Store G05",
    "POC Point": "PL-15",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 290,
    "Return Distance /trip (M) (POC to Stores)": 290,
    "Initial POC trolley stock": 0.5,
    "No of Trips/ sequence": 1,
    "Picking time activities (Sec)": 28,
    "Operator ID": "OP003"
  },
  {
    "S.NO": 10,
    "Jumbo / Manual": "Manual",
    "Model No": "I Qube",
    "PART NO": "KE180900",
    "Description": "DIGITAL TFT SPEEDOMETER",
    "BIN/Trolley": "ESD Bin",
    "QTY": 60,
    "STORE": "Main Store A1",
    "POC Point": "PL-20",
    "No of Usages": 1,
    "Shift plan (8 Hrs)": 1000,
    "Hourly plan": 130,
    "LOAD MOVING Distance /trip (M) (Store to POC)": 175,
    "Return Distance /trip (M) (POC to Stores)": 175,
    "Initial POC trolley stock": 2.0,
    "No of Trips/ sequence": 2,
    "Picking time activities (Sec)": 20,
    "Operator ID": "OP001"
  }
];
