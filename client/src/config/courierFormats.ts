export type CourierId = "delhivery" | "dtdc" | "india_post" | "blue_dart";

export type CourierColumnKey =
  | "name"
  | "phone"
  | "address"
  | "city"
  | "state"
  | "pincode"
  | "risk_category"
  | "failure_probability";

export interface CourierFormat {
  id: CourierId;
  label: string;
  requiredColumns: string[];
  columnOrder: string[];
  fieldMapping: Record<string, CourierColumnKey | ((row: Record<CourierColumnKey, string>) => string)>;
}

const baseRow = (row: Record<CourierColumnKey, string>) => row;

export const COURIER_FORMATS: Record<CourierId, CourierFormat> = {
  delhivery: {
    id: "delhivery",
    label: "Delhivery",
    requiredColumns: ["Name", "Phone", "Address", "City", "State", "Pincode"],
    columnOrder: ["Name", "Phone", "Address", "City", "State", "Pincode", "Risk Category", "Failure Probability"],
    fieldMapping: {
      Name: "name",
      Phone: "phone",
      Address: "address",
      City: "city",
      State: "state",
      Pincode: "pincode",
      "Risk Category": "risk_category",
      "Failure Probability": (r) => baseRow(r).failure_probability,
    },
  },
  dtdc: {
    id: "dtdc",
    label: "DTDC",
    requiredColumns: ["Consignee Name", "Mobile", "Address", "City", "State", "Pin Code"],
    columnOrder: ["Consignee Name", "Mobile", "Address", "City", "State", "Pin Code", "Risk Category", "Failure Probability"],
    fieldMapping: {
      "Consignee Name": "name",
      Mobile: "phone",
      Address: "address",
      City: "city",
      State: "state",
      "Pin Code": "pincode",
      "Risk Category": "risk_category",
      "Failure Probability": (r) => baseRow(r).failure_probability,
    },
  },
  india_post: {
    id: "india_post",
    label: "India Post",
    requiredColumns: ["Addressee", "Mobile No", "Address", "Town/City", "State", "PIN"],
    columnOrder: ["Addressee", "Mobile No", "Address", "Town/City", "State", "PIN", "Risk Category", "Failure Probability"],
    fieldMapping: {
      Addressee: "name",
      "Mobile No": "phone",
      Address: "address",
      "Town/City": "city",
      State: "state",
      PIN: "pincode",
      "Risk Category": "risk_category",
      "Failure Probability": (r) => baseRow(r).failure_probability,
    },
  },
  blue_dart: {
    id: "blue_dart",
    label: "Blue Dart",
    requiredColumns: ["Receiver Name", "Receiver Phone", "Receiver Address", "Receiver City", "Receiver State", "Receiver Pincode"],
    columnOrder: [
      "Receiver Name",
      "Receiver Phone",
      "Receiver Address",
      "Receiver City",
      "Receiver State",
      "Receiver Pincode",
      "Risk Category",
      "Failure Probability",
    ],
    fieldMapping: {
      "Receiver Name": "name",
      "Receiver Phone": "phone",
      "Receiver Address": "address",
      "Receiver City": "city",
      "Receiver State": "state",
      "Receiver Pincode": "pincode",
      "Risk Category": "risk_category",
      "Failure Probability": (r) => baseRow(r).failure_probability,
    },
  },
};

export const COURIER_OPTIONS: { id: CourierId; label: string }[] = Object.values(COURIER_FORMATS).map((c) => ({
  id: c.id,
  label: c.label,
}));

