import mongoose, { Schema, Document } from "mongoose";

export interface IBPReading extends Document {
  systolic: number;
  diastolic: number;
  pulse: number;
  spo2?: number | null;
  note: string;
  measuredAt: Date;
  createdAt: Date;
}

const BPReadingSchema = new Schema<IBPReading>(
  {
    systolic: { type: Number, default: null },
    diastolic: { type: Number, default: null },
    pulse: { type: Number, default: 0 },
    spo2: { type: Number, min: 50, max: 100, default: null },
    note: { type: String, default: "" },
    measuredAt: { type: Date, required: true },
  },
  { timestamps: true }
);

export default mongoose.models.BPReading ||
  mongoose.model<IBPReading>("BPReading", BPReadingSchema);
