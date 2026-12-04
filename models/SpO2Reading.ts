import mongoose, { Schema, Document } from "mongoose";

export interface ISpO2Reading extends Document {
  spo2: number;
  pulseRate: number;
  note: string;
  measuredAt: Date;
  createdAt: Date;
}

const SpO2ReadingSchema = new Schema<ISpO2Reading>({
  spo2: { type: Number, required: true, min: 50, max: 100 },
  pulseRate: { type: Number, required: true, min: 20, max: 250 },
  note: { type: String, default: "", maxlength: 500 },
  measuredAt: { type: Date, required: true },
}, { timestamps: true });

export default mongoose.models.SpO2Reading ||
  mongoose.model<ISpO2Reading>("SpO2Reading", SpO2ReadingSchema);
