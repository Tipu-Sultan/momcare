import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/mongodb";
import SpO2Reading from "@/models/SpO2Reading";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const parsedLimit = Number.parseInt(req.nextUrl.searchParams.get("limit") ?? "30", 10);
  const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 500) : 30;
  try {
    await connectDB();
    if (global.isMongoOffline) {
      const readings = [...global.inMemoryDb.spo2Readings]
        .sort((a, b) => new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime())
        .slice(0, limit);
      return NextResponse.json(readings);
    }
    const readings = await SpO2Reading.find().sort({ measuredAt: -1 }).limit(limit).lean();
    return NextResponse.json(readings);
  } catch (error) {
    console.error("SpO2 GET error:", error);
    const parsedLimit = Number.parseInt(req.nextUrl.searchParams.get("limit") ?? "30", 10);
    const limit = Number.isFinite(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 500) : 30;
    const readings = [...global.inMemoryDb.spo2Readings]
      .sort((a, b) => new Date(b.measuredAt).getTime() - new Date(a.measuredAt).getTime())
      .slice(0, limit);
    return NextResponse.json(readings);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const spo2 = Number(body.spo2);
    const pulseRate = Number(body.pulseRate);
    const measuredAt = new Date(body.measuredAt);
    if (!Number.isInteger(spo2) || spo2 < 50 || spo2 > 100) {
      return NextResponse.json({ error: "SpO₂ must be a whole number from 50 to 100." }, { status: 400 });
    }
    if (!Number.isInteger(pulseRate) || pulseRate < 20 || pulseRate > 250) {
      return NextResponse.json({ error: "Pulse rate must be a whole number from 20 to 250 BPM." }, { status: 400 });
    }
    if (!body.measuredAt || Number.isNaN(measuredAt.getTime())) {
      return NextResponse.json({ error: "A valid measurement date and time is required." }, { status: 400 });
    }
    await connectDB();
    const readingData = {
      spo2, pulseRate, measuredAt,
      note: typeof body.note === "string" ? body.note.trim().slice(0, 500) : "",
    };
    if (global.isMongoOffline) {
      const reading = { _id: `spo2-${Date.now()}`, ...readingData, createdAt: new Date() };
      global.inMemoryDb.spo2Readings.unshift(reading);
      return NextResponse.json(reading, { status: 201 });
    }
    const reading = await SpO2Reading.create(readingData);
    return NextResponse.json(reading, { status: 201 });
  } catch (error) {
    console.error("SpO2 POST error:", error);
    return NextResponse.json({ error: "Unable to save SpO₂ reading. Check the database connection." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { id } = await req.json();
    if (typeof id !== "string" || !id.trim()) {
      return NextResponse.json({ error: "A valid reading ID is required." }, { status: 400 });
    }
    await connectDB();
    if (global.isMongoOffline) {
      const before = global.inMemoryDb.spo2Readings.length;
      global.inMemoryDb.spo2Readings = global.inMemoryDb.spo2Readings.filter((item) => item._id !== id);
      if (before === global.inMemoryDb.spo2Readings.length) {
        return NextResponse.json({ error: "Reading not found." }, { status: 404 });
      }
      return NextResponse.json({ success: true });
    }
    const deleted = await SpO2Reading.findByIdAndDelete(id);
    if (!deleted) return NextResponse.json({ error: "Reading not found." }, { status: 404 });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("SpO2 DELETE error:", error);
    return NextResponse.json({ error: "Unable to delete SpO₂ reading." }, { status: 500 });
  }
}
